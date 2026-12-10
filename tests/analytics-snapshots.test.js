import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

function extractFunction(source, marker) {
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

const functions = [
  extractFunction(worker, "async function persistAnalyticsSnapshots"),
  extractFunction(worker, "async function readAnalyticsSnapshots")
].join("\n");
const context = {};
new vm.Script(functions, { filename: "analytics-snapshots.js" }).runInNewContext(context);

function database({ batchRows = [], readRows = [] } = {}) {
  const calls = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...params) {
          return {
            sql, params,
            async all() { calls.push({ type: "all", sql, params }); return { results: readRows }; }
          };
        }
      };
    },
    async batch(statements) {
      calls.push({ type: "batch", statements: statements.map(item => ({ sql: item.sql, params: item.params })) });
      return batchRows.length ? batchRows : statements.map(() => ({ meta: { changes: 1 } }));
    }
  };
  return { DB, calls };
}

test("daily analytics snapshots persist valid dates in bounded batches", async () => {
  const db = database();
  context.env = { DB: db.DB };
  const result = await vm.runInNewContext(
    "persistAnalyticsSnapshots(env,'ig-user',[" +
    JSON.stringify({ date: "2026-12-08", reach: 120, views: 240, accounts_engaged: 30, total_interactions: 45 }) + "," +
    JSON.stringify({ date: "invalid-date", reach: 999 }) + "," +
    JSON.stringify({ date: "2026-12-09", reach: 130, views: 260 }) +
    "])",
    context
  );
  assert.equal(result.saved, 2);
  assert.equal(result.error, null);
  assert.equal(db.calls.length, 1);
  assert.equal(db.calls[0].type, "batch");
  assert.equal(db.calls[0].statements.length, 2);
  assert.match(db.calls[0].statements[0].sql, /ON CONFLICT\(instagram_user_id,snapshot_date\)/);
  assert.match(db.calls[0].statements[0].sql, /sampled_at<datetime\('now','-1 hour'\)/);
  assert.deepEqual(db.calls[0].statements[0].params, ["ig-user", "2026-12-08", 120, 240, 30, 45]);
});

test("snapshot reads are scoped to one Instagram account and requested period", async () => {
  const rows = [{ date: "2026-12-08", reach: 120, views: 240 }];
  const db = database({ readRows: rows });
  context.env = { DB: db.DB };
  const result = await vm.runInNewContext("readAnalyticsSnapshots(env,'ig-user',30)", context);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), rows);
  assert.match(db.calls[0].sql, /WHERE instagram_user_id=\?/);
  assert.match(db.calls[0].sql, /snapshot_date>=date\('now',\?\)/);
  assert.deepEqual(db.calls[0].params, ["ig-user", "-30 days"]);
});

test("analytics history never sums daily unique-account metrics into range totals", () => {
  const helper=extractFunction(worker,"function addDailyAdditiveAnalyticsTotals(summary,trend)");
  assert.match(helper,/\["views","total_interactions"\]/);
  assert.doesNotMatch(helper,/accounts_engaged/);
  assert.doesNotMatch(helper,/result\.reach\s*=|reach:\s*values\.reduce/);
  const endpoint=worker.slice(worker.indexOf("async function getInstagramAnalytics"),worker.indexOf("function gridMediaPreview"));
  assert.match(endpoint,/buildAnalyticsComparison/);
  assert.match(endpoint,/summary=addDailyAdditiveAnalyticsTotals\(summary,trend\)/);
  assert.match(endpoint,/previousSummary=addDailyAdditiveAnalyticsTotals\(previousSummary,previousTrend\)/);
});

test("production migrations match the staging activity and analytics schemas", () => {
  const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
  assert.equal(
    read("db/migrations/0004_activity_notifications.sql"),
    read("db/staging-migrations/0004_activity_notifications.sql")
  );
  assert.equal(
    read("db/migrations/0005_analytics_snapshots.sql"),
    read("db/staging-migrations/0005_analytics_snapshots.sql")
  );
});
