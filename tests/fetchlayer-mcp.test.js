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

function mcpInitializeResponse(sessionId="test-session"){
  return new Response(JSON.stringify({
    jsonrpc:"2.0",
    id:0,
    result:{
      protocolVersion:"2025-03-26",
      capabilities:{tools:{}},
      serverInfo:{name:"FetchLayer",version:"1.0.0"}
    }
  }),{
    status:200,
    headers:{
      "Content-Type":"application/json",
      ...(sessionId?{"Mcp-Session-Id":sessionId}:{})
    }
  });
}

function mcpResponder(toolResponse,{sessionId="test-session",initializeResponse}={}){
  const requests=[];
  const fetch=async(url,options)=>{
    const body=JSON.parse(options.body);
    requests.push({url:String(url),options,body});
    if(body.method==="initialize")return initializeResponse||mcpInitializeResponse(sessionId);
    if(body.method==="notifications/initialized")return new Response(null,{status:202});
    return typeof toolResponse==="function"?toolResponse(body,options):toolResponse;
  };
  return {fetch,requests};
}

test("FetchLayer MCP initializes a session before calling Trial Reels and keeps the key in the bearer header",async()=>{
  const originalFetch=globalThis.fetch;
  const mock=mcpResponder(new Response(JSON.stringify(mcpResult(payload)),{
    status:200,headers:{"Content-Type":"application/json"}
  }));
  globalThis.fetch=mock.fetch;
  try{
    const result=await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz");
    assert.equal(result.ok,true);
    assert.deepEqual(result.payload,payload);
    assert.equal(mock.requests.length,3);
    assert.deepEqual(mock.requests.map((request)=>request.body.method),[
      "initialize","notifications/initialized","tools/call"
    ]);
    const [initialize,acknowledged,call]=mock.requests;
    assert.equal(initialize.url,"https://mcp.fetchlayer.dev");
    assert.equal(initialize.body.params.protocolVersion,"2025-03-26");
    assert.deepEqual(initialize.body.params.clientInfo,{name:"glowrush-social",version:"1.0.0"});
    assert.equal(initialize.options.headers["MCP-Protocol-Version"],"2025-03-26");
    assert.equal(acknowledged.options.headers["Mcp-Session-Id"],"test-session");
    assert.equal(call.options.headers["Mcp-Session-Id"],"test-session");
    assert.equal(call.body.params.name,"instagram_trial_reels");
    assert.deepEqual(call.body.params.arguments,{
      username:"glowrush.uz",days:180,format:"json",timeoutMs:90000
    });
    assert.equal(call.options.headers.Authorization,"Bearer fetchlayer-secret");
    assert.equal(call.options.headers.Accept,"application/json, text/event-stream");
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP supports stateless initialization and Streamable HTTP event-stream tool responses",async()=>{
  const originalFetch=globalThis.fetch;
  const mock=mcpResponder(new Response(
    "event: message\ndata: "+JSON.stringify(mcpResult(payload))+"\n\n",
    {status:200,headers:{"Content-Type":"text/event-stream"}}
  ),{sessionId:null});
  globalThis.fetch=mock.fetch;
  try{
    const result=await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz");
    assert.equal(result.ok,true);
    assert.deepEqual(result.payload,payload);
    assert.equal(mock.requests[1].options.headers["Mcp-Session-Id"],undefined);
    assert.equal(mock.requests[2].options.headers["Mcp-Session-Id"],undefined);
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP maps authentication failures without returning provider bodies",async()=>{
  const originalFetch=globalThis.fetch;
  const mock=mcpResponder(null,{
    initializeResponse:new Response("provider response must stay private",{status:401})
  });
  globalThis.fetch=mock.fetch;
  try{
    const result=await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz");
    assert.deepEqual(result,{ok:false,error:"fetchlayer_api_key_invalid",providerStatus:401});
    assert.equal(mock.requests.length,1);
    assert.equal(mock.requests[0].options.headers.Authorization,"Bearer fetchlayer-secret");
    assert.equal(JSON.stringify(result).includes("fetchlayer-secret"),false);
    assert.equal(JSON.stringify(result).includes("provider response"),false);
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP rejects mismatched JSON-RPC IDs and tool errors",async()=>{
  const originalFetch=globalThis.fetch;
  let toolResult=mcpResult(payload,{id:2});
  const mock=mcpResponder(null,{sessionId:"session"});
  mock.fetch=async(url,options)=>{
    const body=JSON.parse(options.body);
    mock.requests.push({url:String(url),options,body});
    if(body.method==="initialize")return mcpInitializeResponse("session");
    if(body.method==="notifications/initialized")return new Response(null,{status:202});
    return new Response(JSON.stringify(toolResult),{status:200});
  };
  globalThis.fetch=mock.fetch;
  try{
    assert.deepEqual(await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz"),{
      ok:false,error:"fetchlayer_request_failed"
    });
    toolResult=mcpResult({error:"untrusted"},{isError:true});
    assert.deepEqual(await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz"),{
      ok:false,error:"fetchlayer_request_failed"
    });
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer MCP maps rate limits and rejects oversized responses",async()=>{
  const originalFetch=globalThis.fetch;
  const mock=mcpResponder(null);
  mock.fetch=async(url,options)=>{
    const body=JSON.parse(options.body);
    mock.requests.push({url:String(url),options,body});
    if(body.method==="initialize")return mcpInitializeResponse();
    if(body.method==="notifications/initialized")return new Response(null,{status:202});
    return new Response("provider rate limit details",{status:429});
  };
  globalThis.fetch=mock.fetch;
  try{
    assert.deepEqual(await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz"),{
      ok:false,error:"fetchlayer_limit_reached",providerStatus:429
    });
    const oversized=mcpResponder(new Response("x".repeat(5*1024*1024+1),{
      status:200,headers:{"Content-Type":"application/json"}
    }));
    globalThis.fetch=oversized.fetch;
    assert.deepEqual(await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz"),{
      ok:false,error:"fetchlayer_request_failed"
    });
  }finally{globalThis.fetch=originalFetch;}
});

test("FetchLayer falls back to the documented REST endpoint for a malformed MCP response",async()=>{
  const originalFetch=globalThis.fetch;
  const calls=[];
  globalThis.fetch=async(url,options)=>{
    const target=String(url);
    calls.push({target,options,body:options.body?JSON.parse(options.body):null});
    if(target==="https://mcp.fetchlayer.dev"){
      const message=calls.length===1
        ? {jsonrpc:"2.0",id:0,result:{protocolVersion:"2025-03-26",capabilities:{},serverInfo:{name:"FetchLayer",version:"1"}}}
        : calls.length===2
          ? null
          : {jsonrpc:"2.0",id:1,result:{content:[{type:"text",text:"not-json"}]}};
      return new Response(message?JSON.stringify(message):null,{
        status:calls.length===2?202:200,
        headers:{"Content-Type":"application/json"}
      });
    }
    return new Response(JSON.stringify(payload),{
      status:200,headers:{"Content-Type":"application/json"}
    });
  };
  try{
    const result=await callFetchLayerTrialReels("fetchlayer-secret","glowrush.uz");
    assert.deepEqual(result,{ok:true,payload});
    assert.equal(calls.length,4);
    assert.equal(calls[3].target,"https://api.fetchlayer.dev/instagram/trial-reels");
    assert.equal(calls[3].options.headers.Authorization,"Bearer fetchlayer-secret");
    assert.deepEqual(calls[3].body,{
      username:"glowrush.uz",days:180,format:"json",timeoutMs:90000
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
