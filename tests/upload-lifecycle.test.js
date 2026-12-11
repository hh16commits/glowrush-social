import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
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
  assert.ok(complete.includes("upload_state='completing'"));
  assert.ok(complete.includes("upload_state IN ('completing','recovery_required')"));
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
  assert.ok(status.includes("active_token IS NOT NULL"));
});
