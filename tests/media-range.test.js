import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";

const mediaId="11111111-1111-4111-8111-111111111111";
const row={r2_key:"media/video.mp4",mime_type:"video/mp4",byte_size:100};
const etag='"media-etag"';

function harness(){
  const calls=[];
  const env={
    DB:{prepare(sql){assert.match(sql,/SELECT r2_key, mime_type, byte_size/);return{bind(id){assert.equal(id,mediaId);return{first:async()=>row}}}}},
    MEDIA:{async get(key,options){calls.push({key,options});const range=options?.range;return{
      body:range?new Response("x".repeat(range.length)).body:new Response("x".repeat(100)).body,
      httpEtag:etag,
      writeHttpMetadata(headers){headers.set("Content-Type","application/octet-stream");headers.set("Last-Modified","Wed, 01 Jan 2025 00:00:00 GMT")}
    }}}
  };
  return{env,calls};
}
function request(headers={},method="GET"){
  return new Request("https://glowrush.test/media/"+mediaId,{method,headers});
}

test("video media supports bounded byte ranges for efficient playback and seeking",async()=>{
  const {env,calls}=harness();
  const response=await worker.fetch(request({Range:"bytes=10-19"}),env);
  assert.equal(response.status,206);
  assert.equal(response.headers.get("Content-Range"),"bytes 10-19/100");
  assert.equal(response.headers.get("Content-Length"),"10");
  assert.equal(response.headers.get("Accept-Ranges"),"bytes");
  assert.equal((await response.arrayBuffer()).byteLength,10);
  assert.deepEqual(calls,[{key:row.r2_key,options:{range:{offset:10,length:10}}}]);
});

test("suffix and open-ended byte ranges are normalized against the stored object size",async()=>{
  const suffix=harness();
  const suffixResponse=await worker.fetch(request({Range:"bytes=-12"}),suffix.env);
  assert.equal(suffixResponse.status,206);
  assert.equal(suffixResponse.headers.get("Content-Range"),"bytes 88-99/100");
  assert.deepEqual(suffix.calls[0].options,{range:{offset:88,length:12}});

  const open=harness();
  const openResponse=await worker.fetch(request({Range:"bytes=95-"}),open.env);
  assert.equal(openResponse.status,206);
  assert.equal(openResponse.headers.get("Content-Range"),"bytes 95-99/100");
  assert.deepEqual(open.calls[0].options,{range:{offset:95,length:5}});
});

test("unsatisfiable byte ranges return 416 without reading the R2 object",async()=>{
  const {env,calls}=harness();
  const response=await worker.fetch(request({Range:"bytes=100-120"}),env);
  assert.equal(response.status,416);
  assert.equal(response.headers.get("Content-Range"),"bytes */100");
  assert.equal(calls.length,0);
});

test("unsupported multi-range headers safely fall back to a complete response",async()=>{
  const {env,calls}=harness();
  const response=await worker.fetch(request({Range:"bytes=0-4,10-14"}),env);
  assert.equal(response.status,200);
  assert.equal(response.headers.get("Content-Range"),null);
  assert.equal(response.headers.get("Content-Length"),"100");
  assert.equal(calls[0].options,undefined);
});

test("If-Range mismatch falls back to the complete current representation",async()=>{
  const {env,calls}=harness();
  const response=await worker.fetch(request({Range:"bytes=0-9","If-Range":'"old-etag"'}),env);
  assert.equal(response.status,200);
  assert.equal(response.headers.get("Content-Length"),"100");
  assert.equal(calls.length,2);
  assert.equal(calls[1].options,undefined);
});

test("matching If-None-Match returns 304 without sending media bytes",async()=>{
  const {env,calls}=harness();
  const response=await worker.fetch(request({"If-None-Match":etag}),env);
  assert.equal(response.status,304);
  assert.equal(response.headers.get("ETag"),etag);
  assert.equal(response.headers.get("Content-Length"),null);
  assert.equal(calls.length,1);
});

test("HEAD preserves range metadata without returning a body",async()=>{
  const {env,calls}=harness();
  const response=await worker.fetch(request({Range:"bytes=20-29"},"HEAD"),env);
  assert.equal(response.status,206);
  assert.equal(response.headers.get("Content-Range"),"bytes 20-29/100");
  assert.equal(response.headers.get("Content-Length"),"10");
  assert.equal(await response.text(),"");
  assert.deepEqual(calls[0].options,{range:{offset:20,length:10}});
});
