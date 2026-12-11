import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";

test("public health endpoint is a minimal liveness response", async () => {
  const response = await worker.fetch(new Request("https://glowrush.test/health"), {
    DEPLOYMENT_ENV: "staging",
    DB: {},
    MEDIA: {},
    SOCIAL_ADMIN_API_KEY: "must-not-be-disclosed"
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body, {
    ok: true,
    service: "glowrush-social",
    stage: "staging"
  });
});

test("detailed integration health is protected by the admin gate", async () => {
  const response = await worker.fetch(new Request("https://glowrush.test/admin/health"), {
    DEPLOYMENT_ENV: "staging",
    DB: {},
    MEDIA: {}
  });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.error, "admin_secret_missing");
});
