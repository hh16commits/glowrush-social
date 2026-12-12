import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectInstagramCleanupPermissions } from "../instagram-cleanup-auth.js";
import worker from "../worker.js";

const workerSource = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const dashboardSource = readFileSync(new URL("../dashboard-ui.js", import.meta.url), "utf8");

test("cleanup authorization requires both Instagram Basic and Manage Contents", () => {
  const result = inspectInstagramCleanupPermissions([
    { permission: "instagram_basic", status: "granted" },
    { permission: "instagram_manage_contents", status: "granted" }
  ]);
  assert.deepEqual(result, {
    instagramBasic: "granted",
    instagramManageContents: "granted",
    permissionReady: true
  });
});

test("a missing or declined dependency never reports deletion permission ready", () => {
  const missingBasic = inspectInstagramCleanupPermissions([
    { permission: "instagram_manage_contents", status: "granted" }
  ]);
  assert.equal(missingBasic.instagramBasic, "missing");
  assert.equal(missingBasic.permissionReady, false);

  const declined = inspectInstagramCleanupPermissions([
    { permission: "instagram_basic", status: "granted" },
    { permission: "instagram_manage_contents", status: "declined" }
  ]);
  assert.equal(declined.instagramManageContents, "declined");
  assert.equal(declined.permissionReady, false);
});

test("unknown permission responses fail closed", () => {
  assert.deepEqual(inspectInstagramCleanupPermissions(null), {
    instagramBasic: "missing",
    instagramManageContents: "missing",
    permissionReady: false
  });
  assert.equal(inspectInstagramCleanupPermissions([
    { permission: "instagram_manage_contents", status: "granted" },
    { permission: "instagram_basic", status: "expired" }
  ]).permissionReady, false);
});

test("cleanup diagnostics use only the dedicated Facebook User Access Token", () => {
  const start = workerSource.indexOf("async function getInstagramCleanupStatus(request,env){");
  const end = workerSource.indexOf("\nasync function ", start + 1);
  assert.ok(start >= 0 && end > start, "cleanup diagnostic route exists");
  const route = workerSource.slice(start, end);
  assert.match(route, /META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN/);
  assert.doesNotMatch(route, /env\.META_SYSTEM_USER_ACCESS_TOKEN/);
  assert.match(route, /graphGet\("\/me\/permissions",token\)/);
  assert.match(route, /deletionEndpointStatus:"not_probed"/);
  assert.match(route, /deleteEnabled:false/);
  assert.doesNotMatch(route, /graphDelete|method:\s*["']DELETE["']/i);
});

test("dashboard explains the separate token and keeps destructive actions disabled", () => {
  assert.ok(dashboardSource.includes("Facebook User Access Token"));
  assert.ok(dashboardSource.includes("System User Token"));
  assert.ok(dashboardSource.includes("проверка DELETE для конкретного материала не выполнялась"));
  assert.doesNotMatch(dashboardSource, /\/admin\/instagram\/cleanup\/delete/);
});


test("missing dedicated token does not fall back to the existing System User token", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    throw new Error("Meta must not be called when the deletion token is missing.");
  };
  try {
    const response = await worker.fetch(new Request("https://glowrush.test/admin/instagram/cleanup/status", {
      headers: { Authorization: "Bearer cleanup-test-admin-key" }
    }), {
      DEPLOYMENT_ENV: "production",
      INSTAGRAM_ACCOUNT_ID: "17841473206961066",
      SOCIAL_ADMIN_API_KEY: "cleanup-test-admin-key",
      META_SYSTEM_USER_ACCESS_TOKEN: "existing-system-user-token-fixture",
      DB: {
        prepare: () => ({
          first: async () => ({ external_account_id: "17841473206961066", username: "glowrush.uz" })
        })
      }
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.token.status, "not_configured");
    assert.equal(body.permission.status, "not_configured");
    assert.equal(body.deleteEnabled, false);
    assert.equal(body.deletionEndpointStatus, "not_probed");
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("configured deletion token verifies scopes and the exact connected Instagram account using GET only", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(input);
    requests.push({ path: url.pathname, method: init.method || "GET" });
    if (url.pathname.endsWith("/me/permissions")) {
      return Response.json({ data: [
        { permission: "instagram_basic", status: "granted" },
        { permission: "instagram_manage_contents", status: "granted" }
      ] });
    }
    if (url.pathname.endsWith("/17841473206961066")) {
      return Response.json({ id: "17841473206961066", username: "glowrush.uz" });
    }
    throw new Error("Unexpected Meta endpoint in test: " + url.pathname);
  };
  try {
    const response = await worker.fetch(new Request("https://glowrush.test/admin/instagram/cleanup/status", {
      headers: { Authorization: "Bearer cleanup-test-admin-key" }
    }), {
      DEPLOYMENT_ENV: "production",
      INSTAGRAM_ACCOUNT_ID: "17841473206961066",
      SOCIAL_ADMIN_API_KEY: "cleanup-test-admin-key",
      META_SYSTEM_USER_ACCESS_TOKEN: "existing-system-user-token-fixture",
      META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN: "facebook-user-token-test-fixture",
      DB: {
        prepare: () => ({
          first: async () => ({ external_account_id: "17841473206961066", username: "glowrush.uz" })
        })
      }
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.token.status, "configured");
    assert.equal(body.permissionReady, true);
    assert.equal(body.accountVerified, true);
    assert.equal(body.permission.status, "granted");
    assert.equal(body.deleteEnabled, false);
    assert.equal(body.deletionEndpointStatus, "not_probed");
    assert.deepEqual(requests.map(item => item.method), ["GET", "GET"]);
    assert.equal(requests.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
