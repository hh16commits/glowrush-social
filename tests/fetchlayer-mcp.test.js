import test from "node:test";
import assert from "node:assert/strict";
import { callFetchLayerTrialReels } from "../fetchlayer-mcp.js";

const payload={
  transport:"instagram",
  username:"glowrush.uz",
  status:"ok",
  trialReels:[]
};

function mcpResult(value,{id=1,isError=false}={}){
  return {
    jsonrpc:"2.0",
    id,
    result:{content:[{type:"text",text:JSON.stringify(value)}],isError}
  };
}

test("FetchLayer MCP accepts a JSON-RPC tool result and keeps the API key in the bearer header",async()=>{
  const originalFetch=globalThis.fetch;
  let requestUrl,requestOptions;
  globalThis.fetch=async(url,options)=>{
    requestUrl=String(url);
    requestOptions=options;
    return new Response(JSON.stringify(mcpResult(payload)),{
      status:200,headers:{"Content-Type":"application/json"}
    });
  };
  try{
    const result=await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz");
    const request=JSON.parse(requestOptions.body);
    assert.equal(result.ok,true);
    assert.deepEqual(result.payload,payload);
    assert.equal(requestUrl,"https://mcp.fetchlayer.dev");
    assert.equal(request.method,"tools/call");
    assert.equal(request.params.name,"instagram_trial_reels");
    assert.deepEqual(request.params.arguments,{
      username:"glowrush.uz",days:180,format:"json",timeoutMs:90000
    });
    assert.equal(requestOptions.headers.Authorization,"Bearer fetchlayer-secret");
    assert.equal(requestOptions.headers.Accept,"application/json, text/event-stream");
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP reads Streamable HTTP event-stream responses",async()=>{
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>new Response(
    "event: message\ndata: "+JSON.stringify(mcpResult(payload))+"\n\n",
    {status:200,headers:{"Content-Type":"text/event-stream"}}
  );
  try{
    const result=await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz");
    assert.equal(result.ok,true);
    assert.deepEqual(result.payload,payload);
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP maps authentication and quota failures without returning provider bodies",async()=>{
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async(_url,options)=>{
    assert.equal(options.headers.Authorization,"Bearer fetchlayer-secret");
    return new Response("provider response must stay private",{status:401});
  };
  try{
    const result=await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz");
    assert.deepEqual(result,{ok:false,error:"fetchlayer_api_key_invalid",providerStatus:401});
    assert.equal(JSON.stringify(result).includes("fetchlayer-secret"),false);
    assert.equal(JSON.stringify(result).includes("provider response"),false);
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP rejects mismatched JSON-RPC IDs and tool errors",async()=>{
  const originalFetch=globalThis.fetch;
  const responses=[
    new Response(JSON.stringify(mcpResult(payload,{id:2})),{status:200}),
    new Response(JSON.stringify(mcpResult({error:"untrusted"},{isError:true})),{status:200})
  ];
  let index=0;
  globalThis.fetch=async()=>responses[index++];
  try{
    assert.deepEqual(await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz"),{
      ok:false,error:"fetchlayer_request_failed"
    });
    assert.deepEqual(await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz"),{
      ok:false,error:"fetchlayer_request_failed"
    });
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP maps rate limits and rejects oversized responses",async()=>{
  const originalFetch=globalThis.fetch;
  let response=new Response("provider rate limit details",{status:429});
  globalThis.fetch=async()=>response;
  try{
    assert.deepEqual(await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz"),{
      ok:false,error:"fetchlayer_limit_reached",providerStatus:429
    });

    response=new Response("x".repeat(5*1024*1024+1),{
      status:200,headers:{"Content-Type":"application/json"}
    });
    assert.deepEqual(await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz"),{
      ok:false,error:"fetchlayer_request_failed"
    });
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP does not call the provider without a configured secret",async()=>{
  const originalFetch=globalThis.fetch;
  let calls=0;
  globalThis.fetch=async()=>{calls++;throw new Error("must not call");};
  try{
    assert.deepEqual(await callFetchLayerTrialReels("","glowrush.uz"),{
      ok:false,error:"fetchlayer_not_configured"
    });
    assert.equal(calls,0);
  }finally{globalThis.fetch=originalFetch;}
});
