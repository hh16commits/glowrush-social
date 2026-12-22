import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";
import { webcrypto } from "node:crypto";

if(!globalThis.crypto)globalThis.crypto=webcrypto;

const ACCOUNT_ID="17841473206961066";
const ADMIN_KEY="trial-import-admin-key";
const CHANNEL_ID="7c642dc0-0914-408d-bd91-c215b962d689";
const CHANNEL={id:CHANNEL_ID,external_account_id:ACCOUNT_ID,username:"glowrush.uz"};

function createDatabase(){
  const imports=new Map();
  const statements=[];
  return {
    imports,statements,
    prepare(sql){
      let values=[];
      return {
        bind(...args){values=args;return this;},
        async first(){
          if(sql.includes("FROM social_channels"))return CHANNEL;
          if(sql.includes("FROM social_trial_reel_imports")&&sql.includes("shortcode=?")){
            return imports.get(values[0]+"|"+values[1])||null;
          }
          if(sql.includes("FROM social_trial_reel_imports")&&sql.includes("WHERE id=?")){
            return [...imports.values()].find(row=>row.id===values[0]&&row.channel_id===values[1])||null;
          }
          return null;
        },
        async all(){
          if(sql.includes("FROM social_trial_reel_imports")){
            return {results:[...imports.values()].filter(row=>row.channel_id===values[0])};
          }
          return {results:[]};
        },
        async run(){
          statements.push(sql);
          if(sql.includes("INSERT INTO social_trial_reel_imports")){
            const [id,channelId,shortcode,permalink,caption,importedBy]=values;
            const key=channelId+"|"+shortcode;
            const current=imports.get(key);
            imports.set(key,{
              id:current?.id||id,channel_id:channelId,shortcode,permalink,
              caption,imported_by:importedBy,created_at:current?.created_at||"2026-12-22 12:00:00"
            });
            return {meta:{changes:1}};
          }
          if(sql.includes("DELETE FROM social_trial_reel_imports")){
            for(const [key,row] of imports.entries()){
              if(row.id===values[0]&&row.channel_id===values[1])imports.delete(key);
            }
            return {meta:{changes:1}};
          }
          return {meta:{changes:1}};
        }
      };
    }
  };
}

function env(DB,extra={}){
  return {
    DEPLOYMENT_ENV:"production",
    INSTAGRAM_ACCOUNT_ID:ACCOUNT_ID,
    SOCIAL_ADMIN_API_KEY:ADMIN_KEY,
    DB,
    ...extra
  };
}
function request(path,body,key=ADMIN_KEY){
  return new Request("https://glowrush.test"+path,{
    method:"POST",
    headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},
    body:JSON.stringify(body)
  });
}

test("Trial Reel link import stores a manual reference without publishing or deleting Instagram media",async()=>{
  const DB=createDatabase();
  const response=await worker.fetch(request("/admin/grid/trial-reels/import",{
    permalinks:[
      "https://www.instagram.com/reel/AbC123_xYz/?igsh=tracking",
      "https://instagram.com/reel/DeF456_uVw/"
    ]
  }),env(DB));
  const body=await response.json();
  assert.equal(response.status,201);
  assert.equal(body.added,2);
  assert.equal(body.duplicates,0);
  assert.equal(DB.imports.size,2);
  assert.equal([...DB.imports.values()][0].permalink,"https://www.instagram.com/reel/AbC123_xYz/");
  assert.equal([...DB.imports.values()][0].caption,"Trial Reel · AbC123_xYz");
  assert.equal(DB.statements.some(sql=>/media_publish|DELETE FROM social_posts|DELETE FROM social_post_targets/.test(sql)),false);
});

test("Trial Reel link import is idempotent and does not create duplicate rows",async()=>{
  const DB=createDatabase();
  const body={permalinks:["https://www.instagram.com/reel/AbC123_xYz/"]};
  const first=await worker.fetch(request("/admin/grid/trial-reels/import",body),env(DB));
  const second=await worker.fetch(request("/admin/grid/trial-reels/import",body),env(DB));
  assert.equal(first.status,201);
  assert.equal(second.status,200);
  const result=await second.json();
  assert.equal(result.added,0);
  assert.equal(result.duplicates,1);
  assert.equal(DB.imports.size,1);
});

test("Trial Reel link import rejects invalid and non-Reel URLs without partial writes",async()=>{
  const DB=createDatabase();
  const response=await worker.fetch(request("/admin/grid/trial-reels/import",{
    permalinks:[
      "https://www.instagram.com/reel/AbC123_xYz/",
      "https://www.instagram.com/p/not-a-reel/"
    ]
  }),env(DB));
  const body=await response.json();
  assert.equal(response.status,400);
  assert.equal(body.error,"invalid_trial_reel_links");
  assert.equal(body.invalidLines.length,1);
  assert.equal(DB.imports.size,0);
});

test("Trial Reel link import requires admin authentication",async()=>{
  const DB=createDatabase();
  const response=await worker.fetch(request("/admin/grid/trial-reels/import",{
    permalinks:["https://www.instagram.com/reel/AbC123_xYz/"]
  },"wrong-key"),env(DB));
  assert.equal(response.status,401);
  assert.equal(DB.imports.size,0);
});

test("Removing an imported Trial Reel removes only its local reference",async()=>{
  const DB=createDatabase();
  await worker.fetch(request("/admin/grid/trial-reels/import",{
    permalinks:["https://www.instagram.com/reel/AbC123_xYz/"]
  }),env(DB));
  const entry=[...DB.imports.values()][0];
  const response=await worker.fetch(new Request("https://glowrush.test/admin/grid/trial-reels/"+entry.id,{
    method:"DELETE",headers:{Authorization:"Bearer "+ADMIN_KEY}
  }),env(DB));
  const body=await response.json();
  assert.equal(response.status,200);
  assert.equal(body.removed,true);
  assert.equal(body.instagramMediaDeleted,false);
  assert.equal(DB.imports.size,0);
  assert.match(body.message,/Оригинальная публикация в Instagram не затронута/);
});
