import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectInstagramMediaDeletionCapability } from "../instagram-media-capability.js";
import worker from "../worker.js";

const workerSource = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

test("Instagram media deletion capability fails closed", () => {
  assert.deepEqual(inspectInstagramMediaDeletionCapability(), {
    feature: "instagram_media_deletion",
    supported: false,
    deleteEnabled: false,
    reason: "not_supported_by_instagram_graph_api"
  });
});

test("cleanup diagnostic requires owner/admin and never contacts Meta or reads tokens", async () => {
  const start = workerSource.indexOf("async function getInstagramCleanupStatus(request,env){");
  const end = workerSource.indexOf("\nasync function testTelegram", start);
  assert.ok(start >= 0 && end > start, "cleanup diagnostic route exists");
  const route = workerSource.slice(start, end);
  assert.ok(route.includes("inspectInstagramMediaDeletionCapability()"));
  assert.ok(route.includes("deleteEnabled:false"));
  for (const forbidden of ["META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN", "META_SYSTEM_USER_ACCESS_TOKEN", "graphGet", "graphDelete"]) {
    assert.equal(route.includes(forbidden), false, forbidden + " must not be used");
  }

  let fetchCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { fetchCalls += 1; throw new Error("Meta must not be called"); };
  try {
    const response = await worker.fetch(new Request("https://glowrush.test/admin/instagram/cleanup/status", {
      headers: { Authorization: "Bearer cleanup-test-admin-key" }
    }), {
      DEPLOYMENT_ENV: "production",
      SOCIAL_ADMIN_API_KEY: "cleanup-test-admin-key"
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.capability.supported, false);
    assert.equal(body.deleteEnabled, false);
    assert.equal(body.capability.reason, "not_supported_by_instagram_graph_api");
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("non-admins cannot access the Instagram deletion capability diagnostic", async () => {
  const response = await worker.fetch(new Request("https://glowrush.test/admin/instagram/cleanup/status"), {
    DEPLOYMENT_ENV: "production",
    SOCIAL_ADMIN_API_KEY: "cleanup-test-admin-key"
  });
  assert.equal(response.status, 401);
});
