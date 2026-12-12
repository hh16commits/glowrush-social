import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectInstagramCleanupPermissions } from "../instagram-cleanup-auth.js";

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
