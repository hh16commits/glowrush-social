import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

import { DASHBOARD_HTML } from "../dashboard-ui.js";
const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8").replace(/\r\n/g,"\n");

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

test("range fallback sums additive metrics but never sums unique account metrics", () => {
  const helper=functionSource(worker,"function addDailyAdditiveAnalyticsTotals(summary,trend)");
  assert.match(helper,/\["views","total_interactions"\]/);
  assert.doesNotMatch(helper,/result\.reach\s*=|reach:\s*values\.reduce/);
  const context={Number,Array};
  const add=new vm.Script(helper+"\naddDailyAdditiveAnalyticsTotals").runInNewContext(context);
  const result=add({},[
    {reach:10,views:20,accounts_engaged:8,total_interactions:12},
    {reach:15,views:30,accounts_engaged:9,total_interactions:18}
  ]);
  assert.equal(result.reach,undefined);
  assert.equal(result.accounts_engaged,undefined);
  assert.equal(result.views,50);
  assert.equal(result.total_interactions,30);
});
test("expanded analytics response and dashboard expose profile metrics and history status", () => {
  for (const field of ["followersCount", "mediaCount", "profile_views", "website_clicks", "profile_links_taps"]) {
    assert.ok(worker.includes(field), "worker response is missing " + field);
  }
  const html = DASHBOARD_HTML;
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

test("previous analytics comparison uses an equal non-overlapping period", () => {
  const rangeSource=functionSource(worker,"function buildPreviousAnalyticsRange(currentSince,days)");
  const context={Math};
  const rangeFn=new vm.Script(rangeSource+"\nbuildPreviousAnalyticsRange").runInNewContext(context);
  const seven=rangeFn(2_000_000,7);
  assert.deepEqual(JSON.parse(JSON.stringify(seven)),{
    since:2_000_000-7*86400,
    until:2_000_000
  });
  // Meta treats `until` as exclusive: the previous window is exactly seven days
  // and is contiguous with, but does not overlap, the current window.
  assert.equal(seven.until,2_000_000);
  assert.equal(seven.until-seven.since,7*86400);
  const ninety=rangeFn(2_000_000,90);
  assert.equal(ninety.until-ninety.since,90*86400);
});

test("daily additive metrics fill totals but unique-account metrics are never summed", () => {
  const source=functionSource(worker,"function addDailyAdditiveAnalyticsTotals(summary,trend)");
  const context={Number,Array};
  const add=new vm.Script(source+"\naddDailyAdditiveAnalyticsTotals").runInNewContext(context);
  const trend=[
    {date:"2026-12-08",reach:100,views:240,accounts_engaged:31,total_interactions:42},
    {date:"2026-12-09",reach:110,views:260,accounts_engaged:35,total_interactions:48}
  ];
  const values=add({reach:180},trend);
  assert.equal(values.reach,180);
  assert.equal(values.views,500);
  assert.equal(values.accounts_engaged,undefined);
  assert.equal(values.total_interactions,90);
  const missingUniqueMetrics=add({},trend);
  assert.equal(missingUniqueMetrics.reach,undefined);
  assert.equal(missingUniqueMetrics.accounts_engaged,undefined);
  assert.equal(missingUniqueMetrics.views,500);
});
test("analytics comparison reports absolute and percentage changes only when both periods exist", () => {
  const source=functionSource(worker,"function buildAnalyticsComparison(current,previous)");
  const compare=new vm.Script(source+"\nbuildAnalyticsComparison").runInNewContext({Number,Math});
  const result=compare(
    {reach:120,views:250,accounts_engaged:60,total_interactions:40,profile_views:50,website_clicks:0},
    {reach:100,views:200,accounts_engaged:50,total_interactions:0,profile_views:100,website_clicks:0}
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result.reach)),{current:120,previous:100,delta:20,changePercent:20});
  assert.deepEqual(JSON.parse(JSON.stringify(result.views)),{current:250,previous:200,delta:50,changePercent:25});
  assert.equal(result.total_interactions.delta,40);
  assert.equal(result.total_interactions.changePercent,null,"a zero previous value has no defined percentage change");
  assert.equal(result.website_clicks.delta,0);
  assert.equal(result.website_clicks.changePercent,null);
  assert.equal(result.profile_links_taps.current,null);
  assert.equal(result.profile_links_taps.previous,null);
  assert.equal(result.profile_links_taps.delta,null);
});

test("account Insights range totals use period=day and metric_type=total_value", () => {
  const helper=functionSource(worker,"function buildAccountInsightsQuery(metrics,since,until,period,metricType=");
  const build=new vm.Script(helper+"\nbuildAccountInsightsQuery").runInNewContext({URLSearchParams,Number,Array,Error});
  const total=build(["reach","views","accounts_engaged","total_interactions"],100,200,"day","total_value");
  assert.equal(total.get("metric"),"reach,views,accounts_engaged,total_interactions");
  assert.equal(total.get("metric_type"),"total_value");
  assert.equal(total.get("period"),"day");
  assert.equal(total.get("since"),"100");
  assert.equal(total.get("until"),"200");
  const finalUrl=new URL("https://graph.facebook.com/v27.0/17841473206961066/insights?"+total.toString());
  assert.equal(finalUrl.searchParams.get("metric_type"),"total_value");
  assert.equal(finalUrl.searchParams.get("period"),"day");
  assert.equal(finalUrl.searchParams.get("metric"),"reach,views,accounts_engaged,total_interactions");
  const daily=build(["reach"],100,200,"day","time_series");
  assert.equal(daily.get("metric"),"reach");
  assert.equal(daily.get("metric_type"),"time_series");
  assert.equal(daily.get("period"),"day");
  assert.throws(()=>build(["reach","views"],100,200,"day","time_series"),/supports reach only/);
  assert.throws(()=>build(["views"],100,200,"total_over_range","total_value"),/period=day/);
  assert.throws(()=>build(["views"],300,200,"day","total_value"),/valid Instagram insights date range/);
});

test("90-day Instagram Insights are split into contiguous API-safe 30-day windows", () => {
  const source=functionSource(worker,"function splitAnalyticsRange(since,until,maxDays=30)");
  const split=new vm.Script(source+"\nsplitAnalyticsRange").runInNewContext({Number,Math,Error});
  const ranges=split(1_000_000,1_000_000+90*86400,30);
  assert.equal(ranges.length,3);
  assert.deepEqual(JSON.parse(JSON.stringify(ranges)),[
    {since:1_000_000,until:1_000_000+30*86400},
    {since:1_000_000+30*86400,until:1_000_000+60*86400},
    {since:1_000_000+60*86400,until:1_000_000+90*86400}
  ]);
  assert.ok(ranges.every(range=>range.until-range.since<=30*86400));
});

test("chunked additive totals sum only complete metric values", () => {
  const source=functionSource(worker,"function combineInsightRangeTotals(results,metricNames)");
  const combine=new vm.Script(source+"\ncombineInsightRangeTotals").runInNewContext({
    Array,Number,
    mapInsightTotals:data=>data
  });
  const results=[
    {status:"fulfilled",value:{data:{views:10,total_interactions:2,reach:100}}},
    {status:"fulfilled",value:{data:{views:20,total_interactions:3,reach:200}}},
    {status:"fulfilled",value:{data:{views:30,total_interactions:4,reach:300}}}
  ];
  assert.deepEqual(JSON.parse(JSON.stringify(combine(results,["views","total_interactions"]))),{
    views:60,total_interactions:9
  });
  results[1]={status:"rejected",reason:new Error("unavailable")};
  assert.deepEqual(JSON.parse(JSON.stringify(combine(results,["views","total_interactions"]))),{});
});

test("analytics endpoint requests the previous interval independently and returns comparison metadata", () => {
  const start=worker.indexOf("async function getInstagramAnalytics(url, env)");
  const end=worker.indexOf("\n}\n\nfunction gridMediaPreview",start);
  assert.ok(start>=0&&end>start);
  const source=worker.slice(start,end);
  assert.match(source,/buildPreviousAnalyticsRange\(since,days\)/);
  assert.match(source,/const rangeMetrics=days===90\?\["views","total_interactions"\]:metrics/);
  assert.match(source,/const currentRanges=splitAnalyticsRange\(since,until,30\)/);
  assert.match(source,/fetchAccountInsightRanges\(accountId,rangeMetrics,currentRanges,token,"total_value"\)/);
  assert.match(source,/fetchAccountInsightRanges\(accountId,\["reach"\],currentRanges,token,"time_series"\)/);
  assert.match(source,/buildAccountInsightsQuery\(\["profile_views","website_clicks","profile_links_taps"\],previousRange\.since,previousRange\.until,"day","total_value"\)/);
  assert.match(source,/fetchAccountInsightRanges\(accountId,\["profile_views","website_clicks","profile_links_taps","likes","comments","shares","saves"\],currentRanges,token,"total_value"\)/);
  assert.match(source,/comparison:\s*\{/);
  assert.match(source,/previousRange:comparisonAvailable\?previousRange:null/);
  assert.match(source,/buildAnalyticsComparison\(/);
  assert.match(source,/const comparisonAvailable=days<90/);
  assert.match(source,/if\(comparisonAvailable\)\{/);
  assert.match(source,/previousRange:comparisonAvailable\?previousRange:null/);
  assert.match(source,/Meta Insights доступны только за последние 90 дней/);
  assert.doesNotMatch(source,/previousTrend\.map\(point=>point\.reach\).*reduce/s);
});

test("daily analytics chart renders only metrics actually returned by Meta", () => {
  const inline=DASHBOARD_HTML.match(/<script>([\s\S]*?)<\/script>/i)?.[1]||"";
  assert.match(inline,/const series=\["views","reach"\]\.filter\(name=>points\.some\(point=>hasMetric\(point,name\)\)\)/);
  assert.match(inline,/viewsLegend\.style\.display=series\.includes\("views"\)/);
  assert.match(inline,/for\(const name of series\)/);
  assert.ok(DASHBOARD_HTML.includes('id="analyticsViewsLegend"'));
  assert.ok(DASHBOARD_HTML.includes('id="analyticsReachLegend"'));
});

test("Analytics dashboard renders current versus previous period comparison responsively", () => {
  const html=DASHBOARD_HTML;
  for(const id of [
    "analyticsComparisonPanel","analyticsComparisonRange","analyticsComparisonStatus",
    "analyticsCompareReach","analyticsCompareViews","analyticsCompareEngaged",
    "analyticsCompareInteractions","analyticsCompareProfileViews",
    "analyticsCompareWebsiteClicks","analyticsCompareProfileLinks"
  ])assert.ok(html.includes('id="'+id+'"'),"missing analytics comparison UI: "+id);
  const inline=html.match(/<script>([\s\S]*?)<\/script>/i)?.[1]||"";
  assert.match(inline,/function renderAnalyticsComparison\(comparison,currentRange\)/);
  assert.match(inline,/changePercent/);
  assert.match(inline,/Meta не предоставила оба итога Reach/);
  assert.ok(html.includes(".analytics-comparison-grid"));
  assert.ok(html.includes("@media(max-width:560px)"));
  assert.ok(html.includes("@media(max-width:360px)"));
});
