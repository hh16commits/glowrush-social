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

const persistSource = functionSource(worker, "async function persistAnalyticsSnapshots(env,instagramUserId,points)");
const readSource = functionSource(worker, "async function readAnalyticsSnapshots(env,instagramUserId,days)");
const context = {};
new vm.Script(persistSource + "\n" + readSource, { filename: "analytics-history.js" }).runInNewContext(context);

function fakeDatabase({ failBatch = false, resultRows = [], batchChanges = 1 } = {}) {
  const batches = [];
  const queries = [];
  return {
    batches,
    queries,
    DB: {
      prepare(sql) {
        return {
          bind(...params) {
            const statement = { sql, params };
            queries.push(statement);
            return {
              ...statement,
              async all() {
                return { results: resultRows };
              }
            };
          }
        };
      },
      async batch(statements) {
        batches.push(statements);
        if (failBatch) throw new Error("staging D1 unavailable");
        return statements.map(() => ({ meta: { changes: batchChanges } }));
      }
    }
  };
}

test("daily analytics snapshots accept valid dates and store each metric separately", async () => {
  const db = fakeDatabase();
  const env = { DB: db.DB };
  const points = [
    { date: "2026-12-08", reach: 100, views: 240, accounts_engaged: 31, total_interactions: 42 },
    { date: "invalid-date", reach: 999, views: 999 },
    { date: "2026-12-09", reach: 110, views: 260, accounts_engaged: 35, total_interactions: 48 }
  ];
  const result = await vm.runInNewContext(
    "persistAnalyticsSnapshots(env,userId,points)",
    { ...context, env, userId: "17841473206961066", points }
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { saved: 2, error: null });
  assert.equal(db.batches.length, 1);
  assert.equal(db.batches[0].length, 2);
  assert.equal(db.batches[0][0].params[0], "17841473206961066");
  assert.equal(db.batches[0][0].params[1], "2026-12-08");
  assert.equal(db.batches[0][0].params[2], 100);
  assert.equal(db.batches[0][0].params[3], 240);
});

test("snapshot writes are batched and do not update the same date more than hourly", async () => {
  const db = fakeDatabase({ batchChanges: 0 });
  const env = { DB: db.DB };
  const points = Array.from({ length: 30 }, (_, index) => ({
    date: "2026-11-" + String(index + 1).padStart(2, "0"),
    reach: index + 10,
    views: index * 3
  }));
  const result = await vm.runInNewContext(
    "persistAnalyticsSnapshots(env,userId,points)",
    { ...context, env, userId: "ig-account", points }
  );
  assert.equal(result.saved, 0);
  assert.equal(db.batches.length, 2);
  assert.equal(db.batches[0].length, 25);
  assert.equal(db.batches[1].length, 5);
  const sql = db.batches[0][0].sql;
  assert.match(sql, /sampled_at<datetime\('now','-1 hour'\)/);
  assert.match(sql, /reach=COALESCE\(excluded\.reach/);
  assert.match(sql, /views=COALESCE\(excluded\.views/);
});

test("snapshot persistence failures are isolated from the analytics response", async () => {
  const db = fakeDatabase({ failBatch: true });
  const env = { DB: db.DB };
  const result = await vm.runInNewContext(
    "persistAnalyticsSnapshots(env,'ig-account',[{date:'2026-12-09',reach:8}])",
    { ...context, env }
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { saved: 0, error: "snapshot_write_failed" });
});

test("saved daily snapshots can be loaded for a selected history window", async () => {
  const resultRows = [
    { date: "2026-12-08", reach: 20, views: 40, sampled_at: "2026-12-08 12:00:00" },
    { date: "2026-12-09", reach: 25, views: 51, sampled_at: "2026-12-09 12:00:00" }
  ];
  const db = fakeDatabase({ resultRows });
  const env = { DB: db.DB };
  const result = await vm.runInNewContext(
    "readAnalyticsSnapshots(env,'ig-account',30)",
    { ...context, env }
  );
  assert.equal(result.length, 2);
  assert.equal(db.queries[0].params[0], "ig-account");
  assert.equal(db.queries[0].params[1], "-30 days");
});

test("range fallback sums additive metrics but never sums daily unique reach", () => {
  const fallbackStart = worker.indexOf("// If total_over_range is unavailable");
  const mediaStart = worker.indexOf("  let mediaItems = [];", fallbackStart);
  assert.ok(fallbackStart >= 0 && mediaStart > fallbackStart);
  const fallback = worker.slice(fallbackStart, mediaStart);
  assert.match(fallback, /\["views", "accounts_engaged", "total_interactions"\]/);
  assert.doesNotMatch(fallback, /\["reach"\s*,/);
});

test("expanded analytics response and dashboard expose profile metrics and history status", () => {
  for (const field of ["followersCount", "mediaCount", "profile_views", "website_clicks", "profile_links_taps"]) {
    assert.ok(worker.includes(field), "worker response is missing " + field);
  }
  const marker = "const DASHBOARD_HTML = ";
  const assignment = worker.indexOf(marker);
  assert.notEqual(assignment, -1);
  const start = assignment + marker.length;
  let escaped = false, finish = -1;
  for (let index = start + 1; index < worker.length; index++) {
    const char = worker[index];
    if (escaped) escaped = false;
    else if (char === "\\") escaped = true;
    else if (char === '"') { finish = index + 1; break; }
  }
  assert.ok(finish > start);
  const html = new vm.Script(worker.slice(start, finish)).runInNewContext();
  for (const id of [
    "analyticsFollowers", "analyticsMediaCount", "analyticsProfileViews",
    "analyticsWebsiteClicks", "analyticsProfileLinks", "analyticsHistoryStatus"
  ]) {
    assert.ok(html.includes('id="' + id + '"'), "dashboard is missing " + id);
  }
  const inline = html.match(/<script>([\s\S]*?)<\/script>/i)?.[1] || "";
  assert.match(inline, /profileMetrics\.profile_views/);
  assert.match(inline, /data\.history/);
});
