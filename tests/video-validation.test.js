import test from "node:test";
import assert from "node:assert/strict";
import { isSupportedVideoHeader, expectedVideoPartSize } from "../video-validation.js";
import { DASHBOARD_HTML } from "../dashboard-ui.js";
function ftyp(brand, size = 16) {
  const bytes = new Uint8Array(16);
  new DataView(bytes.buffer).setUint32(0, size, false);
  bytes.set(new TextEncoder().encode("ftyp"), 4);
  bytes.set(new TextEncoder().encode(brand), 8);
  return bytes;
}
test("accepts supported MP4 signatures", () => {
  assert.equal(isSupportedVideoHeader(ftyp("isom"), "video/mp4"), true);
  assert.equal(isSupportedVideoHeader(ftyp("mp42"), "video/mp4"), true);
});
test("accepts QuickTime MOV only for QuickTime MIME", () => {
  assert.equal(isSupportedVideoHeader(ftyp("qt  "), "video/quicktime"), true);
  assert.equal(isSupportedVideoHeader(ftyp("qt  "), "video/mp4"), false);
});
test("rejects mismatched, malformed and truncated signatures", () => {
  assert.equal(isSupportedVideoHeader(ftyp("isom"), "video/quicktime"), false);
  assert.equal(isSupportedVideoHeader(ftyp("xxxx"), "video/mp4"), false);
  assert.equal(isSupportedVideoHeader(ftyp("isom", 8), "video/mp4"), false);
  assert.equal(isSupportedVideoHeader(new Uint8Array(8), "video/mp4"), false);
});
test("calculates exact multipart chunk sizes", () => {
  assert.equal(expectedVideoPartSize(35, 16, 1, 3), 16);
  assert.equal(expectedVideoPartSize(35, 16, 2, 3), 16);
  assert.equal(expectedVideoPartSize(35, 16, 3, 3), 3);
  assert.equal(expectedVideoPartSize(35, 16, 4, 3), null);
  assert.equal(expectedVideoPartSize(35, 16, 1, 2), null);
});
import { readFileSync } from "node:fs";

test("publishing uses a conditional lease claim to prevent concurrent attempts", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8") + "\n" + DASHBOARD_HTML;
  assert.match(worker, /UPDATE social_post_targets SET status='publishing', publish_lock_token=\?, publish_lock_expires_at=datetime\('now','\+5 minutes'\)/);
  assert.match(worker, /publish_lock_expires_at IS NULL OR datetime\(publish_lock_expires_at\) <= datetime\('now'\)/);
  assert.match(worker, /publish_already_in_progress/);
});

test("ambiguous media_publish outcomes are blocked from automatic retries", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  assert.match(worker, /post\.target_status === "publish_unknown"/);
  assert.match(worker, /status='publish_unknown', publish_unknown_at=CURRENT_TIMESTAMP/);
  assert.match(worker, /Automatic retry has been blocked/);
});

test("publishing migration adds the lease and attempt audit fields", () => {
  const migration = readFileSync(new URL("../db/migrations/0001_publish_safety.sql", import.meta.url), "utf8");
  for (const column of ["publish_lock_token", "publish_lock_expires_at", "publish_attempt_count", "publish_unknown_at"]) {
    assert.match(migration, new RegExp("ADD COLUMN " + column));
  }
});

test("scheduler skips targets with ambiguous publish outcomes", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  assert.match(worker, /t\.status IN \('pending','failed','publishing'\)/);
  assert.match(worker, /t\.external_post_id IS NULL/);
  assert.match(worker, /t\.publish_lock_expires_at IS NULL OR datetime\(t\.publish_lock_expires_at\) <= datetime\('now'\)/);
  assert.doesNotMatch(worker, /t\.status != 'publish_unknown'/);
});

test("content plan labels ambiguous publish outcomes for manual review", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8") + "\n" + DASHBOARD_HTML;
  assert.match(worker, /Нужна ручная проверка · не повторять/);
});

test("manual reconciliation only accepts a verified media item from the connected Instagram account", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  assert.match(worker, /getReconcileCandidates/);
  assert.match(worker, /confirmReconcile/);
  assert.match(worker, /status !== "publish_unknown"/);
  assert.match(worker, /media_not_found_in_account/);
  assert.match(worker, /media_does_not_match_post/);
  assert.match(worker, /status='published'.*WHERE id=\?/);
  assert.match(worker, /no candidate is marked published automatically/);
});

test("reconciliation UI requires a human to inspect and confirm the Instagram permalink", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8") + "\n" + DASHBOARD_HTML;
  assert.match(worker, /Сверить Instagram/);
  assert.match(worker, /Подтверждаете, что открыли ссылку/);
});

test("publish_unknown is persisted before calling Instagram media_publish", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  const mark = worker.indexOf("status='publish_unknown', publish_unknown_at=CURRENT_TIMESTAMP, error_message='Publish request started");
  const publish = worker.indexOf('"/" + encodeURIComponent(post.external_account_id) + "/media_publish"');
  assert.ok(mark > 0, "pre-publish no-retry state must exist");
  assert.ok(publish > mark, "the safety state must be persisted before the remote side effect");
  assert.match(worker, /datetime\(publish_lock_expires_at\) <= datetime\('now'\)/);
});

test("manual reconciliation accepts only the latest expired lock, never a live publisher lock", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  assert.match(worker, /publish_lock_expires_at && Date\.parse/);
  assert.match(worker, /publish_lock_token IS NULL OR datetime\(publish_lock_expires_at\) <= datetime\('now'\)/);
});
