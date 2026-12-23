import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";
import { isSupportedInstagramMediaType, normalizeInstagramDeleteError, normalizeInstagramMediaReadError } from "../instagram-media-capability.js";
import { webcrypto } from "node:crypto";

if (!globalThis.crypto) globalThis.crypto = webcrypto;

const ACCOUNT_ID = "17841450680467365";
const MEDIA_ID = "18012345678901234";
const TOKEN = "test-system-user-token";
const DELETE_TOKEN = "test-facebook-user-token";

async function sha256(value) {
  const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function createDatabase({ member = null, channel = true, trialRecord = null } = {}) {
  const statements = [];
  return {
    statements,
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() {
          if (sql.includes("FROM social_admin_users")) return member && member.key_hash === values[0] ? member : null;
          if (sql.includes("FROM social_channels")) return channel ? { id: "channel-1", external_account_id: ACCOUNT_ID, username: "glowrush.uz" } : null;
          if (sql.includes("FROM social_trial_reel_catalog")) return trialRecord;
          return null;
        },
        async run() { statements.push(sql); return { meta: { changes: 1 } }; }
      };
    }
  };
}

function deletionRequest(mediaId = MEDIA_ID, confirmed = true, key = "owner-delete-key") {
  return new Request("https://glowrush.test/admin/instagram/media/" + mediaId, {
    method: "DELETE",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ confirmed })
  });
}

function environment(DB, extra = {}) {
  return {
    DEPLOYMENT_ENV: "production",
    INSTAGRAM_ACCOUNT_ID: ACCOUNT_ID,
    SOCIAL_ADMIN_API_KEY: "owner-delete-key",
    META_SYSTEM_USER_ACCESS_TOKEN: TOKEN,
    META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN: DELETE_TOKEN,
    DB,
    ...extra
  };
}

test("Instagram deletion fails closed when the Facebook User Token is not configured", async () => {
  let calls=0;
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async()=>{calls++;throw new Error("Meta must not be called");};
  try {
    const response=await worker.fetch(
      deletionRequest(),
      environment(createDatabase(),{META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN:""})
    );
    const body=await response.json();
    assert.equal(response.status,503);
    assert.equal(body.error,"instagram_delete_user_token_missing");
    assert.equal(calls,0);
  } finally {
    globalThis.fetch=previousFetch;
  }
});

test("admin health verifies the Facebook User Token identity without calling unsupported Page edges", async () => {
  const previousFetch=globalThis.fetch;
  const calls=[];
  globalThis.fetch=async input=>{
    const url=new URL(String(input));
    calls.push({path:url.pathname,token:url.searchParams.get("access_token")});
    if(url.pathname==="/v27.0/me"){
      return new Response(JSON.stringify({id:"61586998025480",name:"Conversions API System User"}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/me/permissions"&&url.searchParams.get("access_token")===TOKEN){
      return new Response(JSON.stringify({data:[
        {permission:"instagram_basic",status:"granted"},
        {permission:"pages_show_list",status:"granted"},
        {permission:"pages_read_engagement",status:"granted"},
        {permission:"instagram_content_publish",status:"granted"},
        {permission:"instagram_manage_insights",status:"granted"}
      ]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/1267430826461289"){
      return new Response(JSON.stringify({id:"1267430826461289",name:"Glowrush.uz",instagram_business_account:{id:ACCOUNT_ID}}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID){
      return new Response(JSON.stringify({id:ACCOUNT_ID,username:"glowrush.uz"}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/content_publishing_limit"){
      return new Response(JSON.stringify({data:[]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media"){
      assert.equal(url.searchParams.get("access_token"),TOKEN);
      if(url.searchParams.get("fields").includes("children{")){
        return new Response(JSON.stringify({error:{
          type:"GraphMethodException",code:100,error_subcode:33,message:"Nested media fields unsupported in this test"
        }}),{status:400,headers:{"Content-Type":"application/json"}});
      }
      return new Response(JSON.stringify({data:[{id:MEDIA_ID,media_type:"IMAGE",media_product_type:"FEED"}]}),{
        status:200,headers:{"Content-Type":"application/json"}
      });
    }
    if(url.pathname==="/v27.0/61586998025480/permissions"&&url.searchParams.get("access_token")===DELETE_TOKEN){
      return new Response(JSON.stringify({data:[
        {permission:"instagram_basic",status:"granted"},
        {permission:"instagram_manage_contents",status:"granted"}
      ]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    throw new Error("Unexpected Graph API request "+url.pathname);
  };
  try{
    const response=await worker.fetch(
      new Request("https://glowrush.test/admin/health",{headers:{Authorization:"Bearer owner-delete-key"}}),
      environment(createDatabase())
    );
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.instagramAccountId,ACCOUNT_ID);
    assert.equal(body.metaInstagramDeleteUserTokenConfigured,true);
    assert.equal(body.instagram.verified,true);
    assert.equal(body.instagram.gridReady,true);
    assert.equal(body.instagram.gridRead.verified,true);
    assert.equal(body.instagram.gridRead.requestMode,"fallback");
    assert.equal(body.instagram.gridRead.partial,true);
    assert.equal(body.instagram.gridRead.itemCount,1);
    assert.equal(body.instagram.channel.verified,true);
    assert.equal(body.instagram.publishing.endpointAccessible,true);
    assert.equal(body.instagram.deletion.verified,true);
    assert.equal(body.instagram.deletion.permissions.instagram_manage_contents,true);
    assert.equal(body.instagram.deletion.apiSupported,true);
    assert.equal(body.instagram.deletion.verificationMethod,"user_identity_and_permissions_edge");
    assert.equal(body.instagram.deletion.tokenIdentity.id,"61586998025480");
    assert.equal(body.instagram.tokenDiagnostics.systemUser.verified,true);
    assert.equal(body.instagram.tokenDiagnostics.systemUser.id,"61586998025480");
    assert.equal(body.instagram.tokenDiagnostics.permissions.capabilities.grid.ready,true);
    assert.equal(body.instagram.tokenDiagnostics.facebookPage.verified,true);
    assert.equal(JSON.stringify(body).includes(DELETE_TOKEN),false);
    assert.ok(calls.some(call=>call.path==="/v27.0/me"&&call.token===DELETE_TOKEN));
    assert.equal(calls.some(call=>call.path==="/v27.0/me/accounts"),false);
    assert.ok(calls.some(call=>call.path==="/v27.0/61586998025480/permissions"&&call.token===DELETE_TOKEN));
    assert.equal(body.instagram.deletion.permissions.instagram_basic,true);
    assert.equal(body.instagram.deletion.permissions.instagram_manage_contents,true);
    assert.equal(body.instagram.deletion.apiSupported,true);
  }finally{
    globalThis.fetch=previousFetch;
  }
});



test("admin health isolates an Instagram media-read denial from valid identity and delete access", async () => {
  const previousFetch=globalThis.fetch;
  const calls=[];
  globalThis.fetch=async input=>{
    const url=new URL(String(input));
    calls.push({path:url.pathname,fields:url.searchParams.get("fields"),token:url.searchParams.get("access_token")});
    if(url.pathname==="/v27.0/me"){
      return new Response(JSON.stringify({id:"61586998025480",name:"Conversions API System User"}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/me/permissions"&&url.searchParams.get("access_token")===TOKEN){
      return new Response(JSON.stringify({data:[
        {permission:"instagram_basic",status:"granted"},
        {permission:"pages_show_list",status:"granted"},
        {permission:"pages_read_engagement",status:"granted"},
        {permission:"instagram_content_publish",status:"granted"},
        {permission:"instagram_manage_insights",status:"granted"}
      ]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/1267430826461289"){
      return new Response(JSON.stringify({id:"1267430826461289",name:"Glowrush.uz",instagram_business_account:{id:ACCOUNT_ID}}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID){
      return new Response(JSON.stringify({id:ACCOUNT_ID,username:"glowrush.uz"}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/content_publishing_limit"){
      return new Response(JSON.stringify({data:[]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/61586998025480/permissions"&&url.searchParams.get("access_token")===DELETE_TOKEN){
      return new Response(JSON.stringify({data:[
        {permission:"instagram_basic",status:"granted"},
        {permission:"instagram_manage_contents",status:"granted"}
      ]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media"){
      return new Response(JSON.stringify({error:{
        type:"GraphMethodException",code:100,error_subcode:33,
        message:"Unsupported get request. Object cannot be loaded due to missing permissions."
      }}),{status:400,headers:{"Content-Type":"application/json"}});
    }
    throw new Error("Unexpected Graph API request "+url.pathname);
  };
  try{
    const response=await worker.fetch(
      new Request("https://glowrush.test/admin/health",{headers:{Authorization:"Bearer owner-delete-key"}}),
      environment(createDatabase())
    );
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.instagram.verified,true,"account identity should remain independently verified");
    assert.equal(body.instagram.gridReady,false);
    assert.equal(body.instagram.channel.verified,true);
    assert.equal(body.instagram.gridRead.verified,false);
    assert.equal(body.instagram.gridRead.metaError.code,100);
    assert.equal(body.instagram.gridRead.metaError.subcode,33);
    assert.equal(body.instagram.gridRead.attempts.full.subcode,33);
    assert.equal(body.instagram.gridRead.attempts.fallback.subcode,33);
    assert.equal(body.instagram.deletion.verified,true,"granted deletion scopes remain separate from system-token Grid access");
    assert.equal(body.instagram.deletion.permissions.instagram_basic,true);
    assert.equal(body.instagram.deletion.permissions.instagram_manage_contents,true);
    assert.equal(body.instagram.deletion.apiSupported,true);
    const mediaCalls=calls.filter(call=>call.path==="/v27.0/"+ACCOUNT_ID+"/media");
    assert.equal(mediaCalls.filter(call=>call.token===TOKEN).length,2,"health must test the same primary and fallback media edges used by Grid");
    assert.ok(mediaCalls.filter(call=>call.fields!=="id").every(call=>call.token===TOKEN),"Grid-read diagnostics must use the system-user token");
    assert.equal(JSON.stringify(body).includes(TOKEN),false);
    assert.equal(JSON.stringify(body).includes(DELETE_TOKEN),false);
  }finally{
    globalThis.fetch=previousFetch;
  }
});



test("admin health does not report Grid ready when the connected D1 Instagram channel is missing", async () => {
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async input=>{
    const url=new URL(String(input));
    if(url.pathname==="/v27.0/me"){
      return new Response(JSON.stringify({id:"61586998025480",name:"Conversions API System User"}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/me/permissions"&&url.searchParams.get("access_token")===TOKEN){
      return new Response(JSON.stringify({data:[
        {permission:"instagram_basic",status:"granted"},
        {permission:"pages_show_list",status:"granted"},
        {permission:"pages_read_engagement",status:"granted"},
        {permission:"instagram_content_publish",status:"granted"},
        {permission:"instagram_manage_insights",status:"granted"}
      ]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/1267430826461289"){
      return new Response(JSON.stringify({id:"1267430826461289",name:"Glowrush.uz",instagram_business_account:{id:ACCOUNT_ID}}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID){
      return new Response(JSON.stringify({id:ACCOUNT_ID,username:"glowrush.uz"}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/content_publishing_limit"){
      return new Response(JSON.stringify({data:[]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media"){
      return new Response(JSON.stringify({data:[{id:MEDIA_ID,media_type:"IMAGE",media_product_type:"FEED"}]}),{
        status:200,headers:{"Content-Type":"application/json"}
      });
    }
    throw new Error("Unexpected Graph API request "+url.pathname);
  };
  try{
    const response=await worker.fetch(
      new Request("https://glowrush.test/admin/health",{headers:{Authorization:"Bearer owner-delete-key"}}),
      environment(createDatabase({channel:false}),{META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN:""})
    );
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.instagram.verified,true,"Meta identity is independent from the local channel record");
    assert.equal(body.instagram.gridRead.verified,true,"Meta media access is independently verified");
    assert.equal(body.instagram.channel.verified,false);
    assert.equal(body.instagram.channel.error,"instagram_channel_not_connected");
    assert.equal(body.instagram.gridReady,false,"Grid readiness must include the D1 channel used by /admin/grid");
  }finally{
    globalThis.fetch=previousFetch;
  }
});


test("Instagram delete capability accepts supported owned-media types only", () => {
  assert.equal(isSupportedInstagramMediaType("IMAGE"), true);
  assert.equal(isSupportedInstagramMediaType("VIDEO"), true);
  assert.equal(isSupportedInstagramMediaType("CAROUSEL_ALBUM"), true);
  assert.equal(isSupportedInstagramMediaType("STORY"), false);
  assert.equal(isSupportedInstagramMediaType("CAROUSEL_ALBUM_CHILD"), false);
});

test("Instagram delete errors explain missing permission, unsupported media and invalid token", () => {
  assert.equal(normalizeInstagramDeleteError({ code: 10 }).error, "instagram_delete_permission_missing");
  assert.equal(normalizeInstagramDeleteError({ code: 100, subcode: 2207073 }).error, "instagram_media_type_unsupported");
  assert.equal(normalizeInstagramDeleteError({ code: 190 }).error, "meta_token_invalid");
});

test("Instagram Grid read errors are never mislabeled as delete-token failures", () => {
  assert.equal(normalizeInstagramMediaReadError({code:190}).error,"instagram_grid_read_token_invalid");
  assert.equal(normalizeInstagramMediaReadError({code:10}).error,"instagram_grid_read_permission_missing");
  assert.equal(normalizeInstagramMediaReadError({code:100,subcode:33}).error,"instagram_media_lookup_failed");
});

test("Instagram media deletion requires authentication and never calls Meta for anonymous requests", async () => {
  let calls = 0;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => { calls++; throw new Error("Meta must not be called"); };
  try {
    const response = await worker.fetch(new Request("https://glowrush.test/admin/instagram/media/" + MEDIA_ID, { method: "DELETE" }), environment(createDatabase()));
    assert.equal(response.status, 401);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("Instagram media deletion requires an explicit confirmation before contacting Meta", async () => {
  let calls = 0;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => { calls++; throw new Error("Meta must not be called"); };
  try {
    const response = await worker.fetch(deletionRequest(MEDIA_ID, false), environment(createDatabase()));
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.error, "instagram_delete_confirmation_required");
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("only owner/admin can delete Instagram media; editors are denied before Meta calls", async () => {
  const editorKey = "editor-delete-key";
  const member = { id: "editor-1", name: "Editor", email: "editor@example.invalid", role: "editor", key_hash: await sha256(editorKey) };
  const previousFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error("Meta must not be called"); };
  try {
    const response = await worker.fetch(deletionRequest(MEDIA_ID, true, editorKey), environment(createDatabase({ member })));
    const body = await response.json();
    assert.equal(response.status, 403);
    assert.equal(body.error, "forbidden");
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("Instagram delete verifies account ownership and records only confirmed Meta deletion", async () => {
  const db = createDatabase();
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (input, options = {}) => {
    const url = new URL(String(input));
    calls.push({ method: options.method || "GET", path: url.pathname, token: url.searchParams.get("access_token") });
    if (options.method === "DELETE") {
      assert.equal(url.pathname, "/v27.0/" + MEDIA_ID);
      return new Response(JSON.stringify({ success: true }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    assert.equal(url.pathname, "/v27.0/" + ACCOUNT_ID + "/media");
    return new Response(JSON.stringify({ data: [{ id: MEDIA_ID, media_type: "IMAGE", media_product_type: "FEED", permalink: "https://www.instagram.com/p/example/" }] }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const response = await worker.fetch(deletionRequest(), environment(db));
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.deleted, true);
    assert.equal(body.mediaId, MEDIA_ID);
    assert.deepEqual(calls.map(call => call.method), ["GET", "DELETE"]);
    assert.equal(calls[0].token,TOKEN,"Grid ownership must be checked with the system-user read token");
    assert.equal(calls[1].token,DELETE_TOKEN,"Only the destructive DELETE request may use the delete token");
    assert.ok(db.statements.some(sql => sql.includes("social_activity_log")));
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("Instagram delete refuses media not listed under the connected account", async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (input, options = {}) => {
    calls.push(options.method || "GET");
    return new Response(JSON.stringify({ data: [] }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await worker.fetch(deletionRequest(), environment(createDatabase()));
    const body = await response.json();
    assert.equal(response.status, 404);
    assert.equal(body.error, "instagram_media_not_owned_or_not_in_recent_grid");
    assert.deepEqual(calls, ["GET"]);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("Instagram delete reports missing instagram_manage_contents permission without retrying", async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (_input, options = {}) => {
    calls.push(options.method || "GET");
    if (options.method === "DELETE") {
      return new Response(JSON.stringify({ error: { type: "OAuthException", code: 10, error_subcode: 0, message: "Permission denied" } }), {
        status: 400, headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({ data: [{ id: MEDIA_ID, media_type: "CAROUSEL_ALBUM", media_product_type: "FEED" }] }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const response = await worker.fetch(deletionRequest(), environment(createDatabase()));
    const body = await response.json();
    assert.equal(response.status, 403);
    assert.equal(body.error, "instagram_delete_permission_missing");
    assert.deepEqual(calls, ["GET", "DELETE"]);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("Instagram delete rejects unsupported media types before calling DELETE", async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (_input, options = {}) => {
    calls.push(options.method || "GET");
    return new Response(JSON.stringify({ data: [{ id: MEDIA_ID, media_type: "STORY", media_product_type: "STORY" }] }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const response = await worker.fetch(deletionRequest(), environment(createDatabase()));
    const body = await response.json();
    assert.equal(response.status, 422);
    assert.equal(body.error, "instagram_media_type_unsupported");
    assert.deepEqual(calls, ["GET"]);
  } finally {
    globalThis.fetch = previousFetch;
  }
});


test("Instagram Grid Insights are authenticated, account-scoped and return real views/likes/reposts", async () => {
  const calls=[];
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async input=>{
    const url=new URL(String(input));
    calls.push({path:url.pathname,metric:url.searchParams.get("metric")});
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media"){
      return new Response(JSON.stringify({data:[
        {id:MEDIA_ID,media_type:"VIDEO",media_product_type:"REELS"},
        {id:"18012345678901235",media_type:"IMAGE",media_product_type:"FEED"}
      ]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+MEDIA_ID+"/insights"){
      return new Response(JSON.stringify({data:[
        {name:"views",total_value:{value:12500}},
        {name:"likes",total_value:{value:325}},
        {name:"reposts",total_value:{value:18}}
      ]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    throw new Error("Unexpected Meta URL "+url.pathname);
  };
  try{
    const response=await worker.fetch(
      new Request("https://glowrush.test/admin/grid/insights?ids="+MEDIA_ID,{headers:{Authorization:"Bearer owner-delete-key"}}),
      environment(createDatabase())
    );
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.ok,true);
    assert.deepEqual(body.items,[{id:MEDIA_ID,views:12500,likes:325,comments:null,shares:null,reposts:18,shareCount:18,error:null}]);
    assert.equal(calls.length,2);
    assert.equal(calls[1].metric,"views,likes,comments,shares,reposts");
  }finally{globalThis.fetch=previousFetch}
});

test("Instagram Grid Insights reject anonymous, malformed and oversized requests before Meta calls", async () => {
  let calls=0;
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async()=>{calls++;throw new Error("Meta must not be called")};
  try{
    const anonymous=await worker.fetch(new Request("https://glowrush.test/admin/grid/insights?ids="+MEDIA_ID),environment(createDatabase()));
    assert.equal(anonymous.status,401);
    const invalid=await worker.fetch(
      new Request("https://glowrush.test/admin/grid/insights?ids=not-an-id",{headers:{Authorization:"Bearer owner-delete-key"}}),
      environment(createDatabase())
    );
    assert.equal(invalid.status,400);
    const oversized=Array.from({length:13},(_,index)=>"18012345678901"+String(index).padStart(2,"0")).join(",");
    const tooMany=await worker.fetch(
      new Request("https://glowrush.test/admin/grid/insights?ids="+oversized,{headers:{Authorization:"Bearer owner-delete-key"}}),
      environment(createDatabase())
    );
    assert.equal(tooMany.status,400);
    assert.equal(calls,0);
  }finally{globalThis.fetch=previousFetch}
});

test("Instagram Grid Insights do not fetch metrics for media outside the connected account or not video", async () => {
  const calls=[];
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async input=>{
    const url=new URL(String(input));calls.push(url.pathname);
    return new Response(JSON.stringify({data:[{id:"18012345678901235",media_type:"IMAGE",media_product_type:"FEED"}]}),{
      status:200,headers:{"Content-Type":"application/json"}
    });
  };
  try{
    const response=await worker.fetch(
      new Request("https://glowrush.test/admin/grid/insights?ids="+MEDIA_ID,{headers:{Authorization:"Bearer owner-delete-key"}}),
      environment(createDatabase())
    );
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.items[0].views,null);
    assert.match(body.items[0].error,/только для видео и Reels/);
    assert.equal(calls.length,1);
  }finally{globalThis.fetch=previousFetch}
});

test("Instagram Grid Insights preserve missing metrics as null and explain permission errors", async () => {
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async input=>{
    const url=new URL(String(input));
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media")return new Response(JSON.stringify({data:[{id:MEDIA_ID,media_type:"VIDEO",media_product_type:"REELS"}]}),{
      status:200,headers:{"Content-Type":"application/json"}
    });
    return new Response(JSON.stringify({error:{type:"OAuthException",code:200,message:"Permission denied"}}),{
      status:400,headers:{"Content-Type":"application/json"}
    });
  };
  try{
    const response=await worker.fetch(
      new Request("https://glowrush.test/admin/grid/insights?ids="+MEDIA_ID,{headers:{Authorization:"Bearer owner-delete-key"}}),
      environment(createDatabase())
    );
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.items[0].views,null);
    assert.equal(body.items[0].likes,null);
    assert.equal(body.items[0].reposts,null);
    assert.match(body.items[0].error,/Meta не разрешила читать Insights/);
  }finally{globalThis.fetch=previousFetch}
});


test("Trial Reel ownership lookup uses the Grid token and deletion uses only the delete token", async () => {
  const db=createDatabase({trialRecord:{media_id:MEDIA_ID,shortcode:"ABC123xyz",permalink:"https://www.instagram.com/reel/ABC123xyz/"}});
  const calls=[];
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async(input,options={})=>{
    const url=new URL(String(input));
    calls.push({method:options.method||"GET",path:url.pathname,token:url.searchParams.get("access_token")});
    if(options.method==="DELETE")return new Response(JSON.stringify({success:true}),{status:200,headers:{"Content-Type":"application/json"}});
    return new Response(JSON.stringify({id:MEDIA_ID,media_type:"VIDEO",media_product_type:"REELS",permalink:"https://www.instagram.com/reel/ABC123xyz/"}),{status:200,headers:{"Content-Type":"application/json"}});
  };
  try{
    const response=await worker.fetch(deletionRequest(),environment(db));
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.isTrialReel,true);
    assert.deepEqual(calls.map(call=>call.method),["GET","DELETE"]);
    assert.equal(calls[0].token,TOKEN);
    assert.equal(calls[1].token,DELETE_TOKEN);
  }finally{globalThis.fetch=previousFetch}
});

test("Grid ownership lookup failure reports its own phase and never calls Instagram DELETE", async()=>{
  const calls=[];
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async(input,options={})=>{
    const url=new URL(String(input));
    calls.push({method:options.method||"GET",token:url.searchParams.get("access_token")});
    return new Response(JSON.stringify({error:{type:"OAuthException",code:190,error_subcode:0,message:"Invalid OAuth access token"}}),{status:400,headers:{"Content-Type":"application/json"}});
  };
  try{
    const response=await worker.fetch(deletionRequest(),environment(createDatabase()));
    const body=await response.json();
    assert.equal(response.status,503);
    assert.equal(body.error,"instagram_grid_read_token_invalid");
    assert.equal(body.phase,"ownership_check");
    assert.equal(body.metaCode,190);
    assert.deepEqual(calls.map(call=>call.method),["GET"]);
    assert.equal(calls[0].token,TOKEN);
  }finally{globalThis.fetch=previousFetch}
});
