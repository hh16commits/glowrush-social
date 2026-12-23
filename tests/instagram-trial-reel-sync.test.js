import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";
import { webcrypto } from "node:crypto";

if(!globalThis.crypto)globalThis.crypto=webcrypto;

const ACCOUNT_ID="17841473206961066";
const USERNAME="glowrush.uz";
const ADMIN_KEY="trial-reel-admin-key";
const DELETE_TOKEN="facebook-user-delete-token";
const MEDIA_ID="4032545535485711226";
const SHORTCODE="Df2esyXNpN6";
const CHANNEL={id:"7c642dc0-0914-408d-bd91-c215b962d689",external_account_id:ACCOUNT_ID,username:USERNAME};

function database({trialRecord=null}={}){
  const statements=[],rows=[];
  let existing=trialRecord;
  return {
    statements,rows,
    prepare(sql){
      let values=[];
      return {
        bind(...args){values=args;return this;},
        async first(){
          if(sql.includes("FROM social_channels"))return CHANNEL;
          if(sql.includes("FROM social_trial_reel_catalog"))return existing;
          return null;
        },
        async all(){
          if(sql.includes("FROM social_trial_reel_catalog"))return {results:existing?[existing]:rows};
          return {results:[]};
        },
        async run(){
          statements.push({sql,values});
          if(sql.includes("INSERT INTO social_trial_reel_catalog")){
            const row={
              id:values[0],channel_id:values[1],instagram_account_id:values[2],media_id:values[3],
              shortcode:values[4],permalink:values[5],caption:values[6],thumbnail_url:values[7],
              published_at:values[8],like_count:values[9],comment_count:values[10],play_count:values[11],
              duration_seconds:values[12],is_current_trial:values[13],checked_through:values[14]
            };
            rows.push(row);existing=row;
          }
          return {meta:{changes:1}};
        }
      };
    }
  };
}
function environment(DB,extra={}){
  return {
    DEPLOYMENT_ENV:"production",
    INSTAGRAM_ACCOUNT_ID:ACCOUNT_ID,
    SOCIAL_ADMIN_API_KEY:ADMIN_KEY,
    META_SYSTEM_USER_ACCESS_TOKEN:"system-user-token",
    DB,
    ...extra
  };
}
function request(path,{method="POST",body={},token=ADMIN_KEY}={}){
  return new Request("https://glowrush.test"+path,{
    method,
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:method==="GET"?undefined:JSON.stringify(body)
  });
}
const providerPayload={
  transport:"instagram",username:USERNAME,userId:ACCOUNT_ID,
  status:"ok",complete:true,checkedThrough:"2026-06-25T00:00:00.000Z",
  since:"2026-06-25T00:00:00.000Z",pagesFetched:1,notes:[],
  trialReelCount:1,
  trialReels:[{
    id:MEDIA_ID,shortcode:SHORTCODE,url:"https://www.instagram.com/reel/"+SHORTCODE+"/",
    kind:"video",productType:"clips",caption:"Our old Trial Reel",
    createdAt:"2026-12-12T11:30:00.000Z",likeCount:12,commentCount:3,playCount:456,
    videoDuration:18.5,thumbnailUrl:"https://cdn.example.test/trial.jpg",
    author:{username:USERNAME},trial:true
  }]
};

function mcpInitializeResponse(){
  return new Response(JSON.stringify({
    jsonrpc:"2.0",id:0,
    result:{protocolVersion:"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"FetchLayer",version:"1.0.0"}}
  }),{status:200,headers:{"Content-Type":"application/json","Mcp-Session-Id":"test-session"}});
}
function mcpResponse(payload,{contentType="application/json",isError=false,id=1}={}){
  const result={
    content:[{type:"text",text:JSON.stringify(payload)}],
    isError
  };
  return new Response(JSON.stringify({jsonrpc:"2.0",id,result}),{
    status:200,headers:{"Content-Type":contentType}
  });
}
function mcpFetch(toolResponse){
  return async(_url,options)=>{
    const envelope=JSON.parse(options.body);
    if(envelope.method==="initialize")return mcpInitializeResponse();
    if(envelope.method==="notifications/initialized")return new Response(null,{status:202});
    return typeof toolResponse==="function"?toolResponse(envelope,options):toolResponse;
  };
}

test("Trial Reel sync fetches the connected account, stores exact media IDs and records coverage",async()=>{
  const DB=database(),previousFetch=globalThis.fetch;
  let requestBody,authorization,accept,requestCount=0;
  globalThis.fetch=mcpFetch((requestEnvelope,options)=>{
    requestCount++;
    const url="https://mcp.fetchlayer.dev";
    assert.equal(String(url),"https://mcp.fetchlayer.dev");
    assert.equal(requestEnvelope.method,"tools/call");
    assert.equal(requestEnvelope.params.name,"instagram_trial_reels");
    requestBody=requestEnvelope.params.arguments;
    authorization=options.headers.Authorization;
    accept=options.headers.Accept;
    return mcpResponse(providerPayload);
  });
  try{
    const response=await worker.fetch(request("/admin/grid/trial-reels/sync"),environment(DB,{FETCHLAYER_API_KEY:"fetchlayer-secret"}));
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.found,1);
    assert.equal(body.complete,true);
    assert.equal(requestBody.username,USERNAME);
    assert.equal(requestBody.days,180);
    assert.equal(requestBody.format,"json");
    assert.equal(requestBody.timeoutMs,90000);
    assert.equal(authorization,"Bearer fetchlayer-secret");
    assert.equal(accept,"application/json, text/event-stream");
    assert.equal(requestCount,1);
    assert.equal(DB.rows.length,1);
    assert.equal(DB.rows[0].media_id,MEDIA_ID);
    assert.equal(DB.rows[0].shortcode,SHORTCODE);
    assert.equal(DB.rows[0].like_count,12);
    assert.ok(DB.statements.some(item=>item.sql.includes("UPDATE social_trial_reel_catalog SET is_current_trial=0")));
    assert.equal(JSON.stringify(body).includes("fetchlayer-secret"),false);
  }finally{globalThis.fetch=previousFetch;}
});

test("Trial Reel sync fails clearly when FetchLayer key is not configured",async()=>{
  const DB=database(),previousFetch=globalThis.fetch;let calls=0;
  globalThis.fetch=async()=>{calls++;throw new Error("should not run");};
  try{
    const response=await worker.fetch(request("/admin/grid/trial-reels/sync"),environment(DB));
    const body=await response.json();
    assert.equal(response.status,503);
    assert.equal(body.error,"fetchlayer_not_configured");
    assert.equal(calls,0);
    assert.equal(DB.rows.length,0);
  }finally{globalThis.fetch=previousFetch;}
});

test("Trial Reel sync rejects a mismatched Instagram account without writing catalog rows",async()=>{
  const DB=database(),previousFetch=globalThis.fetch;
  globalThis.fetch=mcpFetch(mcpResponse({...providerPayload,username:"someone_else"}));
  try{
    const response=await worker.fetch(request("/admin/grid/trial-reels/sync"),environment(DB,{FETCHLAYER_API_KEY:"fetchlayer-secret"}));
    const body=await response.json();
    assert.equal(response.status,422);
    assert.equal(body.error,"fetchlayer_account_mismatch");
    assert.equal(DB.rows.length,0);
    assert.equal(DB.statements.some(item=>item.sql.includes("INSERT INTO social_trial_reel_catalog")),false);
  }finally{globalThis.fetch=previousFetch;}
});

test("Trial Reel sync rejects a mismatched numeric account ID without writing catalog rows",async()=>{
  const DB=database(),previousFetch=globalThis.fetch;
  globalThis.fetch=mcpFetch(mcpResponse({...providerPayload,userId:"17841473206961067"}));
  try{
    const response=await worker.fetch(request("/admin/grid/trial-reels/sync"),environment(DB,{FETCHLAYER_API_KEY:"fetchlayer-secret"}));
    const body=await response.json();
    assert.equal(response.status,422);
    assert.equal(body.error,"fetchlayer_account_mismatch");
    assert.equal(DB.rows.length,0);
    assert.equal(DB.statements.some(item=>item.sql.includes("INSERT INTO social_trial_reel_catalog")),false);
  }finally{globalThis.fetch=previousFetch;}
});

test("Partial Trial Reel scans do not retire previously discovered records",async()=>{
  const DB=database(),previousFetch=globalThis.fetch;
  globalThis.fetch=mcpFetch(mcpResponse({...providerPayload,status:"partial",complete:false}));
  try{
    const response=await worker.fetch(request("/admin/grid/trial-reels/sync"),environment(DB,{FETCHLAYER_API_KEY:"fetchlayer-secret"}));
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.complete,false);
    assert.equal(DB.rows.length,1);
    assert.equal(DB.statements.some(item=>item.sql.includes("UPDATE social_trial_reel_catalog SET is_current_trial=0")),false);
  }finally{globalThis.fetch=previousFetch;}
});

test("Deleting a discovered Trial Reel checks its exact Meta object ID and removes the original media",async()=>{
  const DB=database({trialRecord:{
    media_id:MEDIA_ID,shortcode:SHORTCODE,permalink:"https://www.instagram.com/reel/"+SHORTCODE+"/"
  }});
  const previousFetch=globalThis.fetch,calls=[];
  globalThis.fetch=async(url,options={})=>{
    const parsed=new URL(String(url));
    calls.push({method:options.method||"GET",url:parsed});
    if((options.method||"GET")==="GET"){
      assert.equal(parsed.pathname,"/v27.0/"+MEDIA_ID);
      assert.equal(parsed.searchParams.get("access_token"),"system-user-token");
      return new Response(JSON.stringify({
        id:MEDIA_ID,media_type:"VIDEO",media_product_type:"REELS",
        permalink:"https://www.instagram.com/reel/"+SHORTCODE+"/"
      }),{status:200,headers:{"Content-Type":"application/json"}});
    }
    assert.equal(options.method,"DELETE");
    assert.equal(parsed.pathname,"/v27.0/"+MEDIA_ID);
    assert.equal(parsed.searchParams.get("access_token"),DELETE_TOKEN);
    return new Response(JSON.stringify({success:true,deleted_id:MEDIA_ID}),{status:200,headers:{"Content-Type":"application/json"}});
  };
  try{
    const response=await worker.fetch(request("/admin/instagram/media/"+MEDIA_ID,{
      method:"DELETE",body:{confirmed:true}
    }),environment(DB,{META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN:DELETE_TOKEN}));
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.deleted,true);
    assert.equal(body.isTrialReel,true);
    assert.equal(calls.length,2);
    assert.equal(calls.some(item=>item.url.pathname.includes("/media?")),false);
    assert.ok(DB.statements.some(item=>item.sql.includes("UPDATE social_trial_reel_catalog SET deleted_at=CURRENT_TIMESTAMP")));
  }finally{globalThis.fetch=previousFetch;}
});

test("Trial Reel deletion aborts if Meta permalink does not match the discovered shortcode",async()=>{
  const DB=database({trialRecord:{
    media_id:MEDIA_ID,shortcode:SHORTCODE,permalink:"https://www.instagram.com/reel/"+SHORTCODE+"/"
  }});
  const previousFetch=globalThis.fetch,calls=[];
  globalThis.fetch=async(url,options={})=>{
    calls.push(options.method||"GET");
    return new Response(JSON.stringify({
      id:MEDIA_ID,media_type:"VIDEO",media_product_type:"REELS",
      permalink:"https://www.instagram.com/reel/AnotherShortcode/"
    }),{status:200,headers:{"Content-Type":"application/json"}});
  };
  try{
    const response=await worker.fetch(request("/admin/instagram/media/"+MEDIA_ID,{
      method:"DELETE",body:{confirmed:true}
    }),environment(DB,{META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN:DELETE_TOKEN}));
    const body=await response.json();
    assert.equal(response.status,409);
    assert.equal(body.error,"instagram_trial_reel_ownership_check_failed");
    assert.deepEqual(calls,["GET"]);
    assert.equal(DB.statements.some(item=>item.sql.includes("deleted_at=CURRENT_TIMESTAMP")),false);
  }finally{globalThis.fetch=previousFetch;}
});
