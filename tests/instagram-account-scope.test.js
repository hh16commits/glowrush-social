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

test("Instagram media deletion remains disabled because the official Graph API endpoint does not support it", () => {
  assert.ok(worker.includes("async function getInstagramCleanupStatus(request,env){"));
  assert.ok(worker.includes('import { inspectInstagramMediaDeletionCapability } from "./instagram-media-capability.js";'));
  const cleanupStart = worker.indexOf("async function getInstagramCleanupStatus");
  const cleanupEnd = worker.indexOf("async function testTelegram", cleanupStart);
  const cleanupRoute = worker.slice(cleanupStart, cleanupEnd);
  assert.ok(cleanupRoute.includes("deleteEnabled:false"));
  assert.ok(cleanupRoute.includes('if(!["owner","admin"].includes(identity.role))'));
  for (const forbidden of ["META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN", "META_SYSTEM_USER_ACCESS_TOKEN", "graphGet", "graphDelete"]) {
    assert.equal(cleanupRoute.includes(forbidden), false, forbidden + " must not be used");
  }
});
