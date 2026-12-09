import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

function functionSource(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) throw new Error("Function not found: " + marker);
  const open = source.indexOf("{", start);
  let depth = 0, state = "code", escaped = false;
  for (let index = open; index < source.length; index++) {
    const char = source[index], next = source[index + 1];
    if (state === "single" || state === "double" || state === "template") {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if ((state === "single" && char === "'") ||
               (state === "double" && char === '"') ||
               (state === "template" && char === "`")) state = "code";
      continue;
    }
    if (state === "line") { if (char === "\n") state = "code"; continue; }
    if (state === "block") { if (char === "*" && next === "/") { state = "code"; index++; } continue; }
    if (char === "/" && next === "/") { state = "line"; index++; continue; }
    if (char === "/" && next === "*") { state = "block"; index++; continue; }
    if (char === "'") { state = "single"; continue; }
    if (char === '"') { state = "double"; continue; }
    if (char === "`") { state = "template"; continue; }
    if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return source.slice(start, index + 1);
  }
  throw new Error("Unbalanced function: " + marker);
}

function recorder({ fail = false } = {}) {
  const entries = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...params) {
          return {
            async run() {
              if (fail) throw new Error("temporary D1 failure");
              entries.push({ sql, params });
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
  return { DB, entries };
}

const activityFunction = functionSource(worker, "async function recordActivity(env,event)");
const notificationFunction = functionSource(worker, "async function createAdminNotification(env,notification)");
const context = { uuid: () => "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee" };
new vm.Script(activityFunction + "\n" + notificationFunction).runInNewContext(context);

test("activity log writes a minimal event using the shared admin identity", async () => {
  const db = recorder();
  context.env = { DB: db.DB };
  await vm.runInNewContext(
    "recordActivity(env,{action:'post.created',entityType:'post',entityId:'post-1',summary:'Created a draft',metadata:{postType:'image',status:'draft'}})",
    context
  );
  assert.equal(db.entries.length, 1);
  const [entry] = db.entries;
  assert.match(entry.sql, /INSERT INTO social_activity_log/);
  assert.equal(entry.params[1], "admin_api");
  assert.equal(entry.params[2], "post.created");
  assert.equal(entry.params[3], "post");
  assert.equal(entry.params[4], "post-1");
  assert.equal(JSON.parse(entry.params[6]).postType, "image");
});

test("notification inbox stores unread items and bounds message fields", async () => {
  const db = recorder();
  context.env = { DB: db.DB };
  await vm.runInNewContext(
    "createAdminNotification(env,{type:'post.published',title:'Title',message:'Success',entityType:'post',entityId:'post-2',metadata:{postType:'reel'}})",
    context
  );
  assert.equal(db.entries.length, 1);
  const [entry] = db.entries;
  assert.match(entry.sql, /INSERT INTO social_notifications/);
  assert.equal(entry.params[1], "post.published");
  assert.equal(entry.params[2], "Title");
  assert.equal(entry.params[3], "Success");
  assert.equal(entry.params[4], "post");
  assert.equal(entry.params[5], "post-2");
  assert.equal(JSON.parse(entry.params[6]).postType, "reel");
});

test("audit and notification persistence failures never break the primary operation", async () => {
  const db = recorder({ fail: true });
  context.env = { DB: db.DB };
  await assert.doesNotReject(() => vm.runInNewContext(
    "recordActivity(env,{action:'media.deleted',entityType:'media',entityId:'media-1'})", context
  ));
  await assert.doesNotReject(() => vm.runInNewContext(
    "createAdminNotification(env,{type:'post.publish_failed',title:'Failure'})", context
  ));
});

test("activity and notification endpoints are authenticated and have read/mark-read operations", () => {
  assert.match(worker, /url\.pathname===\"\/admin\/activity\"/);
  assert.match(worker, /url\.pathname===\"\/admin\/notifications\"/);
  assert.match(worker, /url\.pathname===\"\/admin\/notifications\/read-all\"/);
  assert.match(worker, /notificationMatch=url\.pathname\.match\(\^\/admin\/notifications/);
  assert.match(worker, /async function requireAdmin\(request, env\)/);
  assert.match(worker, /if \(url\.pathname\.startsWith\(\"\/admin\/\"\)\)/);
});

test("dashboard exposes a notification inbox and an activity log view", () => {
  const marker = "const DASHBOARD_HTML = ";
  const assignment = worker.indexOf(marker);
  assert.notEqual(assignment, -1);
  const literalStart = assignment + marker.length;
  let escaped = false, literalEnd = -1;
  for (let index = literalStart + 1; index < worker.length; index++) {
    const char = worker[index];
    if (escaped) escaped = false;
    else if (char === "\\") escaped = true;
    else if (char === '"') { literalEnd = index + 1; break; }
  }
  assert.ok(literalEnd > literalStart);
  const html = new vm.Script(worker.slice(literalStart,literalEnd)).runInNewContext();
  const script = html.match(/<script>([\s\S]*?)<\/script>/i)?.[1]||"";
  for (const id of ["notificationToggle","notificationPanel","notificationList","navActivity","activityView","activityList"]) {
    assert.ok(html.includes('id="' + id + '"'), "dashboard is missing "+id);
  }
  assert.ok(script.includes('$("navActivity").onclick=()=>view("activity")'));
  assert.ok(script.includes('api("/admin/activity?limit=50&offset="'));
  assert.ok(script.includes('api("/admin/notifications?limit=30"'));
});
