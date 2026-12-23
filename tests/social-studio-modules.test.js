import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

import { DASHBOARD_HTML } from "../dashboard-ui.js";
import { normalizeCaptionTranslationRequest, buildCaptionTranslationMessages, normalizeCaptionTranslationOutput, normalizeCaptionVariantRequest } from "../caption-assistant.js";
const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

function quotedLiteral(source, start) {
  if (source[start] !== '"') throw new Error("Expected quoted DASHBOARD_HTML");
  let escaped = false;
  for (let index = start + 1; index < source.length; index++) {
    const char = source[index];
    if (escaped) escaped = false;
    else if (char === "\\") escaped = true;
    else if (char === '"') return source.slice(start, index + 1);
  }
  throw new Error("Unterminated DASHBOARD_HTML");
}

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

function dashboard() {
  const html = DASHBOARD_HTML;
  const match = html.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match, "dashboard script should exist");
  return { html, script: match[1] };
}
test("Media Library and Instagram Grid navigation, views and API handlers are wired", () => {
  const { html, script } = dashboard();
  for (const id of [
    "navMedia", "mediaView", "mediaSearch", "mediaTypeFilter",
    "mediaFolderFilter", "mediaFavoritesOnly", "mediaGrid", "mediaCreateFolder",
    "navGrid", "gridView", "gridCurrentMode", "gridPlannedMode",
    "gridIncludeDrafts", "instagramGrid", "gridRefresh"
  ]) {
    assert.ok(html.includes('id="' + id + '"'), "dashboard element missing: " + id);
  }
  for (const expected of [
    '$("navMedia").onclick=()=>view("media")',
    '$("navGrid").onclick=()=>view("grid")',
    'api("/admin/media?"',
    'api("/admin/grid"',
    'function renderMedia()',
    'function renderInstagramGrid()'
  ]) {
    assert.ok(script.includes(expected), "dashboard handler missing: " + expected);
  }
});

test("Growth Hub exposes a separate live Instagram Grid readiness diagnostic", () => {
  const { html, script } = dashboard();
  assert.ok(html.includes('id="growthGridReadiness"'));
  assert.ok(html.includes('id="growthCheckGridAccess"'));
  for (const expected of [
    "function growthVerifyInstagramGridAccess()",
    "api('/admin/health'",
    "instagram.gridReady===true",
    "instagram.gridRead",
    "instagram.channel",
    "instagram.tokenDiagnostics",
    "permissions.capabilities",
    "tokenDiagnostics.facebookPage",
    '$(\"growthCheckGridAccess\").onclick=growthVerifyInstagramGridAccess'
  ]) {
    assert.ok(script.includes(expected), "Instagram Grid diagnostic handler missing: " + expected);
  }
});

test("Grid Preview chooses a safe image URL for image, video and carousel media", () => {
  const fn = functionSource(worker, "function gridMediaPreview(item)");
  const context = {};
  new vm.Script(fn).runInNewContext(context);
  const run = value => vm.runInNewContext("gridMediaPreview(" + JSON.stringify(value) + ")", context);

  const image = run({
    id: "image-1", media_type: "IMAGE",
    media_url: "https://cdninstagram.example/image.jpg",
    caption: "Product photo"
  });
  assert.equal(image.id, "image-1");
  assert.equal(image.thumbnailUrl, "https://cdninstagram.example/image.jpg");
  assert.equal(image.childCount, 0);

  const video = run({
    id: "video-1", media_type: "VIDEO",
    media_url: "https://cdninstagram.example/video.mp4",
    thumbnail_url: "https://cdninstagram.example/video-thumb.jpg"
  });
  assert.equal(video.thumbnailUrl, "https://cdninstagram.example/video-thumb.jpg");

  const carousel = run({
    id: "album-1", media_type: "CAROUSEL_ALBUM",
    children: { data: [
      { media_type: "IMAGE", media_url: "https://cdninstagram.example/slide-1.jpg" },
      { media_type: "VIDEO", thumbnail_url: "https://cdninstagram.example/slide-2.jpg" }
    ]}
  });
  assert.equal(carousel.thumbnailUrl, "https://cdninstagram.example/slide-1.jpg");
  assert.equal(carousel.childCount, 2);
});

test("admin session UI does not claim Instagram Graph API is connected", () => {
  assert.match(DASHBOARD_HTML, /Администратор подключён · Worker API/);
  assert.match(DASHBOARD_HTML, /Meta API проверяется отдельно/);
  assert.match(DASHBOARD_HTML, /Instagram Graph API: чтение ленты не удалось/);
  assert.doesNotMatch(DASHBOARD_HTML, /Подключено · @glowrush\\.uz/);
});

test("Instagram Grid loads only local posts targeted to the connected Instagram channel", async () => {
  const fn=functionSource(worker,"async function getInstagramGrid(env)");
  const calls=[];
  const feedRequests=[];
  const channelId="7c642dc0-0914-408d-bd91-c215b962d689";
  const context={
    resolveInstagramAccountId:env=>env.INSTAGRAM_ACCOUNT_ID,
    json:(body,status=200)=>({body,status}),
    graphGet:async()=>({data:[]}),
    fetchInstagramMediaFeed:async(accountId,token,limit)=>{
      feedRequests.push({accountId,token,limit});
      return {response:{data:[]},mode:"full",nestedMediaError:null};
    },
    gridMediaPreview:item=>item,
    Date
  };
  new vm.Script(fn).runInNewContext(context);
  const env={
    INSTAGRAM_ACCOUNT_ID:"17841473206961066",
    META_SYSTEM_USER_ACCESS_TOKEN:"test-meta-token",
    DB:{
      prepare(sql){
        const call={sql,values:[]};calls.push(call);
        return {
          bind(...values){call.values=values;return this;},
          first:async()=>({id:channelId,external_account_id:"17841473206961066",username:"glowrush.uz"}),
          all:async()=>({results:[]})
        };
      }
    }
  };
  const result=await context.getInstagramGrid(env);
  assert.equal(result.status,200);
  assert.deepEqual(feedRequests,[{
    accountId:"17841473206961066",
    token:"test-meta-token",
    limit:60
  }],"Grid and health diagnostics must share the same Instagram media feed helper");
  const channelQuery=calls.find(call=>call.sql.includes("FROM social_channels"));
  assert.ok(channelQuery,"connected channel query should execute");
  assert.ok(channelQuery.sql.includes("external_account_id=?"));
  assert.deepEqual(channelQuery.values,["17841473206961066"]);
  const localQuery=calls.find(call=>call.sql.includes("FROM social_posts p"));
  assert.ok(localQuery,"local queue query should execute");
  assert.match(localQuery.sql,/JOIN social_post_targets t ON t\.post_id=p\.id AND t\.channel_id=\?/);
  assert.deepEqual(localQuery.values,[channelId]);
  assert.match(localQuery.sql,/t\.status IN \('pending','failed'\)/);
  assert.doesNotMatch(localQuery.sql,/LEFT JOIN social_post_targets/);
  assert.doesNotMatch(localQuery.sql,/COALESCE\(t\.status,'pending'\)/);
});

test("Grid Preview does not accept non-HTTPS media URLs", () => {
  const fn = functionSource(worker, "function gridMediaPreview(item)");
  const context = {};
  new vm.Script(fn).runInNewContext(context);
  const result = vm.runInNewContext(
    "gridMediaPreview({id:'bad',media_type:'IMAGE',media_url:'javascript:alert(1)'})",
    context
  );
  assert.equal(result.thumbnailUrl, null);
});

test("Media Library exposes date filters, sorting, accessible grid/list views and responsive layout", () => {
  const { html, script } = dashboard();
  for (const id of ["mediaUploadedFrom","mediaUploadedTo","mediaSort","mediaGridMode","mediaListMode"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing media control: " + id);
  }
  assert.ok(html.includes('aria-label="Медиа загружено начиная с даты"'));
  assert.ok(html.includes('aria-label="Медиа загружено по дату"'));
  assert.ok(html.includes('role="group" aria-label="Вид медиатеки"'));
  assert.ok(html.includes(".media-grid.list-view"));
  assert.ok(html.includes("@media(max-width:720px)"));
  assert.ok(script.includes('params.set("from",fromDate)'));
  assert.ok(script.includes('params.set("to",toDate)'));
  assert.ok(script.includes('params.set("sort",$("mediaSort").value||"newest")'));
  assert.ok(script.includes('mediaViewMode==="list"'));
});

test("Publishing notifications provide a deep link to the matching post", () => {
  const { script } = dashboard();
  assert.ok(script.includes("function openNotificationEntity(item)"));
  assert.ok(script.includes('item.entity_type==="post"&&item.entity_id'));
  assert.ok(script.includes('row.dataset.postId=post.id'));
});

test("Calendar exposes responsive status/type filters and conflict feedback styles", () => {
  const { html, script } = dashboard();
  assert.ok(html.includes('id="calendarStatusFilter"'));
  assert.ok(html.includes('id="calendarTypeFilter"'));
  assert.ok(html.includes('aria-label="Фильтр календаря по статусу"'));
  assert.ok(html.includes('aria-label="Фильтр календаря по типу контента"'));
  assert.ok(html.includes(".calendar-filter-toolbar"));
  assert.ok(html.includes(".calendar-time-slot.conflict"));
  assert.ok(script.includes('calendarStatusFilter").onchange=renderCalendar'));
  assert.ok(script.includes('calendarTypeFilter").onchange=renderCalendar'));
});

test("Mobile calendar exposes a one-tap date/time action for editable scheduled media", () => {
  const { html, script } = dashboard();
  assert.ok(html.includes(".calendar-quick-move"));
  assert.ok(html.includes("@media(max-width:760px)"));
  assert.ok(script.includes("async function quickMoveCalendarPost(post)"));
  assert.ok(script.includes('type:"date"'));
  assert.ok(script.includes('type:"time"'));
  assert.ok(script.includes("calendarMovePost(post.id,values.date,Number(match[1]),Number(match[2]))"));
  assert.ok(script.includes('eventObject.stopPropagation?.()'));
});

test("Instagram Grid has a dedicated scheduled-only mode", () => {
  const { html, script } = dashboard();
  assert.ok(html.includes('id="gridScheduledMode"'));
  assert.ok(html.includes("Только запланированное"));
  assert.ok(script.includes('gridScheduledMode").onclick=()=>{gridMode="scheduled"'));
  assert.ok(script.includes('gridMode==="scheduled"'));
  assert.ok(script.includes("items=scheduled"));
});

test("Instagram Grid scheduled-only mode excludes drafts/current posts and supports mobile reordering", () => {
  const script = dashboard().script;
  const render = functionSource(script, "function renderInstagramGrid()");
  const type = functionSource(script, "function gridTypeLabel(item)");
  const mediaHelpers = [
    functionSource(script, "function gridIsTrialReel(item)"),
    functionSource(script, "function gridIsReel(item)"),
    functionSource(script, "function gridApplyMediaFilter(items)")
  ].join("\n");
  const helpers = [
    functionSource(script, "function scheduledGridItems()"),
    functionSource(script, "function updateScheduledGridOrder(ids)"),
    functionSource(script, "function moveScheduledGridPost(sourceId,targetId)"),
    functionSource(script, "function moveScheduledGridPostBy(id,delta)")
  ].join("\n");
  class Element {
    constructor(tag = "div") {
      this.tag = tag;
      this.children = [];
      this.style = {};
      this.attributes = {};
      this.className = "";
      this.textContent = "";
      this.classList = { toggle: () => {}, add: () => {}, remove: () => {} };
      this.hidden = false;
      this.disabled = false;
    }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = [...nodes]; }
    setAttribute(name, value) { this.attributes[name] = String(value); }
  }
  const ids = [
    "instagramGrid","gridCurrentMode","gridPlannedMode","gridScheduledMode",
    "gridDraftToggleWrap","gridPreviewTitle","gridPreviewDescription","gridPreviewCount",
    "gridOrderHint","gridOrderActions","gridSaveOrder","gridCancelOrder",
    "gridMediaFilterAll","gridMediaFilterReels","gridMediaFilterTrials","gridMediaFilterPosts",
    "gridMediaCountAll","gridMediaCountReels","gridMediaCountTrials","gridMediaCountPosts"
  ];
  const elements = new Map(ids.map(id => [id, new Element()]));
  const context = {
    $: id => elements.get(id),
    document: { createElement: tag => new Element(tag) },
    gridMode: "scheduled",
    gridMediaFilter: "all",
    gridTrialReels: [],
    gridIncludeDrafts: true,
    gridDisplaySettings:{layout:"grid",density:"standard",showCaptions:true,showVideoMetrics:false,showTypeBadges:true},
    gridVideoMetricsObserver:null,
    gridIsVideo:()=>false,
    renderGridVideoMetrics:()=>{},
    observeGridVideoMetrics:()=>{},
    gridOrderIds:["scheduled-late","scheduled-soon"],
    gridOrderOriginalIds:["scheduled-late","scheduled-soon"],
    gridOrderDirty:false,
    gridOrderSaving:false,
    connected:true,
    trialMode:false,
    gridCurrent: [{ id:"current", caption:"current-post", editable:true, status:"published" }],
    gridScheduled: [
      { id:"scheduled-late", caption:"scheduled-late", editable:true, status:"scheduled", postType:"image", scheduledAt:"2026-12-20T10:00:00.000Z" },
      { id:"scheduled-soon", caption:"scheduled-soon", editable:true, status:"scheduled", postType:"image", scheduledAt:"2026-12-18T10:00:00.000Z" }
    ],
    gridDrafts: [{ id:"draft", caption:"draft-post", editable:true, status:"draft", createdAt:"2026-12-19T10:00:00.000Z" }],
    gridTypeLabel: item => vm.runInNewContext("gridTypeLabel(" + JSON.stringify(item) + ")", { String }),
    openGridLocalPost: () => {}
  };
  new vm.Script(helpers + "\n" + mediaHelpers + "\n" + type + "\n" + render + "\nrenderInstagramGrid();").runInNewContext(context);
  const grid = elements.get("instagramGrid");
  assert.equal(grid.children.length, 2);
  assert.deepEqual(grid.children.map(card => card.children[0].attributes["aria-label"]), [
    "scheduled-late · image", "scheduled-soon · image"
  ]);
  assert.equal(elements.get("gridPreviewTitle").textContent, "Только запланированное");
  assert.equal(elements.get("gridPreviewCount").textContent, "2 · Все материалы");
  assert.equal(elements.get("gridDraftToggleWrap").style.display, "none");
  assert.equal(elements.get("gridOrderHint").hidden, false);

  const firstTile=grid.children[0].children[0];
  const orderControls=firstTile.children.find(child=>child.className==="instagram-grid-order-controls");
  assert.ok(orderControls);
  const down=orderControls.children.find(child=>child.textContent==="↓");
  down.onclick({preventDefault(){},stopPropagation(){}});
  assert.equal(context.gridOrderDirty,true);
  assert.deepEqual(context.gridOrderIds,["scheduled-soon","scheduled-late"]);
  assert.deepEqual(grid.children.map(card=>card.children[0].attributes["aria-label"]),[
    "scheduled-soon · image","scheduled-late · image"
  ]);
  assert.equal(elements.get("gridOrderActions").hidden,false);

  context.gridMode = "planned";
  new vm.Script(helpers + "\n" + mediaHelpers + "\n" + type + "\n" + render + "\nrenderInstagramGrid();").runInNewContext(context);
  assert.equal(elements.get("instagramGrid").children.length, 4);
  assert.equal(elements.get("gridPreviewTitle").textContent, "Будущий профиль");
  assert.equal(elements.get("gridOrderActions").hidden,true);
});

test("Grid reorder input accepts a complete unique list of scheduled post IDs", () => {
  const normalizeFn = functionSource(worker, "function normalizeGridReorderInput(input)");
  const context = { Array, Set, String };
  new vm.Script(normalizeFn).runInNewContext(context);
  const normalize = input => vm.runInNewContext(
    "normalizeGridReorderInput(" + JSON.stringify(input) + ")",
    context
  );
  const ids = [
    "11111111-1111-4111-8111-111111111111",
    "22222222-2222-4222-8222-222222222222"
  ];
  assert.equal(normalize({postIds:[]}).error, "grid_reorder_count_invalid");
  assert.equal(normalize({postIds:[ids[0]]}).error, "grid_reorder_count_invalid");
  assert.equal(normalize({postIds:[ids[0],ids[0]]}).error, "duplicate_post_id");
  assert.equal(normalize({postIds:[ids[0],"not-a-uuid"]}).error, "invalid_post_id");
  assert.deepEqual(JSON.parse(JSON.stringify(normalize({postIds:ids}))), {ok:true,postIds:ids});
});

test("Grid reorder preserves the existing schedule slots and assigns them in requested order", () => {
  const normalizeFn = functionSource(worker, "function normalizeGridReorderInput(input)");
  const planFn = functionSource(worker, "function buildGridReorderPlan(rows,postIds,now=Date.now())");
  const context = { Array, Date, Map, Number, Set, String };
  new vm.Script(normalizeFn + "\n" + planFn).runInNewContext(context);
  const id1="11111111-1111-4111-8111-111111111111";
  const id2="22222222-2222-4222-8222-222222222222";
  const id3="33333333-3333-4333-8333-333333333333";
  const rows=[
    {id:id1,status:"scheduled",target_status:"pending",approval_status:"approved",scheduled_at:"2099-01-01T10:00:00.000Z"},
    {id:id2,status:"scheduled",target_status:"pending",approval_status:"approved",scheduled_at:"2099-01-02T10:00:00.000Z"},
    {id:id3,status:"scheduled",target_status:"failed",approval_status:"approved",scheduled_at:"2099-01-03T10:00:00.000Z"}
  ];
  const plan=vm.runInNewContext("buildGridReorderPlan("+JSON.stringify(rows)+","+JSON.stringify([id1,id2,id3])+",Date.parse('2098-12-01T00:00:00.000Z'))",context);
  assert.equal(plan.ok,true);
  assert.equal(plan.changed,true);
  assert.deepEqual(JSON.parse(JSON.stringify(plan.assignments)),[
    {id:id1,scheduledAt:"2099-01-03T10:00:00.000Z"},
    {id:id2,scheduledAt:"2099-01-02T10:00:00.000Z"},
    {id:id3,scheduledAt:"2099-01-01T10:00:00.000Z"}
  ]);
  const unchanged=vm.runInNewContext("buildGridReorderPlan("+JSON.stringify(rows)+","+JSON.stringify([id3,id2,id1])+",Date.parse('2098-12-01T00:00:00.000Z'))",context);
  assert.equal(unchanged.changed,false);
});

test("Grid reorder rejects changed, due, locked and duplicate-time schedules", () => {
  const planFn = functionSource(worker, "function buildGridReorderPlan(rows,postIds,now=Date.now())");
  const context = { Array, Date, Map, Number, Set, String };
  new vm.Script(planFn).runInNewContext(context);
  const ids=["11111111-1111-4111-8111-111111111111","22222222-2222-4222-8222-222222222222"];
  const rows=[
    {id:ids[0],status:"scheduled",target_status:"pending",scheduled_at:"2099-01-01T10:00:00.000Z"},
    {id:ids[1],status:"scheduled",target_status:"pending",scheduled_at:"2099-01-02T10:00:00.000Z"}
  ];
  const run=(data,order=ids,now="2098-12-01T00:00:00.000Z")=>vm.runInNewContext(
    "buildGridReorderPlan("+JSON.stringify(data)+","+JSON.stringify(order)+",Date.parse("+JSON.stringify(now)+"))",
    context
  );
  assert.equal(run(rows,[ids[0]]).error,"grid_reorder_set_changed");
  assert.equal(run(rows,[ids[0],ids[0]]).error,"grid_reorder_set_changed");
  assert.equal(run(rows,[ids[0],ids[1]],"2099-01-01T09:59:30.000Z").error,"grid_reorder_due_post");
  assert.equal(run([{...rows[0],target_status:"publishing"},rows[1]]).error,"grid_reorder_post_locked");
  assert.equal(run([{...rows[0],scheduled_at:rows[1].scheduled_at},rows[1]]).error,"grid_schedule_slots_not_unique");
});

test("Grid reorder is one guarded D1 update and is not granted to editors", () => {
  assert.match(worker,/async function reorderInstagramGrid\(request,env\)/);
  assert.match(worker,/POST" && url\.pathname === "\/admin\/grid\/reorder"/);
  const start=worker.indexOf("async function reorderInstagramGrid(request,env)");
  const end=worker.indexOf("async function graphPost",start);
  const route=worker.slice(start,end);
  assert.match(route,/json_each\(\?\)/);
  assert.match(route,/SELECT COUNT\(\*\) FROM eligible/);
  assert.match(route,/publish_lock_token IS NULL/);
  assert.match(route,/datetime\(p\.scheduled_at\)>datetime\('now','\+1 minute'\)/);
  assert.equal((route.match(/\.prepare\(/g)||[]).length,3);
  assert.equal((route.match(/UPDATE social_posts SET/g)||[]).length,1);
  assert.match(route,/grid_reorder_conflict/);
});

test("Grid reorder is restricted to the exact configured Instagram account in both read and atomic update queries", async () => {
  const normalizer=functionSource(worker,"function normalizeGridReorderInput(input)");
  const planner=functionSource(worker,"function buildGridReorderPlan(rows,postIds,now=Date.now())");
  const route=functionSource(worker,"async function reorderInstagramGrid(request,env)");
  const id1="11111111-1111-4111-8111-111111111111";
  const id2="22222222-2222-4222-8222-222222222222";
  const accountId="17841473206961066";
  const channelId="7c642dc0-0914-408d-bd91-c215b962d689";
  const calls=[];
  const rows=[
    {id:id1,status:"scheduled",approval_status:"approved",scheduled_at:"2099-01-01T10:00:00.000Z",target_status:"pending"},
    {id:id2,status:"scheduled",approval_status:"approved",scheduled_at:"2099-01-02T10:00:00.000Z",target_status:"pending"}
  ];
  const context={
    resolveInstagramAccountId:env=>env.INSTAGRAM_ACCOUNT_ID,
    json:(body,status=200)=>({body,status}),
    adminContext:()=>({id:"owner",name:"Owner",role:"owner",actor:"owner"}),
    recordActivity:async()=>{},
    Date,Array,Map,Number,Set,String
  };
  new vm.Script(normalizer+"\n"+planner+"\n"+route).runInNewContext(context);
  const env={
    INSTAGRAM_ACCOUNT_ID:accountId,
    DB:{
      prepare(sql){
        const call={sql,values:[]};calls.push(call);
        return {
          bind(...values){call.values=values;return this;},
          first:async()=>({id:channelId}),
          all:async()=>({results:rows}),
          run:async()=>({meta:{changes:2}})
        };
      }
    }
  };
  const response=await context.reorderInstagramGrid({json:async()=>({postIds:[id1,id2]})},env);
  assert.equal(response.status,200);
  assert.equal(response.body.ok,true);
  assert.equal(calls.length,3);

  assert.ok(calls[0].sql.includes("external_account_id=?"));
  assert.deepEqual(calls[0].values,[accountId]);

  assert.ok(calls[1].sql.includes("c.id=?"));
  assert.deepEqual(calls[1].values,[channelId]);

  assert.ok(calls[2].sql.includes("c.id=?"));
  assert.deepEqual(calls[2].values,[JSON.stringify([
    {id:id1,scheduledAt:"2099-01-02T10:00:00.000Z"},
    {id:id2,scheduledAt:"2099-01-01T10:00:00.000Z"}
  ]),channelId]);
});

test("Instagram Grid exposes an explicit atomic save/cancel flow for future order changes", () => {
  const { html, script } = dashboard();
  assert.ok(html.includes('id="gridOrderActions"'));
  assert.ok(html.includes('id="gridSaveOrder"'));
  assert.ok(html.includes('id="gridCancelOrder"'));
  assert.ok(html.includes('id="gridOrderHint"'));
  assert.ok(script.includes('api("/admin/grid/reorder"'));
  assert.ok(script.includes('function cancelScheduledGridOrder()'));
  assert.ok(script.includes('async function saveScheduledGridOrder()'));
  assert.ok(script.includes('JSON.stringify({postIds})'));
});

test("AI Caption exposes six GlowRush styles and short/long length selectors", () => {
  const { html, script } = dashboard();
  assert.ok(html.includes('id="aiStyle"'));
  assert.ok(html.includes('id="aiLength"'));
  for (const style of ["premium","minimal","friendly","promotional","professional","beauty_expert"]) {
    assert.ok(html.includes('value="' + style + '"'), "missing AI style " + style);
  }
  assert.ok(html.includes('value="short"'));
  assert.ok(html.includes('value="long"'));
  assert.ok(script.includes('style:$("aiStyle").value'));
  assert.ok(script.includes('length:$("aiLength").value'));
  assert.ok(script.includes('api("/admin/ai/caption"'));
  assert.ok(!html.includes('id="aiTone"'), "legacy tone control should be replaced by the six-style selector");
});

test("AI Caption result keeps CTA, language, style and length structured and editable", () => {
  const { script } = dashboard();
  assert.ok(script.includes('function renderAiCaption(data)'));
  assert.ok(script.includes('ctaInput.id="aiCtaEditable"'));
  assert.ok(script.includes('data.style||data.tone'));
  assert.ok(script.includes('data.length==="long"'));
  assert.ok(script.includes('function aiCaptionCombinedText()'));
  assert.ok(script.includes('api("/admin/ai/caption"'));
  assert.ok(script.includes('cta:parsed.value.cta') || worker.includes('cta:parsed.value.cta'));
  assert.ok(worker.includes('style:normalized.value.style'));
  assert.ok(worker.includes('length:normalized.value.length'));
});

test("Worker exposes authenticated translation and saved AI caption history endpoints", () => {
  assert.match(worker,/url\.pathname===\"\/admin\/ai\/translate\"/);
  assert.match(worker,/url\.pathname===\"\/admin\/ai\/captions\"/);
  assert.match(worker,/async function translateCaption\(request,env\)/);
  assert.match(worker,/async function listAiCaptionVariants\(url,request,env\)/);
  assert.match(worker,/async function saveAiCaptionVariant\(request,env\)/);
  assert.match(worker,/async function updateAiCaptionVariant\(request,id,env\)/);
  assert.match(worker,/async function deleteAiCaptionVariant\(id,request,env\)/);
  assert.match(worker,/social_ai_caption_variants/);
  assert.match(worker,/normalizeCaptionVariantRequest/);
});

test("AI translation Worker calls the existing Workers AI binding and returns separate translated fields", async () => {
  const source=[
    functionSource(worker,"async function readAiJson(request,maxBytes=8192)"),
    functionSource(worker,"async function translateCaption(request,env)")
  ].join("\n");
  const context={
    normalizeCaptionTranslationRequest,
    buildCaptionTranslationMessages,
    normalizeCaptionTranslationOutput,
    TextEncoder,
    consumeAiRequestLimit:async()=>({ok:true}),
    aiRateLimitResponse:()=>null,
    adminContext:()=>({id:"editor-1",name:"Content Editor",role:"editor",actor:"Content Editor"}),
    recordActivity:async (_env,event)=>{context.events.push(event)},
    events:[],
    json:(body,status=200)=>({body,status}),
    Date,
    env:{AI:{run:async (_model,options)=>{
      context.modelOptions=options;
      return {response:JSON.stringify({
        caption:"GlowRush kundalik parvarish uchun.",
        cta:"Mahsulotni ko‘ring",
        storyOverlay:"GlowRush bilan tanishing"
      })};
    }}}
  };
  const vmContext={
    ...context,
    request:{
      headers:{get:()=>""},
      text:async()=>JSON.stringify({
        caption:"GlowRush for everyday care.",
        cta:"Discover the product",
        storyOverlay:"Meet GlowRush",
        hashtags:["#GlowRush","#KBeauty"],
        sourceLanguage:"en",
        targetLanguage:"uz",
        productName:"GlowRush Serum"
      })
    }
  };
  const result=await new vm.Script(source+"\ntranslateCaption(request,env)").runInNewContext(vmContext);
  assert.equal(result.status,200);
  assert.equal(result.body.language,"uz");
  assert.equal(result.body.sourceLanguage,"en");
  assert.equal(result.body.caption,"GlowRush kundalik parvarish uchun.");
  assert.equal(result.body.cta,"Mahsulotni ko‘ring");
  assert.deepEqual(JSON.parse(JSON.stringify(result.body.hashtags)),["#GlowRush","#KBeauty"]);
  assert.equal(context.modelOptions.temperature,0.15);
  assert.equal(context.events[0].action,"ai.caption.translated");
});

test("AI caption history storage validates and writes normalized variants with admin identity", async () => {
  const source=functionSource(worker,"async function saveAiCaptionVariant(request,env)");
  const statements=[];
  const context={
    normalizeCaptionVariantRequest,
    uuid:()=>"11111111-1111-4111-8111-111111111111",
    adminContext:()=>({id:"editor-7",name:"GlowRush Editor",role:"editor",actor:"GlowRush Editor"}),
    recordActivity:async (_env,event)=>{context.events.push(event)},
    events:[],
    json:(body,status=200)=>({body,status}),
    env:{DB:{prepare(sql){return {bind(...params){return {run:async()=>{statements.push({sql,params});return {meta:{changes:1}}}}}}}}}
  };
  const req={json:async()=>({
    productName:"GlowRush Serum",language:"ru",format:"feed",style:"premium",length:"short",
    caption:"A careful product caption.",cta:"Write to us in Direct",hashtags:["#GlowRush","#KBeauty"],
    storyOverlay:"",variantType:"generated",isFavorite:true
  })};
  const result=await new vm.Script(source+"\nresult=saveAiCaptionVariant(request,env);").runInNewContext({ ...context,request:req });
  const resolved=await result;
  assert.equal(resolved.status,201);
  assert.equal(resolved.body.item.id,"11111111-1111-4111-8111-111111111111");
  assert.equal(statements.length,1);
  assert.match(statements[0].sql,/INSERT INTO social_ai_caption_variants/);
  assert.equal(statements[0].params[1],"editor-7");
  assert.equal(statements[0].params[2],"GlowRush Editor");
  assert.equal(statements[0].params[13],null);
  assert.equal(statements[0].params[14],1);
  assert.equal(context.events[0].action,"ai.caption.saved");
});

test("AI caption history list returns parsed tags and bounded pagination", async () => {
  const source=functionSource(worker,"async function listAiCaptionVariants(url,request,env)");
  let captured=null;
  const parseRowSource=functionSource(worker,"function parseCaptionVariantRow(row)");
  const parseRowContext={JSON,Number};
  const parseCaptionVariantRow=new vm.Script(parseRowSource+"\nparseCaptionVariantRow").runInNewContext(parseRowContext);
  const context={
    parseCaptionVariantRow,
    adminContext:()=>({id:"editor-7",name:"Editor",role:"editor",actor:"Editor"}),
    json:(body,status=200)=>({body,status}),
    env:{DB:{prepare(sql){return {bind(...params){captured={sql,params};return {all:async()=>({results:[{
      id:"saved-1",product_name:"GlowRush Serum",language:"ru",format:"feed",style:"friendly",length:"short",
      created_by:"editor-7",caption:"Saved copy",cta:"Learn more",hashtags_json:'["#GlowRush","#KBeauty"]',
      story_overlay:"",variant_type:"generated",source_language:null,is_favorite:1,actor_name:"Editor",
      created_at:"2026-12-10 08:00:00",updated_at:"2026-12-10 08:00:00"
    }]})}}}}}}
  };
  const url={searchParams:new URLSearchParams("limit=200&offset=-5&favorites=1")};
  const result=await new vm.Script(source+"\nresult=listAiCaptionVariants(url,request,env);").runInNewContext({...context,url,request:{}});
  const resolved=await result;
  assert.equal(resolved.status,200);
  assert.equal(resolved.body.items.length,1);
  assert.deepEqual(JSON.parse(JSON.stringify(resolved.body.items[0].hashtags)),["#GlowRush","#KBeauty"]);
  assert.equal(resolved.body.items[0].canManage,true);
  assert.equal(captured.params[0],1);
  assert.equal(captured.params[1],0);
  assert.equal(captured.params[2],"editor-7");
  assert.equal(captured.params[3],51);
  assert.equal(captured.params[4],0);
  assert.match(captured.sql,/AND \(\?=1 OR created_by=\?\)/);
  assert.equal(resolved.body.hasMore,false);
});

test("favorite and delete actions are scoped to the current editor unless admin", async () => {
  const updateSource=functionSource(worker,"async function updateAiCaptionVariant(request,id,env)");
  const deleteSource=functionSource(worker,"async function deleteAiCaptionVariant(id,request,env)");
  const operations=[];
  const context={
    adminContext:()=>({id:"editor-1",name:"Editor",role:"editor",actor:"Editor"}),
    recordActivity:async (_env,event)=>{operations.push({activity:event.action})},
    json:(body,status=200)=>({body,status}),
    env:{DB:{prepare(sql){return {bind(...params){return {run:async()=>{operations.push({sql,params});return {meta:{changes:1}}}}}}}}}
  };
  const update=await new vm.Script(updateSource+"\nupdateAiCaptionVariant(request,id,env)").runInNewContext({
    ...context,request:{json:async()=>({isFavorite:true})},id:"11111111-1111-4111-8111-111111111111"
  });
  const updated=await update;
  assert.equal(updated.body.isFavorite,true);
  assert.equal(operations[0].params[2],0);
  assert.equal(operations[0].params[3],"editor-1");
  operations.length=0;
  const deleted=await new vm.Script(deleteSource+"\ndeleteAiCaptionVariant(id,request,env)").runInNewContext({
    ...context,id:"11111111-1111-4111-8111-111111111111",request:{}
  });
  assert.equal(deleted.body.deleted,true);
  assert.equal(operations[0].params[1],0);
  assert.equal(operations[0].params[2],"editor-1");
});

test("AI history and request-limit migrations are staged and mirrored with Production", () => {
  for (const name of ["0007_ai_caption_variants.sql","0008_ai_request_limits.sql"]) {
    const staging=readFileSync(new URL("../db/staging-migrations/"+name,import.meta.url),"utf8");
    const production=readFileSync(new URL("../db/migrations/"+name,import.meta.url),"utf8");
    assert.equal(staging,production,name+" must be mirrored in both migration directories");
    assert.doesNotMatch(staging,/\bDROP\s+(TABLE|COLUMN|INDEX)\b/i);
  }
  const history=readFileSync(new URL("../db/staging-migrations/0007_ai_caption_variants.sql",import.meta.url),"utf8");
  const limits=readFileSync(new URL("../db/staging-migrations/0008_ai_request_limits.sql",import.meta.url),"utf8");
  assert.match(history,/CREATE TABLE social_ai_caption_variants/);
  assert.match(history,/is_favorite INTEGER NOT NULL DEFAULT 0/);
  assert.match(limits,/CREATE TABLE social_ai_request_limits/);
  assert.match(limits,/PRIMARY KEY\(actor_id, operation\)/);
});

test("AI request limits enforce per-admin minute and daily caps atomically", async () => {
  const helper = [
    functionSource(worker, "function tashkentDateKey(timestamp=Date.now())"),
    functionSource(worker, "function secondsUntilTashkentMidnight(timestamp=Date.now())"),
    functionSource(worker, "async function consumeAiRequestLimit(request,env,operation)")
  ].join("\n");
  const store = new Map();
  const db = {
    prepare(sql) {
      return {
        bind(...params) {
          if (sql.includes("WITH limits(actor_id")) {
            return {all:async()=>{
              const specs=[
                {id:params[0],operation:params[1],minuteBucket:params[2],dayBucket:params[3],perMinute:params[4],perDay:params[5]},
                {id:params[6],operation:params[7],minuteBucket:params[8],dayBucket:params[9],perMinute:params[10],perDay:params[11]}
              ];
              const currents=specs.map(spec=>store.get(spec.id+"|"+spec.operation));
              const blocked=specs.some((spec,index)=>{
                const row=currents[index];
                return (row&&row.minuteBucket===spec.minuteBucket?row.minuteCount:0)>=spec.perMinute ||
                  (row&&row.dayBucket===spec.dayBucket?row.dayCount:0)>=spec.perDay;
              });
              if(blocked)return {results:[]};
              const rows=specs.map((spec,index)=>{
                const row=currents[index];
                const next={
                  minuteBucket:spec.minuteBucket,
                  minuteCount:(row&&row.minuteBucket===spec.minuteBucket?row.minuteCount:0)+1,
                  dayBucket:spec.dayBucket,
                  dayCount:(row&&row.dayBucket===spec.dayBucket?row.dayCount:0)+1
                };
                store.set(spec.id+"|"+spec.operation,next);
                return {actor_id:spec.id,minute_count:next.minuteCount,day_count:next.dayCount};
              });
              return {results:rows};
            }};
          }
          if(sql.includes("SELECT actor_id,minute_bucket,minute_count,day_bucket,day_count")){
            return {all:async()=>{
              const [operation,...ids]=params;
              const rows=[];
              for(const id of ids){
                const row=store.get(id+"|"+operation);
                if(row)rows.push({actor_id:id,minute_bucket:row.minuteBucket,minute_count:row.minuteCount,day_bucket:row.dayBucket,day_count:row.dayCount});
              }
              return {results:rows};
            }};
          }
          throw new Error("Unexpected SQL in test: "+sql);
        }
      };
    }
  };
  const context={Date,Intl,Object,String,Number,Math,adminContext:()=>({id:"editor-1",role:"editor"}),env:{DB:db},request:{}};
  const call=new vm.Script(helper+"\nconsumeAiRequestLimit(request,env,\"caption\")");
  for(let i=0;i<5;i++)assert.equal((await call.runInNewContext(context)).ok,true);
  const blocked=await call.runInNewContext(context);
  assert.equal(blocked.ok,false);
  assert.equal(blocked.status,429);
  assert.equal(blocked.error,"ai_rate_limited");
  assert.equal(blocked.scope,"actor");
  assert.ok(blocked.retryAfterSeconds>=1);
  assert.equal(store.get("editor-1|caption").minuteCount,5);
  assert.equal(store.get("__account__|caption").dayCount,5,"rejected actor requests must not consume team quota");
});

test("AI request limits enforce an account-wide daily ceiling before consuming actor quota", async () => {
  const helper = [
    functionSource(worker, "function tashkentDateKey(timestamp=Date.now())"),
    functionSource(worker, "function secondsUntilTashkentMidnight(timestamp=Date.now())"),
    functionSource(worker, "async function consumeAiRequestLimit(request,env,operation)")
  ].join("\n");
  const now=Date.now();
  const dateParts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tashkent",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(now));
  const date=Object.fromEntries(dateParts.map(part=>[part.type,part.value]));
  const dayBucket=date.year+"-"+date.month+"-"+date.day;
  const minuteBucket=Math.floor(now/60000);
  const store=new Map([["__account__|caption",{minuteBucket,minuteCount:1,dayBucket,dayCount:300}]]);
  const db={
    prepare(sql){return {bind(...params){
      if(sql.includes("WITH limits(actor_id"))return {all:async()=>({results:[]})};
      if(sql.includes("SELECT actor_id,minute_bucket,minute_count,day_bucket,day_count"))return {all:async()=>{
        const [operation,...ids]=params;
        const rows=[];
        for(const id of ids){
          const row=store.get(id+"|"+operation);
          if(row)rows.push({actor_id:id,minute_bucket:row.minuteBucket,minute_count:row.minuteCount,day_bucket:row.dayBucket,day_count:row.dayCount});
        }
        return {results:rows};
      }};
      throw new Error("Unexpected SQL");
    }}}
  };
  const context={Date,Intl,Object,String,Number,Math,adminContext:()=>({id:"editor-2"}),env:{DB:db},request:{}};
  const result=await new vm.Script(helper+"\nconsumeAiRequestLimit(request,env,\"caption\")").runInNewContext(context);
  assert.equal(result.ok,false);
  assert.equal(result.scope,"account");
  assert.equal(result.status,429);
  assert.equal(store.has("editor-2|caption"),false);
});

test("AI request limits fail closed if migration 0008 is missing", async () => {
  const helper = [
    functionSource(worker, "function tashkentDateKey(timestamp=Date.now())"),
    functionSource(worker, "function secondsUntilTashkentMidnight(timestamp=Date.now())"),
    functionSource(worker, "async function consumeAiRequestLimit(request,env,operation)")
  ].join("\n");
  const context={Date,Intl,Object,String,Number,Math,adminContext:()=>({id:"owner"}),env:{DB:{prepare(){throw new Error("no such table: social_ai_request_limits")}}},request:{}};
  const result=await new vm.Script(helper+"\nconsumeAiRequestLimit(request,env,\"translation\")").runInNewContext(context);
  assert.equal(result.ok,false);
  assert.equal(result.status,503);
  assert.equal(result.error,"ai_rate_limit_not_ready");
});

test("AI endpoints cap request bodies and reserve team/actor quota atomically", () => {
  const parser=functionSource(worker,"async function readAiJson(request,maxBytes=8192)");
  const rateResponse=functionSource(worker,"function aiRateLimitResponse(result)");
  assert.match(worker,/const rate=await consumeAiRequestLimit\(request,env,\"caption\"\)/);
  assert.match(worker,/const rate=await consumeAiRequestLimit\(request,env,\"translation\"\)/);
  assert.match(worker,/const rate=await consumeAiRequestLimit\(request,env,\"ideas\"\)/);
  assert.match(parser,/Content-Length/i);
  assert.match(parser,/encode\(raw\)\.byteLength>maxBytes/);
  assert.match(rateResponse,/retryAfterSeconds/);
  assert.ok(worker.includes("WITH limits(actor_id,operation,minute_bucket,day_bucket,max_minute,max_day)"));
  assert.match(worker,/RETURNING actor_id,minute_count,day_count/);
});

test("AI Translation and History UI expose responsive translation, save, favorite and restore flows", () => {
  const { html, script } = dashboard();
  for(const id of [
    "aiTranslateTarget","aiTranslateCaption","aiTranslationMessage","aiCaptionTranslationResult",
    "aiUseTranslation","aiSaveTranslation","aiSaveCaption","aiHistoryRefresh","aiHistoryStatus",
    "aiHistoryList","aiHistoryLoadMore","aiCtaEditable"
  ]) {
    if(id==="aiCtaEditable")continue;
    assert.ok(html.includes('id="' + id + '"'),"missing AI control "+id);
  }
  assert.ok(script.includes('api("/admin/ai/translate"'));
  assert.ok(script.includes('api("/admin/ai/captions"'));
  assert.ok(script.includes('function restoreAiCaptionVariant(item)'));
  assert.ok(script.includes('function renderAiCaptionHistory()'));
  assert.ok(script.includes('function toggleAiCaptionFavorite(item)'));
  assert.ok(script.includes('function deleteAiCaptionHistoryItem(item)'));
  assert.ok(script.includes('function useAiTranslation()'));
  assert.ok(script.includes('async function saveAiTranslation()'));
  assert.ok(html.includes(".caption-ai-history-item"));
  assert.ok(html.includes("@media(max-width:720px)"));
  assert.ok(html.includes('id="aiStyle"'));
  assert.ok(html.includes('id="aiLength"'));
});

test("AI history migrations 0007 and 0008 are mirrored and additive", () => {
  for(const name of ["0007_ai_caption_variants.sql","0008_ai_request_limits.sql"]){
    const production=readFileSync(new URL("../db/migrations/"+name,import.meta.url),"utf8");
    const staging=readFileSync(new URL("../db/staging-migrations/"+name,import.meta.url),"utf8");
    assert.equal(staging,production,name+" must be identical between Production and Staging migration directories");
    assert.doesNotMatch(production,/\bDROP\s+(TABLE|COLUMN|INDEX)\b/i);
  }
  const migration=readFileSync(new URL("../db/staging-migrations/0008_ai_request_limits.sql",import.meta.url),"utf8");
  assert.match(migration,/CREATE TABLE social_ai_request_limits/);
  assert.match(migration,/PRIMARY KEY\(actor_id, operation\)/);
  assert.match(migration,/CHECK\(operation IN \('caption','translation','ideas'\)\)/);
});

test("AI history UI hides favorite and delete controls for read-only roles", () => {
  const { script } = dashboard();
  const renderer=functionSource(script,"function renderAiCaptionHistory()");
  assert.match(renderer,/if\(item\.canManage\)/);
  assert.match(renderer,/actions\.append\(open\)/);
  assert.match(renderer,/toggleAiCaptionFavorite\(item\)/);
  assert.match(renderer,/deleteAiCaptionHistoryItem\(item\)/);
  assert.match(worker,/can_manage:canManageAll\|\|row\.created_by===createdBy\?1:0/);
  assert.match(worker,/const canManageAll=\[\"owner\",\"admin\"\]\.includes\(identity\.role\)/);
});

test("AI history list allows owner/admin to manage all rows but keeps approver/viewer read-only", () => {
  const source=functionSource(worker,"async function listAiCaptionVariants(url,request,env)");
  assert.match(source,/const canViewAll=\[\"owner\",\"admin\",\"approver\",\"viewer\"\]\.includes\(identity\.role\)/);
  assert.match(source,/const canManageAll=\[\"owner\",\"admin\"\]\.includes\(identity\.role\)/);
  assert.match(source,/created_by===createdBy\?1:0/);
  assert.match(source,/AND \(\?=1 OR created_by=\?\)/);
});


test("GlowRush catalog search has a bounded request and distinguishes upstream timeout", async () => {
  const helper = functionSource(worker, "function catalogRequestSignal");
  const fn = functionSource(worker, "async function searchGlowRushCatalog");
  let captured = null;
  const context = {
    URL,
    AbortSignal,
    normalizeCatalogProduct: product => product,
    json: (body, status = 200) => ({ body, status }),
    fetch: async (url, options) => {
      captured = { url, options };
      return {
        ok: true,
        async json() {
          return { success: true, data: { products: [{ id: "serum-1", name: "Serum" }] } };
        }
      };
    }
  };
  new vm.Script(helper + "\n" + fn).runInNewContext(context);
  const signal = new AbortController().signal;
  const result = await context.searchGlowRushCatalog(
    new URL("https://social.example/admin/catalog/search?q=serum&locale=uz"),
    signal
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.items.length, 1);
  assert.equal(new URL(captured.url).searchParams.get("locale"), "uz");
  assert.equal(typeof captured.options.signal?.addEventListener, "function");
  assert.equal(captured.options.signal.aborted, false);

  const timeout = new Error("upstream timeout");
  timeout.name = "TimeoutError";
  context.fetch = async () => { throw timeout; };
  const timedOut = await context.searchGlowRushCatalog(
    new URL("https://social.example/admin/catalog/search?q=serum"),
    signal
  );
  assert.equal(timedOut.status, 504);
  assert.equal(timedOut.body.error, "catalog_timeout");
});

test("AI Caption distinguishes catalog timeout from a genuinely missing product", async () => {
  const helper = functionSource(worker, "function catalogRequestSignal");
  const productFn = functionSource(worker, "async function getGlowRushProduct");
  const captionFn = functionSource(worker, "async function generateCaption");
  const timeout = new Error("upstream timeout");
  timeout.name = "TimeoutError";
  const productContext = {
    URL,
    AbortSignal,
    fetch: async () => { throw timeout; }
  };
  new vm.Script(helper + "\n" + productFn).runInNewContext(productContext);
  await assert.rejects(
    productContext.getGlowRushProduct("serum-1", "ru", new AbortController().signal),
    error => error.name === "TimeoutError"
  );

  const captionContext = {
    readAiJson: async () => ({ ok: true, value: { productId: "serum-1", language: "ru" } }),
    getGlowRushProduct: async () => { throw timeout; },
    json: (body, status = 200) => ({ body, status })
  };
  new vm.Script(captionFn).runInNewContext(captionContext);
  const response = await captionContext.generateCaption({ signal: new AbortController().signal }, {});
  assert.equal(response.status, 504);
  assert.equal(response.body.error, "catalog_timeout");
});


test("Content Ideas distinguishes catalog timeout, unavailable catalog and missing products", async () => {
  const fn = functionSource(worker, "async function generateContentIdeas");
  const signal = new AbortController().signal;
  const timeout = new Error("upstream timeout");
  timeout.name = "TimeoutError";
  let received = null;
  const context = {
    readAiJson: async () => ({ ok: true, value: { productId: "serum-1", language: "uz" } }),
    getGlowRushProduct: async (...args) => { received = args; throw timeout; },
    json: (body, status = 200) => ({ body, status })
  };
  new vm.Script(fn).runInNewContext(context);
  const timedOut = await context.generateContentIdeas({ signal }, {});
  assert.equal(timedOut.status, 504);
  assert.equal(timedOut.body.error, "catalog_timeout");
  assert.equal(received[0], "serum-1");
  assert.equal(received[1], "uz");
  assert.equal(received[2], signal);

  context.getGlowRushProduct = async () => { throw new Error("catalog unavailable"); };
  const unavailable = await context.generateContentIdeas({ signal }, {});
  assert.equal(unavailable.status, 502);
  assert.equal(unavailable.body.error, "catalog_unavailable");

  context.getGlowRushProduct = async () => null;
  const missing = await context.generateContentIdeas({ signal }, {});
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error, "catalog_product_not_found");
});

test("Instagram Grid identifies scheduled local Reels as ordinary Reels and keeps Trial Reels separate", () => {
  const script = dashboard().script;
  const helper = [
    functionSource(script, "function gridIsTrialReel(item)"),
    functionSource(script, "function gridIsReel(item)")
  ].join("\n");
  const context = {};
  new vm.Script(helper).runInNewContext(context);
  const classify = item => vm.runInNewContext(
    "({trial:gridIsTrialReel("+JSON.stringify(item)+"),regular:gridIsReel("+JSON.stringify(item)+" )})",
    context
  );
  assert.deepEqual(JSON.parse(JSON.stringify(classify({post_type:"reel",status:"scheduled"}))),{trial:false,regular:true});
  assert.deepEqual(JSON.parse(JSON.stringify(classify({mediaType:"VIDEO",productType:"REELS"}))),{trial:false,regular:true});
  assert.deepEqual(JSON.parse(JSON.stringify(classify({postType:"reel",isTrialReel:true}))),{trial:true,regular:false});
  assert.deepEqual(JSON.parse(JSON.stringify(classify({mediaType:"IMAGE",productType:"FEED"}))),{trial:false,regular:false});
});

test("Instagram Grid hydrates saved Trial Reels and FetchLayer previews with bounded concurrency",()=>{
  assert.match(worker,/for\(let offset=0;offset<trialRows\.length;offset\+=8\)/);
  assert.match(worker,/trialRows\.slice\(offset,offset\+8\)/);
  assert.match(worker,/for\(let offset=0;offset<catalogRows\.length;offset\+=8\)/);
  assert.match(worker,/catalogRows\.slice\(offset,offset\+8\)/);
});

test("Instagram Grid retries missing video thumbnails with bounded metadata requests",()=>{
  assert.match(worker,/const missingPreview=raw\.filter/);
  assert.ok(worker.includes("missingPreview.length"));
  assert.ok(worker.includes("offset+=4"));
  assert.ok(worker.includes("Некоторые видео не получили миниатюры от Instagram"));
});

test("Instagram Grid refreshes expired preview URLs from Meta on demand",()=>{
  const {script:ui}=dashboard();
  const modal=functionSource(ui,"function openInstagramGridMedia(item)");
  assert.match(modal,/refreshPreview\(false\)/);
  assert.match(modal,/\/admin\/instagram\/media\//);
  assert.match(modal,/\/preview/);
  assert.match(modal,/Повторить загрузку/);
  assert.match(worker,/async function getInstagramGridMediaPreview\(request,mediaId,env\)/);
  assert.match(worker,/instagramMediaPreviewMatch/);
  assert.match(worker,/media_url,children\{media_type,media_url,thumbnail_url\}/);
});

test("Instagram Grid opens Instagram media in an in-app dialog and streams original downloads",()=>{
  const {script:ui}=dashboard();
  assert.ok(ui.includes("function openInstagramGridMedia(item)"));
  assert.ok(ui.includes("dialog.showModal()"));
  assert.ok(ui.includes("tile.onclick=()=>openInstagramGridMedia(item)"));
  assert.ok(ui.includes("Открыть в Instagram"));
  assert.ok(ui.includes("response.body.getReader()"));
  assert.ok(ui.includes("Скачано "));
  assert.ok(!ui.includes('tile.target="_blank"'));
});

test("Instagram Grid Mix uses responsive editorial cards, reduced-motion support and video fallback metadata", () => {
  const { html, script } = dashboard();
  assert.ok(html.includes("Instagram Grid Mix 2.0"));
  assert.ok(html.includes("@media(min-width:1180px)"));
  assert.ok(html.includes("@media(max-width:600px)"));
  assert.ok(html.includes("@media(prefers-reduced-motion:reduce)"));
  assert.ok(script.includes("gridSafeUrl(item.videoUrl)"));
  assert.ok(script.includes("Предпросмотр видео Instagram"));
  assert.ok(worker.includes('videoUrl:isVideo&&typeof item?.media_url==="string"'));
  assert.ok(worker.includes("thumbnail_url,media_url"));
  assert.ok(worker.includes('origin:"fetchlayer_trial_reel_catalog"'));
});

test("GlowRush Premium Editorial system is injected into the live dashboard HTML",()=>{
  const {html}=dashboard();
  assert.ok(html.includes('id="glowrush-design-system"'));
  assert.ok(html.includes("GlowRush Social — Premium Editorial System v2"));
  for(const selector of [".caption-ai-layout",".planner-form-grid",".brand-grid",".growth-grid",".analytics-grid",".media-grid",".instagram-grid-dialog"])
    assert.ok(html.includes(selector),"live dashboard is missing design-system selector: "+selector);
});

test("GlowRush Premium Editorial system covers every workspace and responsive breakpoints",async()=>{
  const {DASHBOARD_DESIGN_CSS}=await import("../dashboard-design-system.js");
  for(const selector of [
    ".caption-ai-layout",".calendar-grid",".planner-form-grid",".brand-grid",".growth-grid",
    ".activity-list",".analytics-grid",".analytics-panels",".media-grid",".grid-preview-card",
    ".instagram-grid-dialog",".instagram-grid-audio-toggle"
  ])assert.ok(DASHBOARD_DESIGN_CSS.includes(selector),"missing design selector: "+selector);
  assert.ok(DASHBOARD_DESIGN_CSS.includes("@media(max-width:1100px)"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("@media(max-width:760px)"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("@media(max-width:420px)"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes('html[data-theme="dark"]'));
});

test("Instagram Grid dialog has responsive premium styling and reduced-motion support",async()=>{
  const {DASHBOARD_DESIGN_CSS}=await import("../dashboard-design-system.js");
  assert.ok(DASHBOARD_DESIGN_CSS.includes(".instagram-grid-dialog-body{"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("grid-template-columns:minmax(0,1.2fr)"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("@media(max-width:760px)"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("@media(prefers-reduced-motion:reduce)"));
});

test("Instagram Grid destructive actions stay in a footer beneath the media",async()=>{
  const {DASHBOARD_DESIGN_CSS}=await import("../dashboard-design-system.js");
  assert.ok(DASHBOARD_DESIGN_CSS.includes(".instagram-grid-card .instagram-grid-actions{"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("position:relative;"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("border-top:1px solid var(--ui-line);"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes(".instagram-grid-card .instagram-grid-delete{"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("@media(max-width:760px)"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("@media(max-width:420px)"));
});

test("Instagram Grid viewer exposes original download, sound, playback, metrics, comments and share actions",()=>{
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  for(const expected of [
    "instagram-grid-dialog-actions","Скачать оригинал","downloadInstagramGridVideo(item,b)",
    "Открыть в Instagram","Удалить","instagram-grid-audio-toggle","Звук выключен",
    "video.muted=true","video.muted=!video.muted","video.autoplay=false",'video.addEventListener("click"',"instagram-grid-play-overlay","mediaStage.replaceChildren(video,playToggle)",
    "instagram-grid-engagement","Поделиться","navigator.share","navigator.clipboard",
    "/admin/grid/comments?media_id=","Статистика публикации","Поделились"
  ])assert.ok(modal.includes(expected),"viewer is missing: "+expected);
  assert.ok(modal.includes("visibleLabel.textContent=label==="));
  assert.ok(modal.includes("metricLabels.shares.textContent=Number.isFinite(values?.shares)"));
  assert.ok(modal.includes("Репосты"));
  assert.ok(modal.includes("if(!url){interactionStatus.textContent="));
  assert.ok(!modal.includes("gridSafeUrl(item.permalink)||window.location.href"));
  assert.ok(script.includes("async function downloadInstagramGridVideo(item,button)"));
  assert.ok(script.includes("response.body.getReader()"));
  assert.ok(DASHBOARD_HTML.includes("instagram-grid-actions"));
  assert.ok(DASHBOARD_HTML.includes("@media(max-width:760px)"));
});

test("Instagram Grid Insights and comments endpoints return only owned-media metrics and comments",()=>{
  assert.ok(worker.includes('["views","likes","comments","shares","reposts"]'));
  assert.ok(worker.includes('url.pathname==="/admin/grid/comments"'));
  assert.ok(worker.includes('url.pathname==="/admin/grid/comment-replies"'));
  assert.ok(worker.includes('url.pathname==="/admin/grid/comment-action"'));
  assert.ok(worker.includes('"/"+encodeURIComponent(mediaId)+"/comments?fields=id,text,timestamp,username,like_count,hidden,comment_count,parent_id&limit=12"'));
  assert.ok(worker.includes("instagram_media_not_owned"));
  assert.ok(worker.includes("shareCount"));
});


test("Instagram original video download is owner-only, verifies media type and streams only trusted Instagram CDN files", async () => {
  const fn=functionSource(worker,"async function downloadInstagramGridVideo(request,mediaId,env)");
  const calls=[];
  const context={
    adminContext:()=>({role:"owner"}),
    isValidInstagramMediaId:id=>/^\d{5,30}$/.test(id),
    resolveInstagramAccountId:()=> "17841473206961066",
    json:(body,status=200)=>({body,status}),
    graphGet:async(path,token)=>{calls.push({path,token});return {id:"17900000000000000",media_type:"VIDEO",media_product_type:"REELS",media_url:"https://scontent.cdninstagram.com/video.mp4"};},
    fetch:async(url,options)=>{calls.push({url,options});return new Response("video-content",{status:200,headers:{"content-type":"video/mp4"}});},
    insightsErrorMessage:error=>error.message,
    Response,Headers,URL,
    env:{META_SYSTEM_USER_ACCESS_TOKEN:"read-token",DB:{prepare(){return {bind(){return this},first:async()=>({id:"channel-1"})}}}}
  };
  new vm.Script(fn).runInNewContext(context);
  const response=await context.downloadInstagramGridVideo({}, "17900000000000000", context.env);
  assert.equal(response.status,200);
  assert.equal(response.headers.get("content-type"),"video/mp4");
  assert.match(response.headers.get("content-disposition"),/GlowRush_Reel_17900000000000000\.mp4/);
  assert.equal(await response.text(),"video-content");
  assert.equal(calls[0].token,"read-token");
  assert.equal(calls.find(call=>call.options)?.options.redirect,"manual");
  assert.equal(response.headers.get("accept-ranges"),"bytes");

  calls.length=0;
  context.fetch=async(url,options)=>{calls.push({url,options});return new Response("partial-video",{status:206,headers:{"content-type":"video/mp4","content-length":"13","content-range":"bytes 0-12/100","accept-ranges":"bytes"}})};
  const ranged=await context.downloadInstagramGridVideo({headers:{get:name=>name.toLowerCase()==="range"?"bytes=0-12":null}}, "17900000000000000", context.env);
  assert.equal(ranged.status,206);
  assert.equal(ranged.headers.get("content-range"),"bytes 0-12/100");
  assert.equal(ranged.headers.get("content-length"),"13");
  assert.equal(calls.find(call=>call.options?.headers?.range)?.options.headers.range,"bytes=0-12");
  context.fetch=async(url,options)=>new Response("partial-video",{status:206,headers:{"content-type":"video/mp4","content-length":"13","content-range":"bytes 0-12/300000000","accept-ranges":"bytes"}});
  const oversizedRange=await context.downloadInstagramGridVideo({headers:{get:name=>name.toLowerCase()==="range"?"bytes=0-12":null}}, "17900000000000000", context.env);
  assert.equal(oversizedRange.status,413);
  assert.equal(oversizedRange.body.error,"instagram_media_too_large");


  calls.length=0;
  context.fetch=async(url,options)=>{
    calls.push({url,options});
    if(calls.length===1)return new Response(null,{status:302,headers:{location:"https://video.cdninstagram.com/final.mp4"}});
    return new Response("redirected-video",{status:200,headers:{"content-type":"video/mp4"}});
  };
  const redirected=await context.downloadInstagramGridVideo({}, "17900000000000000", context.env);
  assert.equal(redirected.status,200);
  assert.equal(calls.length,2);
  assert.equal(calls.find(call=>call.options)?.options.redirect,"manual");
  assert.equal(calls.length,2,"one redirect response and one validated CDN request");

  calls.length=0;
  context.fetch=async(url,options)=>{
    calls.push({url,options});
    return new Response(null,{status:302,headers:{location:"https://evil.example/steal"}});
  };
  const rejectedRedirect=await context.downloadInstagramGridVideo({}, "17900000000000000", context.env);
  assert.equal(rejectedRedirect.status,502);
  assert.equal(rejectedRedirect.body.error,"instagram_media_redirect_rejected");
  assert.equal(calls.filter(call=>call.options).length,1,"untrusted redirect destination must never be fetched");

  context.adminContext=()=>({role:"viewer"});
  const forbidden=await context.downloadInstagramGridVideo({}, "17900000000000000", context.env);
  assert.equal(forbidden.status,403);

  context.adminContext=()=>({role:"owner"});
  context.graphGet=async()=>({id:"17900000000000000",media_type:"IMAGE",media_product_type:"FEED",media_url:"https://scontent.cdninstagram.com/image.jpg"});
  const image=await context.downloadInstagramGridVideo({}, "17900000000000000", context.env);
  assert.equal(image.status,422);

  context.graphGet=async()=>({id:"17900000000000000",media_type:"VIDEO",media_product_type:"REELS",media_url:"https://evil.example/video.mp4"});
  const unsafe=await context.downloadInstagramGridVideo({}, "17900000000000000", context.env);
  assert.equal(unsafe.status,502);
});



test("Fullscreen Reel viewer locks background page scroll and restores it after the last viewer closes",()=>{
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  assert.ok(modal.includes('document.documentElement.classList.add("instagram-grid-viewer-open")'));
  assert.ok(modal.includes('document.body.classList.add("instagram-grid-viewer-open")'));
  assert.ok(modal.includes('document.querySelector(".instagram-grid-dialog[open]")'));
  assert.ok(DASHBOARD_HTML.includes("html.instagram-grid-viewer-open"));
});

test("Instagram Reel viewer combines searchable Social Workspace navigation with an immersive Cinema player",()=>{
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  for(const expected of [
    "const mediaStage=document.createElement",
    "mediaStage.replaceChildren(empty)",
    "mediaStage.replaceChildren(video,playToggle)",
    "mediaStage.replaceChildren(image)",
    "if(!media||viewerClosed)return;",
    "instagram-grid-reel-rail",
    "instagram-grid-reel-search",
    "instagram-grid-reel-filter",
    "gridIsTrialReel(entry)",
    "videoWorkspace.append(mediaWrap,mediaToolbar)",
    "mediaToolbar.append(engagementButtons)",
    "body.append(reelRail,videoWorkspace,info)",
    "viewerClosed=true;"
  ])assert.ok(modal.includes(expected),"Reel viewer is missing: "+expected);
  assert.ok(!modal.includes("mediaWrap.isConnected"));
  assert.ok(!modal.includes("mediaWrap.append(engagementButtons)"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-reel-rail{"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-media-toolbar .instagram-grid-engagement"));
  assert.ok(DASHBOARD_HTML.includes("grid-template-columns:minmax(190px,212px) minmax(0,1fr) minmax(330px,365px)"));
  assert.ok(DASHBOARD_HTML.includes("grid-template-rows:auto minmax(250px,54dvh) minmax(0,1fr)"));
});


test("Instagram Grid exposes manual Trial Reel link import for items outside automatic discovery",()=>{
  const {script}=dashboard();
  for(const expected of [
    "async function importInstagramTrialReels()",
    "/admin/grid/trial-reels/import",
    "body:JSON.stringify({permalinks})",
    "permalinks.length>25",
    "gridTrialReelImportForm",
    "gridTrialReelImportSubmit"
  ])assert.ok(script.includes(expected),"manual Trial Reel import is missing: "+expected);
  for(const expected of [
    "Добавить Trial Reels по ссылке",
    "Ссылки на Trial Reels",
    "Будет сохранена только ссылка в GlowRush Social",
    "максимум 25 за раз",
    "добавьте ссылку вручную в блок выше"
  ])assert.ok(DASHBOARD_HTML.includes(expected),"Trial Reel import UI is missing: "+expected);
});


test("Instagram Reel viewer fills the viewport and removes outer gutters at every breakpoint",async()=>{
  const {DASHBOARD_DESIGN_CSS}=await import("../dashboard-design-system.js");
  for(const expected of [
    "position:fixed!important;inset:0!important",
    "width:100vw!important;height:100vh!important;height:100dvh!important",
    "margin:0!important;padding:0!important;border:0!important;border-radius:0!important",
    "grid-template-columns:clamp(168px,18vw,240px) minmax(0,1fr) clamp(280px,29vw,380px)",
    "@media(max-width:860px)",
    "grid-template-rows:auto minmax(230px,min(54dvh,520px)) minmax(0,1fr)",
    "@media(max-width:520px)",
    "@media(max-width:360px)"
  ])assert.ok(DASHBOARD_DESIGN_CSS.includes(expected),"fullscreen responsive viewer is missing: "+expected);
});


test("JSON response helper supports both numeric statuses and ResponseInit options",async()=>{
  const jsonFn=functionSource(worker,"function json(data, statusOrInit = 200)");
  const context={Response,Headers};
  new vm.Script(jsonFn).runInNewContext(context);
  const normal=context.json({ok:true},403);
  assert.equal(normal.status,403);
  const optionResponse=context.json({ok:true,items:[]},{headers:{"Cache-Control":"private, no-store, max-age=0"}});
  assert.equal(optionResponse.status,200);
  assert.equal(optionResponse.headers.get("cache-control"),"private, no-store, max-age=0");
  assert.deepEqual(await optionResponse.json(),{ok:true,items:[]});
});

test("Instagram Grid comments endpoint paginates with a validated cursor and private cache headers",async()=>{
  const jsonFn=functionSource(worker,"function json(data, statusOrInit = 200)");
  const commentsFn=functionSource(worker,"async function getInstagramGridComments(request,url,env)");
  const calls=[];
  const context={
    Response,Headers,
    adminContext:()=>({role:"owner"}),
    resolveInstagramAccountId:()=> "17841473206961066",
    insightsErrorMessage:error=>error.message,
    graphGet:async(path,token)=>{
      calls.push({path,token});
      if(path==="/17841473206961066/media?fields=id&limit=100")return {data:[{id:"17900000000000000"}]};
      if(path==="/17900000000000000/comments?fields=id,text,timestamp,username,like_count,hidden,comment_count,parent_id&limit=12")return {
        data:[{id:"comment-1",text:"Красиво!",username:"customer",timestamp:"2026-12-23T09:00:00+0000",like_count:2}],
        paging:{next:"https://graph.example/next",cursors:{after:"cursor-2"}}
      };
      if(path==="/17900000000000000/comments?fields=id,text,timestamp,username,like_count,hidden,comment_count,parent_id&limit=12&after=cursor-2")
        return {data:[{id:"comment-2",text:"Спасибо!",username:"glowrush",timestamp:"2026-12-23T10:00:00+0000",like_count:0}]};
      throw new Error("Unexpected Graph request: "+path);
    },
    env:{
      META_SYSTEM_USER_ACCESS_TOKEN:"read-token",
      DB:{prepare(){return {bind(){return this},first:async()=>({id:"channel-1"})}}}
    }
  };
  new vm.Script(jsonFn).runInNewContext(context);
  new vm.Script(commentsFn).runInNewContext(context);
  const request=new Request("https://glowrush-social.test/admin/grid/comments");
  const firstUrl=new URL("https://glowrush-social.test/admin/grid/comments?media_id=17900000000000000");
  const first=await context.getInstagramGridComments(request,firstUrl,context.env);
  assert.equal(first.status,200);
  assert.equal(first.headers.get("cache-control"),"private, no-store, max-age=0");
  const firstPayload=await first.json();
  assert.equal(firstPayload.ok,true);
  assert.equal(firstPayload.items[0].username,"customer");
  assert.equal(firstPayload.hasMore,true);
  assert.equal(firstPayload.nextAfter,"cursor-2");
  const secondUrl=new URL("https://glowrush-social.test/admin/grid/comments?media_id=17900000000000000&after=cursor-2");
  const second=await context.getInstagramGridComments(request,secondUrl,context.env);
  const secondPayload=await second.json();
  assert.equal(secondPayload.items[0].text,"Спасибо!");
  assert.equal(secondPayload.hasMore,false);
  assert.equal(secondPayload.nextAfter,null);
  assert.equal(calls.length,4);
  const invalidUrl=new URL("https://glowrush-social.test/admin/grid/comments?media_id=17900000000000000&after=cursor%3Fbad");
  const invalid=await context.getInstagramGridComments(request,invalidUrl,context.env);
  assert.equal(invalid.status,400);
  assert.equal((await invalid.json()).error,"invalid_instagram_comments_cursor");
  assert.equal(calls.length,4,"invalid cursors must be rejected before calling Graph");
});


test("Reel viewer keeps publication context visible while comments and insights scroll independently",()=>{
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  for(const expected of [
    "instagram-grid-post-summary",
    "instagram-grid-caption-toggle",
    "Показать или свернуть описание публикации",
    "instagram-grid-dialog-info-scroll",
    "info.append(postSummary,infoScroll,actions)",
    "infoScroll.scrollTo({top:0,behavior:\"smooth\"})",
    "commentsSection,performance,engagement"
  ])assert.ok(modal.includes(expected),"sticky post context is missing: "+expected);
  assert.ok(!modal.includes("commentsSection.scrollIntoView"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-post-summary{"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-dialog-info-scroll{"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-detail-caption.is-collapsible:not(.expanded)"));
});

test("Instagram comment count uses correct Russian singular, paucal and plural forms",()=>{
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  assert.ok(modal.includes("const commentWord=count=>count%10===1&&count%100!==11"));
  assert.ok(modal.includes("count%10>=2&&count%10<=4"));
  assert.ok(modal.includes("count%100<12||count%100>14"));
  assert.ok(modal.includes("setCommentsStatus(commentsDisplayed)"));
});


test("Reel comments loading, empty and retry messages share the new right-panel status styling",()=>{
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-dialog-info-scroll .instagram-grid-dialog-status{"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-dialog-info-scroll .instagram-grid-comment-list:empty+.instagram-grid-dialog-status{"));
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  assert.ok(modal.includes("Загружаем комментарии Instagram…"));
  assert.ok(modal.includes("У этой публикации пока нет доступных комментариев."));
  assert.ok(modal.includes("Повторить"));
});



test("Reel letterbox canvas is white in light mode and dark only in dark mode",async()=>{
  const {DASHBOARD_DESIGN_CSS}=await import("../dashboard-design-system.js");
  assert.ok(DASHBOARD_DESIGN_CSS.includes(".instagram-grid-video-workspace,"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("background:#fff!important;"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("html[data-theme=\"dark\"] .instagram-grid-video-workspace,"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("background:#17121b!important;"));
  assert.ok(DASHBOARD_DESIGN_CSS.includes("object-fit:contain!important"));
});

test("Instagram Reel opens paused on its poster with a centered play overlay and preserves intrinsic video ratio",()=>{
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  for(const expected of [
    "video.autoplay=false",
    "video.poster=posterUrl",
    "playToggle.className=\"instagram-grid-play-overlay\"",
    "playToggle.hidden=!video.paused",
    "mediaStage.replaceChildren(video,playToggle)",
    'video.addEventListener("click"'
  ])assert.ok(modal.includes(expected),"Instagram-style playback is missing: "+expected);
  assert.ok(!modal.includes("video.autoplay=true"));
  assert.ok(!modal.includes("mediaStage.replaceChildren(video,playToggle);mediaWrap.append(audioToggle);video.play()"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-play-overlay{"));
  assert.ok(DASHBOARD_HTML.includes("width:auto!important;height:100%!important"));
  assert.ok(DASHBOARD_HTML.includes("object-fit:contain!important"));
});


test("Reel comments load on open, support refresh and append cursor pages without losing prior messages",()=>{
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  for(const expected of [
    "commentsRefresh",
    "commentsMoreButton",
    "loadComments(options={})",
    "if(commentsRequest||!connected||trialMode||!/^\\d{5,30}$/.test(mediaId))return;",
    "options.append===true",
    "options.refresh===true",
    "commentsList.replaceChildren()",
    "commentsDisplayed+=items.length",
    "commentsCursor=typeof data.nextAfter",
    "new Date(comment.timestamp)",
    "loadComments({refresh:true})",
    "loadComments({append:commentsHasMore})",
    "if(connected&&!trialMode"
  ])assert.ok(modal.includes(expected),"comments UX is missing: "+expected);
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-comments-head{"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-comments-more{"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-comment-time"));
});


test("Instagram comment reply and hide/unhide mutations are restricted to owned comments and owner/admin roles",async()=>{
  const jsonFn=functionSource(worker,"function json(data, statusOrInit = 200)");
  const readJsonFn=functionSource(worker,"async function readAiJson(request,maxBytes=8192)");
  const contextFn=functionSource(worker,"async function getInstagramGridCommentContext(request,mediaId,commentId,env,write=false)");
  const actionFn=functionSource(worker,"async function postInstagramGridCommentAction(request,env)");
  const graphCalls=[];
  let role="owner",commentHidden=false,commentMediaId="17900000000000000";
  const context={
    Response,Headers,TextEncoder,URLSearchParams,
    META_API_VERSION:"v27.0",
    adminContext:()=>({role}),
    resolveInstagramAccountId:()=>"17841473206961066",
    insightsErrorMessage:error=>error.message,
    graphGet:async(path)=>{
      graphCalls.push({method:"GET",path});
      if(path==="/17841473206961066/media?fields=id&limit=100")return {data:[{id:"17900000000000000"}]};
      if(path==="/17900000000000000?fields=id,hidden,media{id},parent_id")return {id:"17900000000000000",hidden:commentHidden,media:{id:commentMediaId},parent_id:null};
      throw new Error("Unexpected Graph read: "+path);
    },
    graphPost:async(path,token,params)=>{
      graphCalls.push({method:"POST",path,params});
      if(path.endsWith("/replies"))return {id:"18000000000000001"};
      if(path.includes("?hide=")){commentHidden=path.endsWith("true");return {success:true}}
      throw new Error("Unexpected Graph write: "+path);
    },
    env:{META_SYSTEM_USER_ACCESS_TOKEN:"token",DB:{prepare(){return {bind(){return this},first:async()=>({id:"channel-1"})}}}}
  };
  new vm.Script(jsonFn).runInNewContext(context);
  new vm.Script(readJsonFn).runInNewContext(context);
  new vm.Script(contextFn).runInNewContext(context);
  new vm.Script(actionFn).runInNewContext(context);
  const send=async body=>context.postInstagramGridCommentAction(new Request("https://glowrush-social.test/admin/grid/comment-action",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),context.env);
  const base={mediaId:"17900000000000000",commentId:"17900000000000000"};
  const reply=await send({...base,action:"reply",message:"Спасибо за отзыв!"});
  assert.equal(reply.status,200);
  assert.equal((await reply.json()).replyId,"18000000000000001");
  assert.ok(graphCalls.some(x=>x.method==="POST"&&x.path==="/17900000000000000/replies"&&x.params.message==="Спасибо за отзыв!"));
  const hidden=await send({...base,action:"hide"});
  assert.equal((await hidden.json()).hidden,true);
  assert.ok(graphCalls.some(x=>x.path==="/17900000000000000?hide=true"));
  const unhidden=await send({...base,action:"unhide"});
  assert.equal((await unhidden.json()).hidden,false);
  assert.ok(graphCalls.some(x=>x.path==="/17900000000000000?hide=false"));
  commentHidden=true;
  const blockedReply=await send({...base,action:"reply",message:"Новый ответ"});
  assert.equal(blockedReply.status,409);
  assert.equal((await blockedReply.json()).error,"instagram_hidden_comment_cannot_be_replied_to");
  commentHidden=false;commentMediaId="17999999999999999";
  const wrongMedia=await send({...base,action:"hide"});
  assert.equal(wrongMedia.status,404);
  assert.equal((await wrongMedia.json()).error,"instagram_comment_not_on_media");
  role="editor";commentMediaId="17900000000000000";
  const forbidden=await send({...base,action:"hide"});
  assert.equal(forbidden.status,403);
});

test("Instagram comment replies endpoint returns scoped reply threads and validates cursor",async()=>{
  const jsonFn=functionSource(worker,"function json(data, statusOrInit = 200)");
  const contextFn=functionSource(worker,"async function getInstagramGridCommentContext(request,mediaId,commentId,env,write=false)");
  const repliesFn=functionSource(worker,"async function getInstagramGridCommentReplies(request,url,env)");
  const graphCalls=[];
  const context={
    Response,Headers,
    adminContext:()=>({role:"viewer"}),
    resolveInstagramAccountId:()=>"17841473206961066",
    insightsErrorMessage:error=>error.message,
    graphGet:async(path)=>{
      graphCalls.push(path);
      if(path==="/17841473206961066/media?fields=id&limit=100")return {data:[{id:"17900000000000000"}]};
      if(path==="/17900000000000000?fields=id,hidden,media{id},parent_id")return {id:"17900000000000000",media:{id:"17900000000000000"},hidden:false};
      if(path==="/17900000000000000/replies?fields=id,text,timestamp,username,like_count,hidden,parent_id&limit=12")
        return {data:[{id:"18000000000000001",text:"Спасибо!",username:"glowrush",hidden:false,parent_id:"17900000000000000"}],paging:{next:"https://graph.example/next",cursors:{after:"reply-cursor"}}};
      if(path.endsWith("&after=reply-cursor"))return {data:[{id:"18000000000000002",text:"Уточнили наличие!",username:"glowrush",hidden:false,parent_id:"17900000000000000"}]};
      throw new Error("Unexpected Graph read: "+path);
    },
    env:{META_SYSTEM_USER_ACCESS_TOKEN:"token",DB:{prepare(){return {bind(){return this},first:async()=>({id:"channel-1"})}}}}
  };
  new vm.Script(jsonFn).runInNewContext(context);
  new vm.Script(contextFn).runInNewContext(context);
  new vm.Script(repliesFn).runInNewContext(context);
  const request=new Request("https://glowrush-social.test/admin/grid/comment-replies");
  const firstUrl=new URL("https://glowrush-social.test/admin/grid/comment-replies?media_id=17900000000000000&comment_id=17900000000000000");
  const first=await context.getInstagramGridCommentReplies(request,firstUrl,context.env);
  const payload=await first.json();
  assert.equal(first.status,200);
  assert.equal(payload.items[0].text,"Спасибо!");
  assert.equal(payload.hasMore,true);
  assert.equal(payload.nextAfter,"reply-cursor");
  const secondUrl=new URL(firstUrl);secondUrl.searchParams.set("after","reply-cursor");
  const second=await context.getInstagramGridCommentReplies(request,secondUrl,context.env);
  assert.equal((await second.json()).items[0].text,"Уточнили наличие!");
  const invalidUrl=new URL(firstUrl);invalidUrl.searchParams.set("after","bad cursor!");
  const invalid=await context.getInstagramGridCommentReplies(request,invalidUrl,context.env);
  assert.equal(invalid.status,400);
  assert.equal((await invalid.json()).error,"invalid_instagram_comments_cursor");
});

test("Instagram comment moderation controls require a writable role and render hidden state and public reply actions",()=>{
  const {script}=dashboard();
  const modal=functionSource(script,"function openInstagramGridMedia(item)");
  for(const expected of [
    "canModerateComments=connected&&!trialMode&&[\"owner\",\"admin\"].includes(adminRole)",
    "submitCommentAction",
    "instagram-grid-comment-hidden",
    "instagram-grid-comment-reply-form",
    "instagram-grid-comment-replies",
    "/admin/grid/comment-replies?media_id=",
    "Публичный ответ от @glowrush.uz"
  ])assert.ok(modal.includes(expected),"comment moderation UI is missing: "+expected);
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-comment-reply-form{"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-comment-replies{"));
});


test("Instagram profile Reel tiles show centered real like/comment counts and a native promotion handoff",()=>{
  const {script}=dashboard();
  const render=functionSource(script,"function renderGridVideoMetrics(host,id)");
  const grid=functionSource(script,"function renderInstagramGrid()");
  assert.ok(render.includes('{key:"likes",icon:"♥",label:"Лайки"}'));
  assert.ok(render.includes('{key:"comments",icon:"▢",label:"Комментарии"}'));
  assert.ok(grid.includes("metrics.dataset.gridVideoMetrics=String(item.id)"));
  assert.ok(script.includes("comments:Number.isFinite(item.comments)?item.comments:null"));
  assert.ok(grid.includes("const canPromote=isRegularReel"));
  assert.ok(grid.includes('promote.textContent="Продвигать видео Reels"'));
  assert.ok(grid.includes("promote.href=promoteUrl"));
  assert.ok(grid.includes('promote.target="_blank"'));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-card.has-reel-promo:hover .instagram-grid-promote"));
  assert.ok(DASHBOARD_HTML.includes(".instagram-grid-hover-engagement"));
  assert.ok(worker.includes('const metricNames=["views","likes","comments","shares","reposts"]'));
});

