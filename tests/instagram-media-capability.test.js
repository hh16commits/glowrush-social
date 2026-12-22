import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";
import { isSupportedInstagramMediaType, normalizeInstagramDeleteError } from "../instagram-media-capability.js";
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

function createDatabase({ member = null, channel = true } = {}) {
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

test("Instagram media DELETE endpoint is disabled because Meta does not support deleting IG Media posts", async () => {
  let calls=0;
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async()=>{calls++;throw new Error("Meta must not be called");};
  try {
    const response=await worker.fetch(deletionRequest(),environment(createDatabase(),{META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN:""}));
    const body=await response.json();
    assert.equal(response.status,501);
    assert.equal(body.error,"instagram_media_delete_api_unsupported");
    assert.equal(calls,0);
  } finally {
    globalThis.fetch=previousFetch;
  }
});

test("admin health confirms actual Meta token scopes using the documented user permissions edge", async () => {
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
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media"&&url.searchParams.get("access_token")===DELETE_TOKEN){
      return new Response(JSON.stringify({data:[{id:MEDIA_ID}]}),{status:200,headers:{"Content-Type":"application/json"}});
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
    assert.equal(body.instagram.deletion.apiSupported,false);
    assert.equal(body.instagram.deletion.verificationMethod,"user_identity_and_permissions_edge");
    assert.equal(body.instagram.deletion.tokenIdentity.id,"61586998025480");
    assert.equal(body.instagram.tokenDiagnostics.systemUser.verified,true);
    assert.equal(body.instagram.tokenDiagnostics.systemUser.id,"61586998025480");
    assert.equal(body.instagram.tokenDiagnostics.permissions.capabilities.grid.ready,true);
    assert.equal(body.instagram.tokenDiagnostics.facebookPage.verified,true);
    assert.equal(JSON.stringify(body).includes(DELETE_TOKEN),false);
    assert.ok(calls.some(call=>call.path==="/v27.0/me"&&call.token===DELETE_TOKEN));
    assert.ok(calls.some(call=>call.path==="/v27.0/61586998025480/permissions"&&call.token===DELETE_TOKEN));
    assert.equal(calls.some(call=>call.path==="/v27.0/me/accounts"),false);
    assert.ok(calls.some(call=>call.path===`/v27.0/${ACCOUNT_ID}/media`&&call.token===DELETE_TOKEN));
    assert.equal(body.instagram.deletion.permissions.instagram_basic,true);
    assert.equal(body.instagram.deletion.permissions.instagram_manage_contents,null);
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
    assert.equal(body.instagram.deletion.verified,true,"delete-token read access must remain a separate capability");
    assert.equal(body.instagram.deletion.permissions.instagram_basic,true);
    assert.equal(body.instagram.deletion.permissions.instagram_manage_contents,true);
    assert.equal(body.instagram.deletion.apiSupported,false);
    const mediaCalls=calls.filter(call=>call.path==="/v27.0/"+ACCOUNT_ID+"/media");
    assert.equal(mediaCalls.filter(call=>call.token===TOKEN).length,2,"health must test the same primary and fallback media edges used by Grid");
    assert.ok(mediaCalls.every(call=>call.token===TOKEN),"Grid-read diagnostics must use the system-user token");
    assert.ok(calls.some(call=>call.path==="/v27.0/61586998025480/permissions"&&call.token===DELETE_TOKEN),"token scopes must be read through the user permissions edge");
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

test("Instagram media DELETE route requires an authenticated owner/admin and never calls unsupported Meta API", async () => {
  let calls=0;
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async()=>{calls++;throw new Error("Meta must not be called");};
  try{
    const anonymous=await worker.fetch(
      new Request("https://glowrush.test/admin/instagram/media/"+MEDIA_ID,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirmed:true})}),
      environment(createDatabase())
    );
    assert.equal(anonymous.status,401);
    const response=await worker.fetch(deletionRequest(),environment(createDatabase()));
    const body=await response.json();
    assert.equal(response.status,501);
    assert.equal(body.error,"instagram_media_delete_api_unsupported");
    assert.match(body.message,/Meta не поддерживает удаление публикаций IG Media/i);
    assert.equal(calls,0);
  }finally{globalThis.fetch=previousFetch;}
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
    assert.deepEqual(body.items,[{id:MEDIA_ID,views:12500,likes:325,reposts:18,error:null}]);
    assert.equal(calls.length,2);
    assert.equal(calls[1].metric,"views,likes,reposts");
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

test("Instagram media DELETE endpoint is disabled because Meta does not support deleting IG Media posts", async () => {
  let calls=0;
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async()=>{calls++;throw new Error("Meta must not be called");};
  try {
    const response=await worker.fetch(deletionRequest(),environment(createDatabase(),{META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN:""}));
    const body=await response.json();
    assert.equal(response.status,501);
    assert.equal(body.error,"instagram_media_delete_api_unsupported");
    assert.equal(calls,0);
  } finally {
    globalThis.fetch=previousFetch;
  }
});

test("admin health confirms actual Meta token scopes using the documented user permissions edge", async () => {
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
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media"&&url.searchParams.get("access_token")===DELETE_TOKEN){
      return new Response(JSON.stringify({data:[{id:MEDIA_ID}]}),{status:200,headers:{"Content-Type":"application/json"}});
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
    assert.equal(body.instagram.deletion.apiSupported,false);
    assert.equal(body.instagram.deletion.verificationMethod,"user_identity_and_permissions_edge");
    assert.equal(body.instagram.deletion.tokenIdentity.id,"61586998025480");
    assert.equal(body.instagram.tokenDiagnostics.systemUser.verified,true);
    assert.equal(body.instagram.tokenDiagnostics.systemUser.id,"61586998025480");
    assert.equal(body.instagram.tokenDiagnostics.permissions.capabilities.grid.ready,true);
    assert.equal(body.instagram.tokenDiagnostics.facebookPage.verified,true);
    assert.equal(JSON.stringify(body).includes(DELETE_TOKEN),false);
    assert.ok(calls.some(call=>call.path==="/v27.0/me"&&call.token===DELETE_TOKEN));
    assert.ok(calls.some(call=>call.path==="/v27.0/61586998025480/permissions"&&call.token===DELETE_TOKEN));
    assert.equal(calls.some(call=>call.path==="/v27.0/me/accounts"),false);
    assert.ok(calls.some(call=>call.path===`/v27.0/${ACCOUNT_ID}/media`&&call.token===DELETE_TOKEN));
    assert.equal(body.instagram.deletion.permissions.instagram_basic,true);
    assert.equal(body.instagram.deletion.permissions.instagram_manage_contents,null);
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
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media"&&url.searchParams.get("access_token")===DELETE_TOKEN){
      return new Response(JSON.stringify({data:[{id:MEDIA_ID}]}),{status:200,headers:{"Content-Type":"application/json"}});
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
    assert.equal(body.instagram.deletion.verified,true,"delete-token read access must remain a separate capability");
    assert.equal(body.instagram.deletion.permissions.instagram_basic,true);
    assert.equal(body.instagram.deletion.permissions.instagram_manage_contents,true);
    assert.equal(body.instagram.deletion.apiSupported,false);
    const mediaCalls=calls.filter(call=>call.path==="/v27.0/"+ACCOUNT_ID+"/media");
    assert.equal(mediaCalls.filter(call=>call.token===TOKEN).length,2,"health must test the same primary and fallback media edges used by Grid");
    assert.ok(mediaCalls.filter(call=>call.fields!=="id").every(call=>call.token===TOKEN),"Grid-read diagnostics must use the system-user token");
    assert.ok(mediaCalls.some(call=>call.fields==="id"),"delete-token preflight must use read-only media access");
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

test("Instagram media DELETE route requires an authenticated owner/admin and never calls unsupported Meta API", async () => {
  let calls=0;
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async()=>{calls++;throw new Error("Meta must not be called");};
  try{
    const anonymous=await worker.fetch(
      new Request("https://glowrush.test/admin/instagram/media/"+MEDIA_ID,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirmed:true})}),
      environment(createDatabase())
    );
    assert.equal(anonymous.status,401);
    const response=await worker.fetch(deletionRequest(),environment(createDatabase()));
    const body=await response.json();
    assert.equal(response.status,501);
    assert.equal(body.error,"instagram_media_delete_api_unsupported");
    assert.match(body.message,/Meta не поддерживает удаление публикаций IG Media/i);
    assert.equal(calls,0);
  }finally{globalThis.fetch=previousFetch;}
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
    assert.deepEqual(body.items,[{id:MEDIA_ID,views:12500,likes:325,reposts:18,error:null}]);
    assert.equal(calls.length,2);
    assert.equal(calls[1].metric,"views,likes,reposts");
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
