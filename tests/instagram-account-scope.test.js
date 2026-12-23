import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveInstagramAccountId } from "../publishing-engine.js";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

test("Staging refuses to inherit the production Instagram account ID", () => {
  assert.equal(resolveInstagramAccountId({DEPLOYMENT_ENV:"staging"}), null);
  assert.equal(resolveInstagramAccountId({DEPLOYMENT_ENV:"Staging",INSTAGRAM_ACCOUNT_ID:""}), null);
  assert.equal(resolveInstagramAccountId({DEPLOYMENT_ENV:"staging",INSTAGRAM_ACCOUNT_ID:"not-an-account"}), null);
});

test("Staging accepts only an explicit numeric test account ID", () => {
  assert.equal(resolveInstagramAccountId({DEPLOYMENT_ENV:"staging",INSTAGRAM_ACCOUNT_ID:"17841479999999999"}),"17841479999999999");
});

test("Production retains its existing account default unless explicitly overridden", () => {
  assert.equal(resolveInstagramAccountId({}),"17841473206961066");
  assert.equal(resolveInstagramAccountId({DEPLOYMENT_ENV:"production"}),"17841473206961066");
  assert.equal(resolveInstagramAccountId({INSTAGRAM_ACCOUNT_ID:"17841470000000001"}),"17841470000000001");
});

test("All external publishing and scheduled paths reject an account mismatch", () => {
  assert.match(worker,/const accountId=resolveInstagramAccountId\(env\)/);
  assert.match(worker,/if\(String\(post\.external_account_id\)!==accountId\)/);
  assert.match(worker,/if\(String\(channel\.external_account_id\)!==accountId\)/);
  assert.match(worker,/c\.external_account_id=\?/);
  assert.match(worker,/stage: env\.DEPLOYMENT_ENV \|\| "production"/);
});

const stagingConfig = JSON.parse(readFileSync(new URL("../wrangler.staging.jsonc", import.meta.url), "utf8"));

test("Staging Worker keeps isolated bindings, explicit environment guard and Cron", () => {
  assert.equal(stagingConfig.vars?.DEPLOYMENT_ENV, "staging");
  assert.deepEqual(stagingConfig.triggers?.crons, ["*/1 * * * *"]);
  assert.equal(stagingConfig.d1_databases?.[0]?.database_name, "glowrush-social-staging-db");
  assert.equal(stagingConfig.d1_databases?.[0]?.database_id, "b6287652-51d2-45e5-a5a4-b6dc5d330d00");
  assert.equal(stagingConfig.r2_buckets?.[0]?.bucket_name, "glowrush-social-staging-media");
});

test("Instagram media deletion is owner/admin-only, confirmed and scoped to the connected account", () => {
  assert.ok(worker.includes('import { isSupportedInstagramMediaType, normalizeInstagramDeleteError, normalizeInstagramMediaReadError } from "./instagram-media-capability.js";'));
  const deleteStart = worker.indexOf("async function deleteInstagramMedia(request,mediaId,env) {");
  const deleteEnd = worker.indexOf("async function testTelegram(request,env){", deleteStart);
  assert.ok(deleteStart >= 0 && deleteEnd > deleteStart, "Instagram delete handler exists");
  const handler = worker.slice(deleteStart, deleteEnd);
  assert.ok(handler.includes('if(!["owner","admin"].includes(identity.role))'));
  assert.ok(handler.includes('input?.confirmed!==true'));
  assert.ok(handler.includes('resolveInstagramAccountId(env)'));
  assert.ok(handler.includes('social_channels'));
  assert.ok(handler.includes('"/"+encodeURIComponent(accountId)+"/media?fields=id,media_type,media_product_type,timestamp,permalink&limit=100"'));
  assert.ok(handler.includes('String(item?.id||"")===mediaId'));
  assert.ok(handler.includes('isSupportedInstagramMediaType(media.media_type)'));
  assert.ok(handler.includes('graphGet("/"+encodeURIComponent(accountId)+"/media?fields=id,media_type,media_product_type,timestamp,permalink&limit=100",readToken)'));
  assert.ok(handler.includes('graphDelete("/"+encodeURIComponent(mediaId),deleteToken)'));
  assert.ok(handler.includes('recordActivity(env'));
  assert.equal(handler.includes("env.MEDIA.delete"), false);
  assert.equal(worker.includes("getInstagramCleanupStatus"), false);
  assert.ok(worker.includes('request.method==="DELETE"&&instagramMediaDeleteMatch'));
});

test("Instagram Grid loads Trial Reels from saved trial metadata, not from media_type guesses", () => {
  assert.ok(worker.includes("p.trial_strategy IN ('MANUAL','SS_PERFORMANCE')"));
  assert.ok(worker.includes("t.status='published' AND t.external_post_id IS NOT NULL"));
  assert.ok(worker.includes("trialReels.push({"));
  assert.ok(worker.includes('origin:"glowrush_trial_publish"'));
  assert.ok(worker.includes("trialReels,"));
  assert.ok(worker.includes('"/"+encodeURIComponent(String(row.external_post_id))+"?fields=id,caption,media_type,media_product_type,timestamp,permalink,thumbnail_url,media_url"'));
});
