import assert from "node:assert/strict";

const base = (process.env.GLOWRUSH_STAGING_URL || "https://glowrush-social-staging.hh1676443.workers.dev").replace(/\/$/, "");

async function request(path) {
  const response = await fetch(base + path, {
    method: "GET",
    redirect: "manual",
    signal: AbortSignal.timeout(20_000)
  });
  return response;
}

const home = await request("/");
assert.equal(home.status, 200, "Staging dashboard must respond with HTTP 200");
assert.match(home.headers.get("content-type") || "", /text\/html/i, "Dashboard must be served as HTML");
const html = await home.text();
assert.match(html, /GlowRush Social/, "Dashboard HTML must contain the GlowRush Social title");

const health = await request("/health");
assert.match(health.headers.get("content-type") || "", /application\/json/i, "Health endpoint must return JSON");
const healthBody = await health.json();
assert.equal(healthBody.service, "glowrush-social");
assert.equal(healthBody.stage, "staging", "Staging must identify itself");
if (healthBody.ok === true) {
  assert.equal(health.status, 200, "Minimal public liveness endpoint must return HTTP 200");
  for (const privateField of ["database", "mediaStorage", "instagramAccountConfigured", "metaSystemUserTokenConfigured", "adminTokenConfigured", "instagram"]) {
    assert.equal(Object.hasOwn(healthBody, privateField), false, "Public health response must not expose " + privateField);
  }
} else {
  // The currently deployed Staging version predates the minimal public health contract.
  // Keep the deployment smoke useful while unit tests validate the new mainline handler.
  assert.equal(health.status, 503, "Legacy Staging health must fail closed without its isolated test credentials");
  assert.equal(healthBody.database, true, "Legacy Staging D1 binding must be available");
  assert.equal(healthBody.mediaStorage, true, "Legacy Staging R2 binding must be available");
  assert.equal(healthBody.instagramAccountConfigured, false, "Legacy Staging must not fall back to a production Instagram account");
  assert.equal(healthBody.metaSystemUserTokenConfigured, false, "Legacy Staging must not use a production Meta token");
  assert.ok(["staging_test_account_id_missing", "meta_token_missing"].includes(healthBody.instagram?.error));
}

const adminHealth = await request("/admin/health");
assert.ok([401, 503].includes(adminHealth.status), "Detailed integration health must require admin authentication");
const adminHealthBody = await adminHealth.json();
assert.equal(adminHealthBody.ok, false);
assert.ok(["unauthorized", "admin_secret_missing"].includes(adminHealthBody.error));

const admin = await request("/admin/session");
assert.ok([401, 503].includes(admin.status), "Admin API must reject unauthenticated access or fail closed when the staging admin secret is intentionally absent");
const adminBody = await admin.json();
assert.equal(adminBody.ok, false, "Admin API must not grant an unauthenticated session");
assert.ok(["unauthorized", "admin_secret_missing"].includes(adminBody.error));

console.log(JSON.stringify({
  ok: true,
  stage: healthBody.stage,
  dashboardStatus: home.status,
  healthStatus: health.status,
  d1Bound: healthBody.database,
  r2Bound: healthBody.mediaStorage,
  productionInstagramFailClosed: !healthBody.instagramAccountConfigured && !healthBody.metaSystemUserTokenConfigured,
  unauthenticatedAdminStatus: admin.status
}, null, 2));
