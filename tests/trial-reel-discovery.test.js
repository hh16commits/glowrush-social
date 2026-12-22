import test from "node:test";
import assert from "node:assert/strict";
import { normalizeFetchLayerTrialReels } from "../trial-reel-discovery.js";

const base={
  transport:"instagram",
  username:"glowrush.uz",
  userId:"17841473206961066",
  status:"ok",
  complete:true,
  checkedThrough:"2026-06-25T00:00:00.000Z",
  since:"2026-06-25T00:00:00.000Z",
  pagesFetched:1,
  notes:[],
  trialReelCount:1,
  trialReels:[{
    id:"4032545535485711226",
    shortcode:"Df2esyXNpN6",
    url:"https://www.instagram.com/reel/Df2esyXNpN6/",
    kind:"video",
    productType:"clips",
    caption:"Trial Reel caption",
    createdAt:"2026-12-12T11:30:00.000Z",
    likeCount:12,
    commentCount:3,
    playCount:456,
    videoDuration:18.5,
    thumbnailUrl:"https://cdn.example.test/trial.jpg",
    author:{username:"glowrush.uz"},
    trial:true
  }]
};

test("FetchLayer Trial Reel response normalizes exact string IDs and public media metadata",()=>{
  const result=normalizeFetchLayerTrialReels(base,"@glowrush.uz");
  assert.equal(result.ok,true);
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].id,"4032545535485711226");
  assert.equal(result.items[0].permalink,"https://www.instagram.com/reel/Df2esyXNpN6/");
  assert.equal(result.items[0].isTrialReel,true);
  assert.equal(result.items[0].likeCount,12);
  assert.equal(result.items[0].playCount,456);
  assert.equal(result.items[0].durationSeconds,18.5);
});

test("FetchLayer Trial Reel discovery rejects data returned for another account",()=>{
  const result=normalizeFetchLayerTrialReels({...base,username:"someone_else"},"glowrush.uz");
  assert.deepEqual(result,{ok:false,error:"fetchlayer_account_mismatch"});
});

test("FetchLayer Trial Reel discovery verifies the connected numeric account ID when returned",()=>{
  const result=normalizeFetchLayerTrialReels({...base,userId:"17841473206961067"},"glowrush.uz","17841473206961066");
  assert.deepEqual(result,{ok:false,error:"fetchlayer_account_mismatch"});
});

test("FetchLayer Trial Reel discovery excludes non-owner collaborations and malformed IDs/URLs",()=>{
  const result=normalizeFetchLayerTrialReels({...base,trialReels:[
    ...base.trialReels,
    {...base.trialReels[0],id:"4032545535485711227",shortcode:"Foreign1",url:"https://www.instagram.com/reel/Foreign1/",author:{username:"other.account"}},
    {...base.trialReels[0],id:"1"},
    {...base.trialReels[0],id:"4032545535485711228",url:"https://evil.example/reel/Df2esyXNpN6/"},
    {...base.trialReels[0],id:"4032545535485711229",trial:false}
  ]},"glowrush.uz");
  assert.equal(result.ok,true);
  assert.equal(result.items.length,1);
});

test("FetchLayer partial scans are kept partial and never claim full coverage",()=>{
  const result=normalizeFetchLayerTrialReels({...base,status:"partial",complete:false},"glowrush.uz");
  assert.equal(result.ok,true);
  assert.equal(result.complete,false);
  assert.equal(result.status,"partial");
});

test("FetchLayer private or restricted accounts are never interpreted as an empty Trial Reel list",()=>{
  assert.equal(normalizeFetchLayerTrialReels({...base,status:"private"},"glowrush.uz").error,"fetchlayer_account_private");
  assert.equal(normalizeFetchLayerTrialReels({...base,status:"restricted"},"glowrush.uz").error,"fetchlayer_account_restricted");
});

test("FetchLayer empty response is a completed scan, not an API error",()=>{
  const result=normalizeFetchLayerTrialReels({...base,status:"empty",complete:true,trialReels:[],trialReelCount:0},"glowrush.uz");
  assert.equal(result.ok,true);
  assert.equal(result.complete,true);
  assert.equal(result.items.length,0);
});
