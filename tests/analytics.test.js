import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

function extractFunction(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) throw new Error("Function not found: " + marker);
  const open = source.indexOf("{", start);
  let depth = 0;
  let state = "code";
  let escaped = false;

  for (let index = open; index < source.length; index++) {
    const char = source[index];
    const next = source[index + 1];

    if (state === "single" || state === "double" || state === "template") {
      if (escaped) escaped = false;
      else if (char === "\\\\") escaped = true;
      else if ((state === "single" && char === "'") ||
               (state === "double" && char === '"') ||
               (state === "template" && char === "`")) state = "code";
      continue;
    }
    if (state === "line") { if (char === "\\n") state = "code"; continue; }
    if (state === "block") {
      if (char === "*" && next === "/") { state = "code"; index++; }
      continue;
    }
    if (char === "/" && next === "/") { state = "line"; index++; continue; }
    if (char === "/" && next === "*") { state = "block"; index++; continue; }
    if (char === "'") { state = "single"; continue; }
    if (char === '"') { state = "double"; continue; }
    if (char === "`") { state = "template"; continue; }
    if (char === "{") depth++;
    else if (char === "}") {
      depth--;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  throw new Error("Unbalanced function: " + marker);
}

const helperNames = [
  "function insightNumber(value)",
  "function mapInsightTotals(data)",
  "function mapInsightTrend(data)",
  "function calculateEngagementRate(interactions, reach)",
  "function insightsErrorMessage(error)",
  "function canEditPost(post)",
  "function validateSchedule(value)",
  "function isSupportedPostMedia(postType,mimeType)"
];
const helpers = helperNames.map(name => extractFunction(worker, name)).join("\n");
const context = {};
new vm.Script(helpers, { filename: "instagram-analytics-helpers.js" }).runInNewContext(context);

test("account insight totals accept Meta total_value and one-value responses", () => {
  const result = vm.runInNewContext(
    "mapInsightTotals([{name:'views',total_value:{value:1200}},{name:'reach',values:[{value:450}]},{name:'accounts_engaged',total_value:{value:'83'}}])",
    context
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    views: 1200,
    reach: 450,
    accounts_engaged: 83
  });
});

test("daily trend merges metric samples by date and sorts chronologically", () => {
  const result = vm.runInNewContext(
    "mapInsightTrend([{name:'views',values:[{end_time:'2026-12-02T00:00:00+0000',value:20},{end_time:'2026-12-01T00:00:00+0000',value:10}]},{name:'reach',values:[{end_time:'2026-12-01T00:00:00+0000',value:7}]}])",
    context
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result)), [
    { date: "2026-12-01", views: 10, reach: 7 },
    { date: "2026-12-02", views: 20 }
  ]);
});

test("daily reach is not silently aggregated as a period-level unique reach", () => {
  const result = vm.runInNewContext(
    "mapInsightTotals([{name:'reach',values:[{value:10},{value:12}]}])",
    context
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {});
});

test("engagement rate is interactions divided by reach and handles empty reach", () => {
  assert.equal(vm.runInNewContext("calculateEngagementRate(18, 240)", context), 7.5);
  assert.equal(vm.runInNewContext("calculateEngagementRate(10, 0)", context), null);
  assert.equal(vm.runInNewContext("calculateEngagementRate(10, null)", context), null);
});

test("Meta permission errors are translated into an actionable message", () => {
  const result = vm.runInNewContext(
    "insightsErrorMessage(new Error('Meta Graph API request failed (code 200): permission denied'))",
    context
  );
  assert.match(result, /instagram_manage_insights/);
});

test("unknown Meta errors do not expose upstream exception details", () => {
  const result = vm.runInNewContext(
    "insightsErrorMessage(new Error('request failed: bearer=secret-token internal-host'))",
    context
  );
  assert.equal(result, "Не удалось получить данные Instagram от Meta. Повторите попытку позже.");
  assert.doesNotMatch(result, /secret-token|internal-host/);
});

test("known Meta rate-limit and token errors retain actionable guidance", () => {
  const rateLimit = vm.runInNewContext(
    "insightsErrorMessage({metaError:{code:80002},message:'upstream detail'})",
    context
  );
  const token = vm.runInNewContext(
    "insightsErrorMessage({metaError:{code:190},message:'upstream detail'})",
    context
  );
  assert.match(rateLimit, /частоту запросов/);
  assert.match(token, /токен доступа/);
  assert.doesNotMatch(rateLimit + token, /upstream detail/);
});


test("only drafts and scheduled posts with safe pending targets can be edited", () => {
  const good = { status: "scheduled", target_status: "pending", external_post_id: null, publish_lock_token: null, publish_lock_expires_at: null };
  const call = value => vm.runInNewContext("canEditPost(" + JSON.stringify(value) + ")", context);
  assert.equal(call(good), true);
  assert.equal(call({...good, status:"published"}), false);
  assert.equal(call({...good, target_status:"publishing"}), false);
  assert.equal(call({...good, target_status:"publish_unknown"}), false);
  assert.equal(call({...good, external_post_id:"123456"}), false);
  assert.equal(call({...good, publish_lock_token:"lease"}), false);
  assert.equal(call({...good, publish_lock_expires_at:"2026-12-09 10:00:00"}), false);
});

test("schedule validation supports drafts and rejects invalid or past times", () => {
  const draft = vm.runInNewContext("validateSchedule(null)", context);
  assert.deepEqual(JSON.parse(JSON.stringify(draft)), { ok:true, status:"draft", scheduledAt:null });
  assert.equal(vm.runInNewContext("validateSchedule('not-a-date').error", context), "invalid_scheduled_at");
  assert.equal(vm.runInNewContext("validateSchedule('2020-01-01T00:00:00.000Z').error", context), "scheduled_at_must_be_at_least_1_minute_in_future");
  const future = vm.runInNewContext("validateSchedule(new Date(Date.now()+120000).toISOString())", context);
  assert.equal(future.ok, true);
  assert.equal(future.status, "scheduled");
});

test("media type must match photo or Reels publication", () => {
  assert.equal(vm.runInNewContext("isSupportedPostMedia('image','image/jpeg')", context), true);
  assert.equal(vm.runInNewContext("isSupportedPostMedia('reel','video/mp4')", context), true);
  assert.equal(vm.runInNewContext("isSupportedPostMedia('reel','video/quicktime')", context), true);
  assert.equal(vm.runInNewContext("isSupportedPostMedia('image','video/mp4')", context), false);
  assert.equal(vm.runInNewContext("isSupportedPostMedia('reel','image/jpeg')", context), false);
});
