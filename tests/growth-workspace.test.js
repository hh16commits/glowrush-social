import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

import { DASHBOARD_HTML } from "../dashboard-ui.js";
const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const growthSource = readFileSync(new URL("../growth-workspace.js", import.meta.url), "utf8");
import {
  normalizeAdminInvite,
  normalizeAdminRoleUpdate,
  normalizeCampaign,
  normalizeCompetitor,
  normalizeObservation,
  normalizeHashtagSet,
  rankScheduleSlots,
  formatWeekday,
  buildContentIdeasMessages,
  normalizeContentIdeas,
  normalizeCatalogProduct,
  summarizeCampaignPerformance,
  canAccessAdminRoute,
  visiblePostTargetError
} from "../growth-workspace.js";

test("admin invites validate identity and only allow supported staff roles", () => {
  assert.equal(normalizeAdminInvite(null).error, "invalid_invite");
  assert.equal(normalizeAdminInvite({ name: "A", role: "editor" }).error, "invalid_admin_name");
  assert.equal(normalizeAdminInvite({ name: "Content Manager", email: "bad-email", role: "editor" }).error, "invalid_admin_email");
  assert.equal(normalizeAdminInvite({ name: "Owner", role: "owner" }).error, "invalid_admin_role");
  assert.deepEqual(normalizeAdminInvite({
    name: " Content Manager ", email: "EDITOR@EXAMPLE.COM", role: "editor"
  }).value, {
    name: "Content Manager", email: "editor@example.com", role: "editor"
  });
});

test("admin role updates accept only supported staff roles",()=>{
  assert.equal(normalizeAdminRoleUpdate(null).error,"invalid_admin_role_update");
  assert.equal(normalizeAdminRoleUpdate({role:"owner"}).error,"invalid_admin_role");
  assert.deepEqual(normalizeAdminRoleUpdate({role:"approver"}).value,{role:"approver"});
  assert.deepEqual(normalizeAdminRoleUpdate({name:" Editor Two ",email:"NEW@EXAMPLE.COM",role:"viewer"}).value,{name:"Editor Two",email:"new@example.com",role:"viewer"});
  assert.equal(normalizeAdminRoleUpdate({name:"A"}).error,"invalid_admin_name");
  assert.equal(normalizeAdminRoleUpdate({email:"not-an-email"}).error,"invalid_admin_email");
});

test("campaigns validate date order, integer UZS budget and status", () => {
  assert.equal(normalizeCampaign({ name: "Launch", startsAt: "2026-12-10", endsAt: "2026-12-01" }).error, "campaign_date_order_invalid");
  assert.equal(normalizeCampaign({ name: "Launch", budgetUZS: 100.5 }).error, "invalid_campaign_budget");
  assert.equal(normalizeCampaign({ name: "Launch", budgetUZS: -1 }).error, "invalid_campaign_budget");
  const value = normalizeCampaign({
    name: " Winter launch ", goal: "Introduce winter skincare",
    startsAt: "2026-12-10T08:00:00+05:00", endsAt: "2026-12-20T20:00:00+05:00",
    budgetUZS: 2500000, status: "active"
  });
  assert.equal(value.ok, true);
  assert.equal(value.value.name, "Winter launch");
  assert.equal(value.value.budgetUZS, 2500000);
  assert.equal(value.value.status, "active");
});

test("competitor tracker accepts only supported platforms and HTTPS public references", () => {
  assert.equal(normalizeCompetitor({ platform: "tiktok", handle: "brand" }).error, "invalid_competitor_platform");
  assert.equal(normalizeCompetitor({ platform: "instagram", handle: "brand", url: "http://instagram.com/brand" }).error, "competitor_url_must_be_https");
  const value = normalizeCompetitor({ platform: "instagram", handle: "@glowexample", url: "https://instagram.com/glowexample", notes: "Public profile" });
  assert.equal(value.ok, true);
  assert.equal(value.value.handle, "glowexample");
  assert.equal(normalizeObservation({ likes: -1 }).error, "invalid_public_metric");
  assert.equal(normalizeObservation({ contentUrl: "javascript:alert(1)" }).error, "observation_url_must_be_https");
  const observation = normalizeObservation({ likes: "25", comments: 3, views: "", note: "Public post" });
  assert.equal(observation.ok, true);
  assert.equal(observation.value.likes, 25);
  assert.equal(observation.value.views, null);
});

test("hashtag sets normalize duplicate tags and enforce safe limits", () => {
  const normalized = normalizeHashtagSet({ name: "K-Beauty", tags: "#kbeauty #GlowRush #glowrush #skincare" });
  assert.equal(normalized.ok, true);
  assert.deepEqual(normalized.value.tags, ["#kbeauty", "#GlowRush", "#skincare"]);
  assert.equal(normalizeHashtagSet({ name: "Empty", tags: [] }).error, "hashtag_count_invalid");
  assert.equal(normalizeHashtagSet({ name: "Too many", tags: Array.from({ length: 31 }, (_, index) => "tag" + index) }).error, "hashtag_count_invalid");
});

test("schedule ranking is evidence-labelled and deterministic", () => {
  const low = rankScheduleSlots([{ weekday: 1, hour: 12, posts: 3 }]);
  assert.equal(low.confidence, "low");
  assert.equal(low.basis, "published_post_volume");
  const ranked = rankScheduleSlots([
    { weekday: 5, hour: 12, posts: 3 },
    { weekday: 2, hour: 18, posts: 8 },
    { weekday: 2, hour: 9, posts: 8 }
  ]);
  assert.equal(ranked.samplePosts, 19);
  assert.equal(ranked.confidence, "medium");
  assert.equal(ranked.slots[0].time, "09:00");
  assert.equal(formatWeekday(18, 2), "Вторник · 18:00");
});

test("AI content ideas prompt rejects invented product and medical claims", () => {
  const messages = buildContentIdeasMessages({
    productName: "Glow serum", productFacts: "Contains niacinamide per manufacturer label",
    language: "ru", audience: "Sensitive skin", campaignGoal: "Education"
  });
  assert.match(messages[0].content, /Never invent ingredients/);
  assert.match(messages[0].content, /medical effects/);
  assert.match(messages[0].content, /price, discounts, stock or delivery promises/);
  const ideas = normalizeContentIdeas({
    response: JSON.stringify({ ideas: [
      { title: "Routine", hook: "A simple routine", angle: "Explain daily use", format: "reel", cta: "See details" },
      { title: "Texture", hook: "Look closer", angle: "Show product texture" },
      { title: "Layering", hook: "How to layer", angle: "Demonstrate order", format: "story" }
    ] })
  });
  assert.equal(ideas.ok, true);
  assert.equal(ideas.value.length, 3);
  assert.equal(normalizeContentIdeas({ response: "not-json" }).error, "invalid_ideas_response");
});


test("catalog product links follow the selected RU, UZ or EN storefront locale", () => {
  const source = { id: "prod_123", slug: "hydrating-serum", name: "Hydrating Serum" };
  assert.equal(normalizeCatalogProduct(source).productUrl, "https://glowrush.uz/ru/product/hydrating-serum");
  assert.equal(normalizeCatalogProduct(source, "uz").productUrl, "https://glowrush.uz/uz/product/hydrating-serum");
  assert.equal(normalizeCatalogProduct(source, "en").productUrl, "https://glowrush.uz/en/product/hydrating-serum");
  assert.equal(normalizeCatalogProduct(source, "fr").productUrl, "https://glowrush.uz/ru/product/hydrating-serum");
  assert.equal(normalizeCatalogProduct({ ...source, slug: "  " }, "uz").productUrl, null);
});

test("catalog normalizer returns public product facts only and rejects insecure images", () => {
  const product = normalizeCatalogProduct({
    id: "prod_123", slug: "hydrating-serum", name: "Hydrating Serum",
    brand: { name: "Glow Brand" }, shortDescription: "Lightweight hydration",
    imageUrl: "http://images.example/product.webp", stock: "in", available: 3,
    price: 999999, password: "not-for-output"
  });
  assert.equal(product.imageUrl, null);
  assert.equal(product.stock, "in");
  assert.equal(product.productUrl, "https://glowrush.uz/ru/product/hydrating-serum");
  assert.equal(Object.hasOwn(product, "price"), false);
  assert.equal(Object.hasOwn(product, "password"), false);
  assert.equal(normalizeCatalogProduct({ id: "1" }), null);
});

test("main Worker wires team, approvals, CRM and growth tools behind admin auth", async () => {
  assert.match(worker, /async function isAuthorized\(request, env\)/);
  assert.match(worker, /function authorizeAdminRoute\(request,url\)/);
  assert.match(worker, /if \(url\.pathname\.startsWith\("\/admin\/"\)\)/);
  assert.match(worker, /social_admin_users WHERE key_hash=\?/);
  assert.match(worker, /SOCIAL_ADMIN_API_KEY/);
  assert.match(worker, /canAccessAdminRoute, visiblePostTargetError, normalizeAdminInvite/);
  assert.ok(growthSource.includes("observations$/i.test(route)"), "Editors need competitor observation access");
  assert.ok(growthSource.includes("use$/i.test(route)"), "Editors need hashtag reuse access");
  for (const route of [
    "/admin/team", "/admin/approvals", "/admin/campaigns", "/admin/competitors",
    "/admin/hashtags", "/admin/schedule-insights", "/admin/catalog/search",
    "/admin/ai/ideas", "/admin/integrations", "/admin/integrations/telegram/test"
  ]) assert.ok(worker.includes(route), "Missing route " + route);
  assert.match(worker, /approval_status && post\.approval_status !== "approved"/);
  assert.match(worker, /COALESCE\(p\.approval_status,'approved'\)='approved'/);
  assert.match(worker, /await sendTelegramMessage\(env,/);
});

test("Growth Hub is part of the existing inline dashboard", () => {
  const html = DASHBOARD_HTML;
  assert.ok(html.includes('id="growthView"'));
  assert.ok(html.includes('id="navGrowth"'));
  assert.ok(html.includes('function loadGrowthWorkspace()'));
  assert.ok(html.includes('api("/admin/session"'));
  assert.ok(html.includes('api("/admin/ai/ideas"'));
  assert.ok(html.includes('api("/admin/ai/caption"'));
  assert.ok(html.includes('id="growthCaptionFormat"'));
  assert.ok(html.includes('id="growthGenerateCaption"'));
  assert.ok(html.includes('api("/admin/approvals/"'));
});

test("migration 0006 stays aligned between Production and Staging", () => {
  const production = readFileSync(new URL("../db/migrations/0006_growth_workspace.sql", import.meta.url), "utf8");
  const staging = readFileSync(new URL("../db/staging-migrations/0006_growth_workspace.sql", import.meta.url), "utf8");
  assert.equal(production, staging);
  for (const table of [
    "social_admin_users", "social_approval_requests", "social_campaigns",
    "social_campaign_posts", "social_competitors", "social_competitor_observations",
    "social_hashtag_sets", "social_post_recycling"
  ]) assert.match(production, new RegExp("CREATE TABLE " + table));
  assert.match(production, /approval_status TEXT NOT NULL DEFAULT 'approved'/);
  assert.match(production, /idx_social_admin_users_active_email/);
  assert.doesNotMatch(production, /\bDROP\s+(TABLE|COLUMN|INDEX)\b/i);
});

test("admin route policy enforces the owner, admin, editor, approver and viewer matrix", () => {
  const id="123e4567-e89b-12d3-a456-426614174000";
  const cases=[
    ["owner","DELETE","/admin/team/"+id,true],
    ["owner","POST","/admin/posts/"+id+"/publish",true],
    ["owner","PUT","/admin/team/"+id,true],
    ["admin","PUT","/admin/team/"+id,false],
    ["editor","PUT","/admin/team/"+id,false],
    ["owner","POST","/admin/grid/trial-reels/sync",true],
    ["admin","POST","/admin/grid/trial-reels/sync",true],
    ["editor","POST","/admin/grid/trial-reels/sync",false],
    ["approver","POST","/admin/grid/trial-reels/sync",false],
    ["viewer","POST","/admin/grid/trial-reels/sync",false],
    ["admin","GET","/admin/team",true],
    ["admin","GET","/admin/health",true],
    ["owner","GET","/admin/health",true],
    ["editor","GET","/admin/health",false],
    ["approver","GET","/admin/health",false],
    ["viewer","GET","/admin/health",false],
    ["viewer","POST","/admin/health",false],
    ["admin","POST","/admin/team",false],
    ["admin","POST","/admin/posts/"+id+"/publish",true],
    ["viewer","GET","/admin/analytics",true],
    ["viewer","POST","/admin/posts",false],
    ["viewer","POST","/admin/approvals/"+id,false],
    ["approver","GET","/admin/approvals",true],
    ["approver","POST","/admin/approvals/"+id,true],
    ["approver","POST","/admin/posts",false],
    ["approver","GET","/admin/team",false],
    ["editor","POST","/admin/posts",true],
    ["editor","PUT","/admin/posts/"+id,true],
    ["editor","POST","/admin/posts/"+id+"/recycle",true],
    ["editor","POST","/admin/competitors/"+id+"/observations",true],
    ["editor","POST","/admin/hashtags/"+id+"/use",true],
    ["editor","POST","/admin/campaigns/"+id+"/posts",true],
    ["editor","POST","/admin/posts/"+id+"/publish",false],
    ["editor","DELETE","/admin/posts/"+id,false],
    ["editor","POST","/admin/approvals/"+id,false],
    ["editor","POST","/admin/team",false],
    ["unknown","GET","/admin/posts",false]
  ];
  for(const [role,method,path,expected] of cases){
    assert.equal(canAccessAdminRoute(role,method,path),expected,role+" "+method+" "+path);
  }
});

test("Grid schedule reordering is available only to owner and admin roles", () => {
  const route="/admin/grid/reorder";
  assert.equal(canAccessAdminRoute("owner","POST",route),true);
  assert.equal(canAccessAdminRoute("admin","POST",route),true);
  assert.equal(canAccessAdminRoute("editor","POST",route),false);
  assert.equal(canAccessAdminRoute("approver","POST",route),false);
  assert.equal(canAccessAdminRoute("viewer","POST",route),false);
  assert.equal(canAccessAdminRoute("viewer","GET",route),true);
});

test("AI translation and saved caption history follow editor/viewer role permissions", () => {
  const id="123e4567-e89b-12d3-a456-426614174000";
  const cases=[
    ["editor","POST","/admin/ai/translate",true],
    ["editor","POST","/admin/ai/captions",true],
    ["editor","PUT","/admin/ai/captions/"+id,true],
    ["editor","DELETE","/admin/ai/captions/"+id,true],
    ["editor","DELETE","/admin/ai/captions/not-a-uuid",false],
    ["approver","GET","/admin/ai/captions",true],
    ["approver","POST","/admin/ai/captions",false],
    ["viewer","GET","/admin/ai/captions",true],
    ["viewer","PUT","/admin/ai/captions/"+id,false],
    ["viewer","DELETE","/admin/ai/captions/"+id,false],
    ["admin","DELETE","/admin/ai/captions/"+id,true],
    ["owner","POST","/admin/ai/translate",true]
  ];
  for(const [role,method,path,expected] of cases){
    assert.equal(canAccessAdminRoute(role,method,path),expected,role+" "+method+" "+path);
  }
});

test("editors can convert Carousel and Story plans only into approval drafts", () => {
  const id = "123e4567-e89b-12d3-a456-426614174000";
  assert.equal(canAccessAdminRoute("editor", "POST", "/admin/planner/" + id + "/convert"), true);
  assert.equal(canAccessAdminRoute("editor", "POST", "/admin/posts/" + id + "/publish"), false);
  assert.equal(canAccessAdminRoute("viewer", "POST", "/admin/planner/" + id + "/convert"), false);
});

test("approval decision claims the pending post before finalizing the request", () => {
  const start=worker.indexOf("async function reviewApproval(request,requestId,env)");
  const end=worker.indexOf("\nasync function listCampaigns",start);
  const review=worker.slice(start,end);
  const postUpdate=review.indexOf("UPDATE social_posts SET approval_status");
  const requestUpdate=review.indexOf("UPDATE social_approval_requests SET status");
  assert.ok(postUpdate>=0&&requestUpdate>postUpdate,"post transition must be claimed before request finalization");
  assert.match(review,/approval_status='pending' AND status IN \('draft','scheduled'\)/);
  assert.match(review,/r\.id=\? AND r\.post_id=social_posts\.id AND r\.status='pending'/);
  assert.match(review,/p\.approval_status=\?/);
  assert.match(review,/result\?\.\[0\]\?\.meta\?\.changes\|\|0\)!==1\|\|Number\(result\?\.\[1\]\?\.meta\?\.changes\|\|0\)!==1/);
});

test("campaign performance aggregates additive post metrics without claiming unique account reach", () => {
  const summary=summarizeCampaignPerformance([
    {externalPostId:"11111111111111111",metrics:{views:100,reach:50,total_interactions:10,likes:7}},
    {externalPostId:"22222222222222222",metrics:{views:200,reach:100,total_interactions:30,likes:12}}
  ]);
  assert.equal(summary.totalPosts,2);
  assert.equal(summary.publishedPosts,2);
  assert.equal(summary.measuredPosts,2);
  assert.equal(summary.metrics.views,300);
  assert.equal(summary.metrics.total_interactions,40);
  assert.equal(summary.metrics.likes,19);
  assert.equal(summary.postReachSum,150);
  assert.equal(summary.engagementRate,26.7);
  assert.equal(summary.reachBasis,"sum_of_post_reach_not_unique_account_reach");
  const empty=summarizeCampaignPerformance([{id:"draft-1",metrics:null}]);
  assert.equal(empty.metrics.views,null);
  assert.equal(empty.postReachSum,null);
  assert.equal(empty.engagementRate,null);
  assert.equal(empty.publishedPosts,0);
});

test("campaign performance endpoint reads linked Instagram targets and labels attribution limits", () => {
  assert.match(worker,/async function getCampaignPerformance\(env\)/);
  assert.ok(worker.includes("/admin/campaigns/performance"));
  assert.ok(worker.includes("t.external_post_id"));
  assert.ok(worker.includes("instagram_graph_insights"));
  assert.ok(worker.includes("Продажи и выручка не атрибутируются."));
  assert.ok(DASHBOARD_HTML.includes("Эффективность по Instagram Insights"));
  assert.ok(DASHBOARD_HTML.includes("/admin/campaigns/performance"));
});

test("post target errors and publish lock tokens are not exposed to read-only staff", () => {
  const raw = "Meta request failed: bearer=private-token internal-host";
  assert.equal(visiblePostTargetError(raw, "owner"), raw);
  assert.equal(visiblePostTargetError(raw, "admin"), raw);
  for (const role of ["editor", "approver", "viewer"]) {
    assert.equal(
      visiblePostTargetError(raw, role),
      "Не удалось выполнить операцию с публикацией. Обратитесь к администратору."
    );
  }
  assert.equal(visiblePostTargetError(null, "viewer"), null);
  assert.doesNotMatch(worker, /t\.publish_lock_token, t\.publish_lock_expires_at/);
});

test("upload cleanup logs never include raw upstream error details", () => {
  assert.match(worker, /console\.error\("Failed to clean up unregistered image upload", id, cleanupError instanceof Error \? cleanupError\.name : "CleanupError"\)/);
  assert.doesNotMatch(worker, /console\.error\([^\n]*cleanupError\);/);
});
