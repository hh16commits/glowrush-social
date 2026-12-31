import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  normalizePostMediaIds,
  validatePostMediaAssets,
  buildCarouselChildPayload,
  buildCarouselParentPayload,
  buildStoryContainerPayload,
  expectedInstagramMediaType,
  normalizeCarouselContainerState,
  isValidInstagramMediaId,
  resolveInstagramAccountId,
  normalizeInstagramTrialReelPermalink
} from "../publishing-engine.js";

const id = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const workerSource=readFileSync(new URL("../worker.js",import.meta.url),"utf8");

test("POST Graph API errors use the shared safe normalizer and preserve fbtrace diagnostics", () => {
  const start=workerSource.indexOf("async function graphPost(path, token, params)");
  const end=workerSource.indexOf("\n}\n\nasync function listTeamMembers",start);
  const graphPost=workerSource.slice(start,end);
  assert.match(graphPost,/normalizeMetaGraphError\(data\.error\|\|\{\}\)/);
  assert.match(graphPost,/formatMetaGraphError\(metaError\)/);
  assert.match(graphPost,/error\.metaError=metaError/);
  const publisherStart=workerSource.indexOf("async function publishDraft(postId, env)");
  const publisherEnd=workerSource.indexOf("async function cleanupStaleUploads",publisherStart);
  const publisher=workerSource.slice(publisherStart,publisherEnd);
  assert.match(publisher,/error\?\.metaError[\s\S]*?JSON\.stringify\(\{message,metaError:error\.metaError\}\)/);
});

test("normalizes supported post media selections and enforces carousel limits", () => {
  assert.deepEqual(normalizePostMediaIds("carousel", [id(1), id(2)]), { ok: true, mediaIds: [id(1), id(2)] });
  assert.equal(normalizePostMediaIds("carousel", [id(1)]).error, "carousel_media_count_invalid");
  assert.equal(normalizePostMediaIds("carousel", Array.from({length:11}, (_,i)=>id(i+1))).error, "carousel_media_count_invalid");
  assert.equal(normalizePostMediaIds("story", [id(1), id(2)]).error, "media_count_invalid");
  assert.equal(normalizePostMediaIds("carousel", [id(1), id(1)]).error, "duplicate_media_id");
  assert.equal(normalizePostMediaIds("text", [id(1)]).error, "invalid_post_type");
});

test("validates image, reel, carousel and story media without accepting unsupported MIME types", () => {
  assert.equal(validatePostMediaAssets("image", [{mime_type:"image/jpeg"}]).ok, true);
  assert.equal(validatePostMediaAssets("image", [{mime_type:"image/png"}]).error, "jpeg_required");
  assert.equal(validatePostMediaAssets("reel", [{mime_type:"video/mp4"}]).ok, true);
  assert.equal(validatePostMediaAssets("carousel", [{mime_type:"image/jpeg"},{mime_type:"video/mp4"}]).ok, true);
  assert.equal(validatePostMediaAssets("carousel", [{mime_type:"image/png"},{mime_type:"video/mp4"}]).error, "carousel_media_type_unsupported");
  assert.equal(validatePostMediaAssets("story", [{mime_type:"video/quicktime"}]).ok, true);
});

test("builds the correct Carousel child and parent container payloads", () => {
  assert.deepEqual(buildCarouselChildPayload({mime_type:"image/jpeg"}, "https://cdn.test/a.jpg"), {
    image_url:"https://cdn.test/a.jpg", is_carousel_item:true
  });
  assert.deepEqual(buildCarouselChildPayload({mime_type:"video/mp4"}, "https://cdn.test/a.mp4"), {
    video_url:"https://cdn.test/a.mp4", media_type:"VIDEO", is_carousel_item:true
  });
  assert.deepEqual(buildCarouselParentPayload("GlowRush", ["12345678901","12345678902"]), {
    media_type:"CAROUSEL", children:"12345678901,12345678902", caption:"GlowRush"
  });
  assert.throws(() => buildCarouselParentPayload("", ["12345"]), /carousel_children_invalid/);
});

test("builds Story containers with the current Meta caption behavior", () => {
  assert.deepEqual(buildStoryContainerPayload({mime_type:"image/jpeg"}, "https://cdn.test/story.jpg", "GlowRush"), {
    media_type:"STORIES", image_url:"https://cdn.test/story.jpg", caption:"GlowRush"
  });
  assert.deepEqual(buildStoryContainerPayload({mime_type:"video/mp4"}, "https://cdn.test/story.mp4", "GlowRush"), {
    media_type:"STORIES", video_url:"https://cdn.test/story.mp4", caption:"GlowRush"
  });
  assert.deepEqual(buildStoryContainerPayload({mime_type:"image/jpeg"}, "https://cdn.test/story.jpg", ""), {
    media_type:"STORIES", image_url:"https://cdn.test/story.jpg"
  });
});

test("accepts real numeric Instagram media IDs for manual reconciliation", () => {
  assert.equal(isValidInstagramMediaId("17841473206961066"), true);
  assert.equal(isValidInstagramMediaId("12345"), true);
  assert.equal(isValidInstagramMediaId("9".repeat(30)), true);
  assert.equal(isValidInstagramMediaId("1234"), false);
  assert.equal(isValidInstagramMediaId("9".repeat(31)), false);
  assert.equal(isValidInstagramMediaId("1784147320696106x"), false);
  assert.equal(isValidInstagramMediaId(""), false);
  assert.equal(isValidInstagramMediaId(null), false);
  assert.match(workerSource, /if\(!isValidInstagramMediaId\(mediaId\)\)/);
});

test("maps Graph API media types correctly for reconciliation", () => {
  assert.equal(expectedInstagramMediaType("image","image/jpeg"), "IMAGE");
  assert.equal(expectedInstagramMediaType("reel","video/mp4"), "VIDEO");
  assert.equal(expectedInstagramMediaType("carousel","image/jpeg"), "CAROUSEL_ALBUM");
  assert.equal(expectedInstagramMediaType("story","video/mp4"), "VIDEO");
});

test("persists ordered carousel children and refuses to reuse state for changed media", () => {
  const ids = [id(1), id(2)];
  const fresh = normalizeCarouselContainerState(null, ids);
  assert.equal(fresh.ok, true);
  fresh.state.childContainers[ids[0]] = "12345678901";
  const resumed = normalizeCarouselContainerState(JSON.stringify(fresh.state), ids);
  assert.equal(resumed.ok, true);
  assert.equal(resumed.state.childContainers[ids[0]], "12345678901");
  assert.equal(normalizeCarouselContainerState(JSON.stringify(fresh.state), [ids[2] || id(3), ids[1]]).error, "publish_media_state_invalid");
  assert.equal(normalizeCarouselContainerState("{broken", ids).error, "publish_media_state_invalid");
});

const mainMigration = readFileSync(new URL("../db/migrations/0009_carousel_stories_publishing.sql", import.meta.url), "utf8");

const stagingMigration = readFileSync(new URL("../db/staging-migrations/0009_carousel_stories_publishing.sql", import.meta.url), "utf8");

test("Worker connects Carousel and Story container helpers to the shared publisher", () => {
  assert.match(workerSource, /buildCarouselChildPayload\(asset,mediaUrl\(asset\)\)/);
  assert.match(workerSource, /buildCarouselParentPayload\(post\.caption,mediaIds\.map/);
  assert.match(workerSource, /buildStoryContainerPayload\(assets\[0\],mediaUrl\(assets\[0\]\),post.caption\)/);
  assert.match(workerSource, /publish_media_state_json/);
  assert.match(workerSource, /\/stories\?fields=id,caption,media_type,timestamp,permalink/);
});

test("planner conversion is linked once and immediate publication requires role and confirmation", () => {
  assert.match(workerSource, /social_planner_post_links/);
  assert.match(workerSource, /input\.confirmed!==true/);
  assert.match(workerSource, /publish_permission_required/);
  assert.match(workerSource, /planner_item_already_converted/);
});

test("planner conversion validates the exact ordered snapshot and prevents post-link edits or deletes", () => {
  assert.match(workerSource, /const snapshotSql=/);
  assert.match(workerSource, /json_group_array\(media_id\)/);
  assert.match(workerSource, /NOT EXISTS\(SELECT 1 FROM social_planner_post_links WHERE planner_item_id=\?\)/);
  assert.match(workerSource, /DELETE FROM social_post_targets WHERE id=\? AND post_id=\?/);
  assert.match(workerSource, /planner_item_already_converted/);
});

test("Carousel and Stories publishing migration is additive and mirrored to staging", () => {
  assert.match(mainMigration, /ALTER TABLE social_post_targets ADD COLUMN publish_media_state_json TEXT/);
  assert.match(mainMigration, /CREATE TABLE social_planner_post_links/);
  assert.equal(stagingMigration, mainMigration);
});

test("planner status distinguishes approval, schedule, published and ambiguous outcomes", () => {
  const start=workerSource.indexOf("async function listPlannerItems(env)");
  const end=workerSource.indexOf("async function createPlannerItem",start);
  const list=workerSource.slice(start,end);
  assert.match(list,/p\.approval_status AS publication_approval_status/);
  assert.match(list,/targetStatus:row\.publication_target_status/);
  assert.match(list,/approvalStatus:row\.publication_approval_status/);
  const dashboardSource=readFileSync(new URL("../dashboard-ui.js",import.meta.url),"utf8");
  assert.ok(dashboardSource.includes(String.raw`approvalStatus===\"pending\"`));
  assert.ok(dashboardSource.includes(String.raw`publicationStatus===\"scheduled\"`));
  assert.ok(dashboardSource.includes(String.raw`targetStatus===\"publish_unknown\"`));
});

test("Trial Reels is persisted, validated and sent to Meta only when explicitly enabled", () => {
  assert.match(workerSource,/input\.isTrialReel===true/);
  assert.match(workerSource,/trialGraduationStrategy=String\(input\.trialGraduationStrategy\|\|"MANUAL"\)\.toUpperCase\(\)/);
  assert.match(workerSource,/trial_params:JSON\.stringify\(\{graduation_strategy:post\.trial_strategy/);
  assert.match(workerSource,/post\.trial_strategy&&post\.trial_strategy!==\"none\"\?\{\}:\{share_to_feed:true\}/);
  assert.match(workerSource,/p\.trial_strategy/);
});

test("publisher only marks the parent post published after winning the target-state compare-and-set", () => {
  const start=workerSource.indexOf("async function publishDraft(postId, env)");
  const end=workerSource.indexOf("async function cleanupStaleUploads",start);
  const publisher=workerSource.slice(start,end);
  assert.match(publisher,/UPDATE social_post_targets SET external_post_id=\?,status='published'[\s\S]*?status='publish_unknown' AND external_post_id IS NULL/);
  assert.match(publisher,/if\(Number\(markPublished\.meta\?\.changes\|\|0\)!==1\)[\s\S]*?Manual reconciliation is required/);
  const cas=publisher.indexOf("if(Number(markPublished.meta?.changes||0)!==1)");
  const parentSuccess=publisher.indexOf("UPDATE social_posts SET status='published',published_at=CURRENT_TIMESTAMP",cas);
  assert.ok(cas>=0&&parentSuccess>cas,"parent success transition must follow the target compare-and-set");
});



test("publisher repairs a published parent post when retrying an already-published target", () => {
  const start=workerSource.indexOf("async function publishDraft(postId, env)");
  const end=workerSource.indexOf("async function cleanupStaleUploads",start);
  const publisher=workerSource.slice(start,end);
  const alreadyPublished=publisher.indexOf('if (post.target_status === "published" || post.external_post_id)');
  const repair=publisher.indexOf("UPDATE social_posts SET status='published',published_at=COALESCE(published_at,?),updated_at=CURRENT_TIMESTAMP");
  const response=publisher.indexOf("alreadyPublished:true",alreadyPublished);
  assert.ok(alreadyPublished>=0&&repair>alreadyPublished&&response>repair,
    "retry must repair the parent post before returning alreadyPublished");
  assert.match(publisher,/t\.published_at AS target_published_at/);
});


test("stale publisher failures cannot overwrite a newer publishing attempt", () => {
  const start=workerSource.indexOf("async function publishDraft(postId, env)");
  const end=workerSource.indexOf("async function cleanupStaleUploads",start);
  const publisher=workerSource.slice(start,end);
  assert.match(publisher,/const markFailed=await env\.DB\.prepare\([\s\S]*?status='failed'[\s\S]*?WHERE id=\? AND publish_lock_token=\? AND status='publishing'/);
  assert.match(publisher,/if\(Number\(markFailed\.meta\?\.changes\|\|0\)!==1\)[\s\S]*?publish_lock_lost/);
  const parentFailure=publisher.indexOf("UPDATE social_posts SET status='failed'");
  assert.ok(parentFailure>publisher.indexOf("if(Number(markFailed.meta?.changes||0)!==1)"));
  assert.match(publisher,/AND NOT EXISTS\(SELECT 1 FROM social_post_targets WHERE post_id=\? AND status IN \('publishing','published','publish_unknown'\)\)/);
});

test("publisher processing retries preserve the same container and release only their own lock", () => {
  const start=workerSource.indexOf("async function publishDraft(postId, env)");
  const end=workerSource.indexOf("async function cleanupStaleUploads",start);
  const publisher=workerSource.slice(start,end);
  assert.match(publisher,/publish_lock_expires_at=datetime\('now','\+5 minutes'\)/);
  assert.match(publisher,/UPDATE social_post_targets SET container_id=\? WHERE id=\? AND publish_lock_token=\? AND status='publishing'/);
  assert.match(publisher,/outcome="processing";[\s\S]*?containerId,[\s\S]*?Check again in about 15 seconds; the existing container will be reused/);
  assert.match(publisher,/UPDATE social_post_targets SET publish_lock_token=NULL,publish_lock_expires_at=NULL WHERE id=\? AND publish_lock_token=\?/);
});

test("scheduled publishing skips ambiguous outcomes and processes at most one due post per Cron run", () => {
  const start=workerSource.indexOf("async function runScheduled(env)");
  const end=workerSource.indexOf("\n}\n\nexport default",start);
  const cron=workerSource.slice(start,end);
  assert.match(cron,/p\.status IN \('scheduled','publishing'\)/);
  assert.match(cron,/t\.external_post_id IS NULL/);
  assert.match(cron,/t\.status IN \('pending','failed','publishing'\)/);
  assert.match(cron,/t\.publish_lock_expires_at IS NULL OR datetime\(t\.publish_lock_expires_at\) <= datetime\('now'\)/);
  assert.doesNotMatch(cron,/t\.status != 'publish_unknown'/);
  assert.match(cron,/ORDER BY p\.scheduled_at ASC LIMIT 1/);
  assert.match(cron,/One post per Cron invocation/);
  assert.match(cron,/return result/);
});


test("default Instagram account ID matches the verified Glowrush.uz Business account", () => {
  assert.equal(resolveInstagramAccountId({}), "17841473206961066");
  assert.equal(resolveInstagramAccountId({DEPLOYMENT_ENV:"staging"}), null);
  assert.equal(resolveInstagramAccountId({INSTAGRAM_ACCOUNT_ID:"17841499999999999"}), "17841499999999999");
});


test("Instagram Trial Reel permalink import accepts only direct secure reel URLs and strips tracking query strings", () => {
  assert.deepEqual(
    normalizeInstagramTrialReelPermalink("https://www.instagram.com/reel/AbC123_xYz/?igsh=tracking"),
    {ok:true,shortcode:"AbC123_xYz",permalink:"https://www.instagram.com/reel/AbC123_xYz/"}
  );
  assert.deepEqual(
    normalizeInstagramTrialReelPermalink("https://instagram.com/reel/AbC123_xYz/"),
    {ok:true,shortcode:"AbC123_xYz",permalink:"https://www.instagram.com/reel/AbC123_xYz/"}
  );
  for(const invalid of [
    "http://www.instagram.com/reel/AbC123_xYz/",
    "https://evil.example/reel/AbC123_xYz/",
    "https://www.instagram.com/p/AbC123_xYz/",
    "https://www.instagram.com/reels/AbC123_xYz/",
    "https://www.instagram.com.evil.example/reel/AbC123_xYz/",
    "https://user:pass@www.instagram.com/reel/AbC123_xYz/",
    "javascript:alert(1)",
    "not a url"
  ]){
    assert.equal(normalizeInstagramTrialReelPermalink(invalid).ok,false,invalid);
  }
});

test("publisher checks one Instagram container status per request and returns a retry delay", () => {
  const start=workerSource.indexOf("async function publishDraft(postId, env)");
  const end=workerSource.indexOf("async function cleanupStaleUploads",start);
  const publisher=workerSource.slice(start,end);
  const statusStart=publisher.indexOf("const status=await graphGet");
  const statusEnd=publisher.indexOf("// Persist the ambiguous state BEFORE calling media_publish",statusStart);
  const statusCheck=publisher.slice(statusStart,statusEnd);
  assert.ok(statusStart>=0&&statusEnd>statusStart);
  assert.doesNotMatch(statusCheck,/for\s*\(/);
  assert.match(statusCheck,/retryAfterMs:15000/);
  assert.match(publisher,/containerId=post\.container_id/);
});

test("dashboard handles network failures, recovers publish state and exposes safe resume", () => {
  const dashboardSource=readFileSync(new URL("../dashboard-ui.js",import.meta.url),"utf8");
  assert.match(dashboardSource,/error\.code=\\"network_error\\"/);
  assert.match(dashboardSource,/async function readPublishState/);
  assert.match(dashboardSource,/publish_unknown/);
  assert.match(dashboardSource,/Продолжить проверку/);
  assert.match(dashboardSource,/retryAfterMs/);
});

test("expired or failed single-media containers are cleared before a retry", () => {
  const start=workerSource.indexOf("async function publishDraft(postId, env)");
  const end=workerSource.indexOf("async function cleanupStaleUploads",start);
  const publisher=workerSource.slice(start,end);
  const statusStart=publisher.indexOf('if(status?.status_code==="ERROR"||status?.status_code==="EXPIRED")');
  const statusEnd=publisher.indexOf('throw new Error("Meta media container status:',statusStart);
  const failureBranch=publisher.slice(statusStart,statusEnd);
  assert.ok(statusStart>=0&&statusEnd>statusStart);
  assert.match(failureBranch,/await clearMultiContainers\(\);/);
  assert.doesNotMatch(failureBranch,/if\(isMultiContainer\)/);
  assert.match(publisher,/const clearMultiContainers=async\(\)=>\{[\s\S]*?SET container_id=NULL,publish_media_state_json=NULL/);
});


test("scheduled publishing skips a due post while another attempt still owns its target lock", () => {
  const start=workerSource.indexOf("async function runScheduled(env)");
  const end=workerSource.indexOf("\\n}\\n\\nexport default",start);
  const cron=workerSource.slice(start,end);
  const eligibility=cron.slice(cron.indexOf("const due ="),cron.indexOf(").bind(accountId)"));
  assert.match(eligibility,/t\\.external_post_id IS NULL/);
  assert.match(eligibility,/t\\.status IN \\('pending','failed','publishing'\\)/);
  assert.match(eligibility,/t\\.publish_lock_expires_at IS NULL OR datetime\\(t\\.publish_lock_expires_at\\) <= datetime\\('now'\\)/);
  assert.ok(eligibility.indexOf("publish_lock_expires_at") < eligibility.indexOf("ORDER BY"),
    "active locks must be excluded before selecting the oldest due post");
});
