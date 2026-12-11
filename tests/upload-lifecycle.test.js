import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
const worker=readFileSync(new URL("../worker.js",import.meta.url),"utf8");
const dashboard=readFileSync(new URL("../dashboard-ui.js",import.meta.url),"utf8");
function extractFunction(source,marker){
  const start=source.indexOf(marker);if(start<0)throw Error("Function not found: "+marker);
  const open=source.indexOf("{",start);let depth=0,state=0,esc=false;
  for(let i=open;i<source.length;i++){
    const c=source[i],n=source[i+1];
    if(state===1||state===2||state===3){
      if(esc)esc=false;else if(c==="\\")esc=true;
      else if((state===1&&c==="'")||(state===2&&c==='"')||(state===3&&c==="\`"))state=0;
      continue;
    }
    if(state===4){if(c==="\n")state=0;continue}
    if(state===5){if(c==="*"&&n==="/"){state=0;i++}continue}
    if(c==="/"&&n==="/"){state=4;i++;continue}if(c==="/"&&n==="*"){state=5;i++;continue}
    if(c==="'"){state=1;continue}if(c==='"'){state=2;continue}if(c==="\`"){state=3;continue}
    if(c==="{")depth++;else if(c==="}"&&--depth===0)return source.slice(start,i+1);
  }
  throw Error("Unbalanced function: "+marker);
}
const names=["function validateUploadParts","function isMissingMultipartUploadError","function isVerifiedCompletedUpload"];
const context={};new vm.Script(names.map(n=>extractFunction(worker,n)).join("\n")).runInNewContext(context);
test("multipart manifest requires ordered parts, exact sizes and ETags",()=>{
  const check=(p,s)=>vm.runInNewContext("validateUploadParts("+JSON.stringify(p)+","+JSON.stringify(s)+")",context);
  const s={expected_parts:2,expected_size:20,chunk_size:16};
  const valid=check([{part_number:1,byte_size:16,etag:"a"},{part_number:2,byte_size:4,etag:"b"}],s);
  assert.equal(valid.ok,true);
  assert.deepEqual(JSON.parse(JSON.stringify(valid.parts)),[{partNumber:1,etag:"a"},{partNumber:2,etag:"b"}]);
  assert.equal(check([{part_number:2,byte_size:16,etag:"x"}],s).ok,false);
  assert.equal(check([{part_number:1,byte_size:16,etag:"a"},{part_number:3,byte_size:4,etag:"b"}],s).ok,false);
  assert.equal(check([{part_number:1,byte_size:15,etag:"a"},{part_number:2,byte_size:5,etag:"b"}],s).ok,false);
  assert.equal(check([{part_number:1,byte_size:16,etag:""},{part_number:2,byte_size:4,etag:"b"}],s).ok,false);
});
test("recovery distinguishes NoSuchUpload from NoSuchKey and network failures",()=>{
  const check=e=>vm.runInNewContext("isMissingMultipartUploadError("+JSON.stringify(e)+")",context);
  assert.equal(check({message:"NoSuchUpload"}),true);
  assert.equal(check({message:"R2 code 10024"}),true);
  assert.equal(check({message:"NoSuchKey"}),false);
  assert.equal(check({message:"network timeout"}),false);
});
test("HEAD reconciliation requires the session marker and expected object size",()=>{
  const check=(o,s)=>vm.runInNewContext("isVerifiedCompletedUpload("+JSON.stringify(o)+","+JSON.stringify(s)+")",context);
  const s={id:"u1",expected_size:20};
  assert.equal(check({size:20,customMetadata:{mediaId:"u1",uploadSessionId:"u1"}},s),true);
  assert.equal(check({size:19,customMetadata:{mediaId:"u1",uploadSessionId:"u1"}},s),false);
  assert.equal(check({size:20,customMetadata:{mediaId:"u2",uploadSessionId:"u2"}},s),false);
  assert.equal(check(null,s),false);
});
test("each part number is permanently bound to its first SHA-256 payload",()=>{
  const part=extractFunction(worker,"async function uploadVideoPart");
  assert.ok(part.includes("INSERT INTO social_upload_part_claims"));
  assert.ok(part.includes("ON CONFLICT(session_id,part_number) DO NOTHING"));
  assert.ok(part.includes("content_sha256"));
  assert.ok(part.includes("upload_part_payload_conflict"));
  assert.ok(part.includes('upload_state!=="uploading"'));
});
test("completion, abort and cleanup are guarded by explicit session states",()=>{
  const complete=extractFunction(worker,"async function completeVideoUpload");
  const abort=extractFunction(worker,"async function abortVideoUpload");
  const cleanup=extractFunction(worker,"async function cleanupStaleUploads");
  const finalize=extractFunction(worker,"async function finalizeVideoUpload");
  assert.ok(complete.includes("upload_state='completing'"));
  assert.ok(finalize.includes("upload_state IN ('completing','recovery_required')"));
  assert.ok(finalize.includes("AND operation_token=?"));
  assert.ok(abort.includes("upload_state='aborting'"));
  assert.ok(abort.includes("upload_completion_in_progress"));
  assert.ok(cleanup.includes("upload_state='uploading'"));
  assert.ok(cleanup.includes("recovery_action='abort'"));
  assert.ok(!cleanup.includes("upload_state='completing'"));
});
test("browser never aborts after completion starts and recovers by status",()=>{
  const a=dashboard.indexOf("async function uploadReel(f){");
  const b=dashboard.indexOf("async function publishPoll",a);
  assert.ok(a>=0&&b>a);
  const fn=dashboard.slice(a,b);
  assert.ok(fn.includes("completionStarted=true"));
  assert.ok(fn.includes("/status"));
  assert.ok(fn.includes("if(!completionStarted)"));
  assert.ok(fn.includes("/complete"));
});

test("Production and Staging lifecycle migrations are identical and safe for populated SQLite tables",()=>{
  const production=readFileSync(new URL("../db/migrations/0010_upload_session_lifecycle.sql",import.meta.url),"utf8");
  const staging=readFileSync(new URL("../db/staging-migrations/0010_upload_session_lifecycle.sql",import.meta.url),"utf8");
  assert.equal(production,staging);
  assert.ok(production.includes("ALTER TABLE social_upload_sessions ADD COLUMN updated_at TEXT;"));
  assert.ok(production.includes("UPDATE social_upload_sessions SET updated_at = created_at WHERE updated_at IS NULL;"));
  assert.ok(!/ADD COLUMN updated_at[^;]*DEFAULT CURRENT_TIMESTAMP/i.test(production));
});

test("part recovery releases only its own lock after ambiguous R2 or metadata failure",()=>{
  const part=extractFunction(worker,"async function uploadVideoPart");
  const recoveryUpdates=part.match(/UPDATE social_upload_part_claims SET active_token=NULL,active_since=NULL WHERE session_id=\? AND part_number=\? AND active_token=\?/g)||[];
  assert.equal(recoveryUpdates.length,2,"both failure paths must release the matching operation token");
  assert.ok(part.includes("upload_state='recovery_required',recovery_action='part'"));
});

test("part writes acquire a per-part operation token and release it atomically with D1 metadata",()=>{
  const part=extractFunction(worker,"async function uploadVideoPart");
  assert.ok(part.includes("active_token=?,active_since=CURRENT_TIMESTAMP"));
  assert.ok(part.includes("active_token IS NULL"));
  assert.ok(part.includes("upload_part_busy"));
  assert.ok(part.includes("env.DB.batch(["));
  assert.ok(part.includes("active_token=NULL,active_since=NULL"));
  assert.ok(part.includes("operationToken"));
});
test("completion and abort refuse to race an active part operation",()=>{
  const complete=extractFunction(worker,"async function completeVideoUpload");
  const abort=extractFunction(worker,"async function abortVideoUpload");
  assert.ok(complete.includes("NOT EXISTS(SELECT 1 FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL)"));
  assert.ok(complete.includes("upload_part_in_progress"));
  assert.ok(abort.includes("NOT EXISTS(SELECT 1 FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL)"));
  assert.ok(abort.includes("A part upload is still active"));
});
test("stale cleanup does not abort a session while a recent part operation is active",()=>{
  const cleanup=extractFunction(worker,"async function cleanupStaleUploads");
  assert.ok(cleanup.includes("c.active_token IS NOT NULL"));
  assert.ok(cleanup.includes("c.active_since >= datetime('now','-24 hours')"));
  assert.ok(cleanup.includes("recovery_action IN ('abort','part')"));
});
test("upload status includes the number of active part operations",()=>{
  const status=extractFunction(worker,"async function getVideoUploadStatus");
  assert.ok(status.includes("activePartOperations"));
  assert.ok(status.includes("activeOperation"));
  assert.ok(status.includes("active_token IS NOT NULL"));
});


class UploadD1Mock {
  constructor() {
    this.session = {
      id: "upload-1", upload_state: "uploading", recovery_action: null,
      expected_parts: 1, expected_size: 4, chunk_size: 4,
      mime_type: "video/mp4", r2_key: "reel/upload-1.mp4", upload_id: "mpu-1"
    };
    this.claims = new Map();
    this.parts = new Map();
  }
  prepare(sql) {
    const db = this;
    return {
      bind(...args) {
        const statement = { sql, args };
        return {
          sql, args,
          run: () => db.execute(statement, "run"),
          first: () => db.execute(statement, "first"),
          all: () => db.execute(statement, "all")
        };
      }
    };
  }
  async batch(statements) {
    const output = [];
    for (const statement of statements) output.push(await this.execute(statement, "run"));
    return output;
  }
  async execute({sql,args},method) {
    const key = String(args[0]) + ":" + String(args[1]);
    if (sql.startsWith("SELECT * FROM social_upload_sessions")) return method==="first" ? {...this.session} : {results:[{...this.session}]};
    if (sql.startsWith("SELECT upload_state FROM social_upload_sessions")) return {upload_state:this.session.upload_state};
    if (sql.startsWith("INSERT INTO social_upload_part_claims")) {
      const [sessionId,partNumber,hash,existsId]=args;
      if (this.session.id===sessionId && this.session.id===existsId && this.session.upload_state==="uploading" && !this.claims.has(key)) {
        this.claims.set(key,{session_id:sessionId,part_number:partNumber,content_sha256:hash,active_token:null,active_since:null});
        return {meta:{changes:1}};
      }
      return {meta:{changes:0}};
    }
    if (sql.startsWith("SELECT content_sha256,active_token FROM social_upload_part_claims")) {
      const claim=this.claims.get(key); return claim?{...claim}:null;
    }
    if (sql.startsWith("SELECT content_sha256 FROM social_upload_part_claims")) {
      const claim=this.claims.get(key); return claim?{content_sha256:claim.content_sha256}:null;
    }
    if (sql.startsWith("UPDATE social_upload_part_claims SET active_token=?")) {
      const [token,sessionId,partNumber,existsId]=args;
      const partKey=String(sessionId)+":"+String(partNumber),claim=this.claims.get(partKey);
      if(claim&&claim.active_token===null&&this.session.id===sessionId&&this.session.id===existsId&&this.session.upload_state==="uploading"){
        claim.active_token=token;claim.active_since="now";return{meta:{changes:1}};
      }
      return{meta:{changes:0}};
    }
    if (sql.startsWith("UPDATE social_upload_part_claims SET active_token=NULL")) {
      const [sessionId,partNumber,token]=args,claim=this.claims.get(key);
      if(claim&&claim.active_token===token){claim.active_token=null;claim.active_since=null;return{meta:{changes:1}}}
      return{meta:{changes:0}};
    }
    if (sql.startsWith("INSERT INTO social_upload_parts")) {
      const [sessionId,partNumber,etag,byteSize]=args;
      this.parts.set(key,{session_id:sessionId,part_number:partNumber,etag,byte_size:byteSize});
      return{meta:{changes:1}};
    }
    if (sql.startsWith("SELECT part_number,etag,byte_size FROM social_upload_parts")) {
      return{results:[...this.parts.values()].map(p=>({part_number:p.part_number,etag:p.etag,byte_size:p.byte_size}))};
    }
    if (sql.startsWith("SELECT COUNT(*) AS count FROM social_upload_part_claims")) {
      return{count:[...this.claims.values()].filter(c=>c.active_token!==null).length};
    }
    if (sql.startsWith("UPDATE social_upload_sessions SET upload_state='completing'")) {
      const hasActive=[...this.claims.values()].some(c=>c.active_token!==null);
      if(!hasActive&&this.session.upload_state==="uploading"){this.session.upload_state="completing";return{meta:{changes:1}}}
      return{meta:{changes:0}};
    }
    if (sql.startsWith("UPDATE social_upload_sessions SET upload_state='aborting'")) {
      const hasActive=[...this.claims.values()].some(c=>c.active_token!==null);
      if(!hasActive&&this.session.upload_state==="uploading"){this.session.upload_state="aborting";return{meta:{changes:1}}}
      return{meta:{changes:0}};
    }
    throw new Error("Unexpected SQL in concurrency test: "+sql);
  }
}

const validateUploadPartsForConcurrency = vm.runInNewContext("(" + extractFunction(worker,"function validateUploadParts") + ")");
function loadWorkerFunction(marker,extra={}) {
  const source=extractFunction(worker,marker);
  const context={crypto:webcrypto,json:(body,status=200)=>({body,status}),uuid:(()=>{let n=0;return()=>"lock-"+(++n)})(),
    isSupportedVideoHeader:()=>true,...extra};
  return vm.runInNewContext("("+source+")",context);
}

test("concurrent retries of the same part serialize to one R2 upload",async()=>{
  const db=new UploadD1Mock();
  let started=0,release;
  const gate=new Promise(resolve=>{release=resolve});
  const env={DB:db,MEDIA:{resumeMultipartUpload:()=>({uploadPart:async()=>{started++;await gate;return{etag:"part-etag"}}})}};
  const upload=loadWorkerFunction("async function uploadVideoPart");
  const makeRequest=()=>({arrayBuffer:async()=>new Uint8Array([1,2,3,4]).buffer});
  const firstPromise=upload(makeRequest(),env,"upload-1",1);
  for(let i=0;i<100&&started===0;i++)await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(started,1,"first operation has entered R2");
  const second=await upload(makeRequest(),env,"upload-1",1);
  assert.equal(second.status,409);
  assert.equal(second.body.error,"upload_part_busy");
  const changedPayload=await upload({arrayBuffer:async()=>new Uint8Array([4,3,2,1]).buffer},env,"upload-1",1);
  assert.equal(changedPayload.status,409);
  assert.equal(changedPayload.body.error,"upload_part_payload_conflict");
  assert.equal(started,1,"duplicate or conflicting request must not call R2");
  release();
  const first=await firstPromise;
  assert.equal(first.status,200);
  assert.equal(db.parts.get("upload-1:1").etag,"part-etag");
  assert.equal(db.claims.get("upload-1:1").active_token,null);
});

test("complete and abort both refuse while a part operation holds its lock",async()=>{
  const db=new UploadD1Mock();
  db.claims.set("upload-1:1",{session_id:"upload-1",part_number:1,content_sha256:"hash",active_token:"lock-held",active_since:"now"});
  db.parts.set("upload-1:1",{session_id:"upload-1",part_number:1,etag:"part-etag",byte_size:4});
  let r2Calls=0;
  const env={DB:db,MEDIA:{resumeMultipartUpload:()=>({complete:async()=>{r2Calls++},abort:async()=>{r2Calls++}})}};
  const complete=loadWorkerFunction("async function completeVideoUpload",{validateUploadParts:validateUploadPartsForConcurrency});
  const abort=loadWorkerFunction("async function abortVideoUpload");
  const completed=await complete(env,"upload-1");
  assert.equal(completed.status,409);
  assert.equal(completed.body.error,"upload_part_in_progress");
  const aborted=await abort(env,"upload-1");
  assert.equal(aborted.status,409);
  assert.equal(aborted.body.error,"upload_part_in_progress");
  assert.equal(db.session.upload_state,"uploading");
  assert.equal(r2Calls,0,"neither R2 complete nor abort may start");
});

test("different part numbers can upload concurrently",async()=>{
  const db=new UploadD1Mock();
  db.session.expected_parts=2;
  db.session.expected_size=8;
  let started=0,release;
  const gate=new Promise(resolve=>{release=resolve});
  const env={DB:db,MEDIA:{resumeMultipartUpload:()=>({uploadPart:async()=>{started++;await gate;return{etag:"etag-"+started}}})}};
  const upload=loadWorkerFunction("async function uploadVideoPart");
  const req=()=>({arrayBuffer:async()=>new Uint8Array([1,2,3,4]).buffer});
  const first=upload(req(),env,"upload-1",1);
  const second=upload(req(),env,"upload-1",2);
  for(let i=0;i<100&&started<2;i++)await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(started,2,"different part numbers should not share the same lock");
  release();
  const results=await Promise.all([first,second]);
  assert.deepEqual(results.map(result=>result.status),[200,200]);
  assert.equal(db.claims.get("upload-1:1").active_token,null);
  assert.equal(db.claims.get("upload-1:2").active_token,null);
});

test("complete and abort requests acquire an atomic session operation lease",()=>{
  const helper=extractFunction(worker,"async function acquireUploadSessionOperation");
  const complete=extractFunction(worker,"async function completeVideoUpload");
  const abort=extractFunction(worker,"async function abortVideoUpload");
  const finalize=extractFunction(worker,"async function finalizeVideoUpload");
  const cleanup=extractFunction(worker,"async function cleanupStaleUploads");
  assert.ok(helper.includes("operation_token=?"));
  assert.ok(helper.includes("operation_since < datetime('now','-5 minutes')"));
  assert.ok(helper.includes("upload_state=? AND recovery_action=?"));
  assert.ok(complete.includes("operation_token=?,operation_since=CURRENT_TIMESTAMP"));
  assert.ok(complete.includes("upload_operation_in_progress"));
  assert.ok(complete.includes("operation_token=NULL,operation_since=NULL"));
  assert.ok(abort.includes("operation_token=?,operation_since=CURRENT_TIMESTAMP"));
  assert.ok(abort.includes("upload_operation_in_progress"));
  assert.ok(abort.includes("operation_token=NULL,operation_since=NULL"));
  assert.ok(finalize.includes("AND operation_token=?"));
  assert.ok(cleanup.includes("operation_token IS NULL OR operation_since < datetime('now','-5 minutes')"));
});

test("only one concurrent session operation can own complete or abort lease",async()=>{
  const helper=extractFunction(worker,"async function acquireUploadSessionOperation");
  const sandbox={};new vm.Script(helper).runInNewContext(sandbox);
  const session={id:"upload-1",upload_state:"completing",recovery_action:"complete",operation_token:null,operation_since:null};
  const env={
    DB:{
      prepare(sql){
        return {
          bind(...args){
            return {
              run:async()=>{
                assert.ok(sql.includes("operation_token=?"));
                const [token,id,state,action,recoveryAction]=args;
                const stateMatches=session.upload_state===state&&session.recovery_action===action;
                const recoveryMatches=session.upload_state==="recovery_required"&&session.recovery_action===recoveryAction;
                if(session.id===id&&(stateMatches||recoveryMatches)&&session.operation_token===null){
                  session.operation_token=token;session.operation_since="now";
                  return {meta:{changes:1}};
                }
                return {meta:{changes:0}};
              }
            };
          }
        };
      }
    }
  };
  const complete=await Promise.all([
    sandbox.acquireUploadSessionOperation(env,"upload-1","complete-a","complete"),
    sandbox.acquireUploadSessionOperation(env,"upload-1","complete-b","complete")
  ]);
  assert.deepEqual(complete.sort(),[false,true]);
  assert.ok(["complete-a","complete-b"].includes(session.operation_token));
  session.upload_state="aborting";session.recovery_action="abort";session.operation_token=null;session.operation_since=null;
  const abort=await Promise.all([
    sandbox.acquireUploadSessionOperation(env,"upload-1","abort-a","abort"),
    sandbox.acquireUploadSessionOperation(env,"upload-1","abort-b","abort")
  ]);
  assert.deepEqual(abort.sort(),[false,true]);
});

test("migration 0010 executes on a populated SQLite database and backfills legacy sessions",()=>{
  const migration=readFileSync(new URL("../db/migrations/0010_upload_session_lifecycle.sql",import.meta.url),"utf8");
  const db=new DatabaseSync(":memory:");
  try{
    db.exec("PRAGMA foreign_keys=ON");
    db.exec(`
      CREATE TABLE social_upload_sessions(
        id TEXT PRIMARY KEY NOT NULL,
        upload_id TEXT NOT NULL,
        r2_key TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        expected_size INTEGER NOT NULL,
        original_filename TEXT NOT NULL,
        chunk_size INTEGER NOT NULL,
        expected_parts INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
      INSERT INTO social_upload_sessions
        (id,upload_id,r2_key,mime_type,expected_size,original_filename,chunk_size,expected_parts,created_at)
      VALUES
        ('legacy-1','mpu-1','reel/legacy-1.mp4','video/mp4',1048576,'legacy.mp4',524288,2,'2026-12-01 10:00:00');
    `);
    db.exec(migration);
    const legacy=db.prepare("SELECT upload_state,updated_at,completed_at,recovery_action,operation_token,operation_since FROM social_upload_sessions WHERE id=?").get("legacy-1");
    assert.equal(legacy.upload_state,"uploading");
    assert.equal(legacy.updated_at,"2026-12-01 10:00:00");
    assert.equal(legacy.completed_at,null);
    assert.equal(legacy.recovery_action,null);
    assert.equal(legacy.operation_token,null);
    assert.equal(legacy.operation_since,null);
    db.prepare("INSERT INTO social_upload_part_claims(session_id,part_number,content_sha256) VALUES(?,?,?)").run("legacy-1",1,"a".repeat(64));
    assert.throws(()=>db.prepare("INSERT INTO social_upload_part_claims(session_id,part_number,content_sha256) VALUES(?,?,?)").run("legacy-1",1,"b".repeat(64)));
    assert.throws(()=>db.prepare("INSERT INTO social_upload_part_claims(session_id,part_number,content_sha256) VALUES(?,?,?)").run("legacy-1",0,"c".repeat(64)));
    const columns=db.prepare("PRAGMA table_info(social_upload_sessions)").all().map(row=>row.name);
    for(const column of ["upload_state","updated_at","completed_at","recovery_action","result_etag","last_error","operation_token","operation_since"])assert.ok(columns.includes(column));
    db.prepare("DELETE FROM social_upload_sessions WHERE id=?").run("legacy-1");
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM social_upload_part_claims").get().count,0);
  }finally{
    db.close();
  }
});

test("session operation lease SQL is exclusive, action-scoped and recoverable after expiry",async()=>{
  const helper=extractFunction(worker,"async function acquireUploadSessionOperation");
  const sandbox={};new vm.Script(helper).runInNewContext(sandbox);
  const db=new DatabaseSync(":memory:");
  try{
    db.exec(`
      CREATE TABLE social_upload_sessions(
        id TEXT PRIMARY KEY,
        upload_state TEXT NOT NULL,
        recovery_action TEXT,
        operation_token TEXT,
        operation_since TEXT
      );
      INSERT INTO social_upload_sessions(id,upload_state,recovery_action)
      VALUES('upload-1','completing','complete');
    `);
    const env={
      DB:{
        prepare(sql){
          return {
            bind(...args){
              return {
                run(){
                  const result=db.prepare(sql).run(...args);
                  return {meta:{changes:Number(result.changes)}};
                }
              };
            }
          };
        }
      }
    };
    const acquire=(token,action)=>sandbox.acquireUploadSessionOperation(env,"upload-1",token,action);
    assert.equal(await acquire("complete-a","complete"),true);
    assert.equal(await acquire("complete-b","complete"),false,"a fresh lease must not be stolen");
    assert.equal(db.prepare("SELECT operation_token FROM social_upload_sessions WHERE id=?").get("upload-1").operation_token,"complete-a");

    db.prepare("UPDATE social_upload_sessions SET operation_since=datetime('now','-6 minutes') WHERE id=?").run("upload-1");
    assert.equal(await acquire("complete-c","complete"),true,"an expired lease can be recovered");
    assert.equal(db.prepare("SELECT operation_token FROM social_upload_sessions WHERE id=?").get("upload-1").operation_token,"complete-c");

    db.prepare("UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='complete',operation_token=NULL,operation_since=NULL WHERE id=?").run("upload-1");
    assert.equal(await acquire("complete-d","complete"),true,"ambiguous completion recovery can be resumed");

    db.prepare("UPDATE social_upload_sessions SET upload_state='aborting',recovery_action='abort',operation_token=NULL,operation_since=NULL WHERE id=?").run("upload-1");
    assert.equal(await acquire("abort-a","abort"),true,"abort recovery has its own action-scoped lease");
    assert.equal(await acquire("complete-e","complete"),false,"completion cannot claim an aborting session");

    db.prepare("UPDATE social_upload_sessions SET upload_state='uploading',recovery_action=NULL,operation_token=NULL,operation_since=NULL WHERE id=?").run("upload-1");
    assert.equal(await acquire("complete-f","complete"),false,"ordinary uploading state cannot be claimed as a recovery operation");
  }finally{
    db.close();
  }
});
