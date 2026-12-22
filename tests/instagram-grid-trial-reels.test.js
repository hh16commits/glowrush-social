import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";

const ACCOUNT_ID="17841473206961066";
const SYSTEM_TOKEN="grid-system-token";
const REGULAR_REEL_ID="18000000000000001";
const TRIAL_REEL_ID="18000000000000002";

function gridDatabase(){
  const trialRows=[{
    post_id:"trial-post-1",
    caption:"Trial Reel caption",
    trial_strategy:"MANUAL",
    published_at:"2026-12-20T10:00:00.000Z",
    external_post_id:TRIAL_REEL_ID,
    media_id:"media-trial-1",
    mime_type:"video/mp4",
    original_filename:"trial-reel.mp4"
  }];
  return {
    prepare(sql){
      let values=[];
      return {
        bind(...args){values=args;return this;},
        async first(){
          if(sql.includes("FROM social_channels"))return {id:"channel-1",external_account_id:ACCOUNT_ID,username:"glowrush.uz"};
          return null;
        },
        async all(){
          if(sql.includes("trial_strategy IN ('MANUAL','SS_PERFORMANCE')"))return {results:trialRows};
          if(sql.includes("WHERE p.status IN ('draft','scheduled')"))return {results:[]};
          return {results:[]};
        },
        async run(){return {meta:{changes:1}}}
      };
    }
  };
}

test("Instagram Grid returns normal Reels and separately tagged Trial Reels from saved GlowRush metadata",async()=>{
  const previousFetch=globalThis.fetch;
  const calls=[];
  globalThis.fetch=async input=>{
    const url=new URL(String(input));
    calls.push(url.pathname);
    if(url.pathname==="/v27.0/"+ACCOUNT_ID+"/media"){
      return new Response(JSON.stringify({data:[
        {id:REGULAR_REEL_ID,caption:"Normal Reel",media_type:"VIDEO",media_product_type:"REELS",timestamp:"2026-12-21T10:00:00+0000",permalink:"https://www.instagram.com/reel/normal/"},
        {id:"18000000000000003",caption:"Regular post",media_type:"IMAGE",media_product_type:"FEED",timestamp:"2026-12-19T10:00:00+0000",permalink:"https://www.instagram.com/p/post/"}
      ]}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    if(url.pathname==="/v27.0/"+TRIAL_REEL_ID){
      assert.equal(url.searchParams.get("access_token"),SYSTEM_TOKEN);
      return new Response(JSON.stringify({
        id:TRIAL_REEL_ID,caption:"Trial Reel caption",media_type:"VIDEO",media_product_type:"REELS",
        timestamp:"2026-12-20T10:00:00+0000",permalink:"https://www.instagram.com/reel/trial/",
        thumbnail_url:"https://cdn.example.test/trial-thumbnail.jpg"
      }),{status:200,headers:{"Content-Type":"application/json"}});
    }
    throw new Error("Unexpected Meta request: "+url.pathname);
  };
  try{
    const response=await worker.fetch(
      new Request("https://glowrush.test/admin/grid",{headers:{Authorization:"Bearer grid-admin-key"}}),
      {DEPLOYMENT_ENV:"production",INSTAGRAM_ACCOUNT_ID:ACCOUNT_ID,SOCIAL_ADMIN_API_KEY:"grid-admin-key",META_SYSTEM_USER_ACCESS_TOKEN:SYSTEM_TOKEN,DB:gridDatabase()}
    );
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.current.length,2);
    assert.equal(body.current.some(item=>item.id===TRIAL_REEL_ID),false);
    assert.equal(body.current.some(item=>item.id===REGULAR_REEL_ID),true);
    assert.equal(body.trialReels.length,1);
    assert.equal(body.trialReels[0].id,TRIAL_REEL_ID);
    assert.equal(body.trialReels[0].isTrialReel,true);
    assert.equal(body.trialReels[0].trialGraduationStrategy,"MANUAL");
    assert.equal(body.trialReels[0].productType,"REELS");
    assert.equal(body.trialReels[0].thumbnailUrl,"https://cdn.example.test/trial-thumbnail.jpg");
    assert.equal(body.trialReels[0].permalink,"https://www.instagram.com/reel/trial/");
    assert.ok(calls.includes("/v27.0/"+TRIAL_REEL_ID));
  }finally{
    globalThis.fetch=previousFetch;
  }
});
