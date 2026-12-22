import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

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

const fn = functionSource(worker, "function normalizePlannerRequest(input)");
const context = { Date, Set, Number, String };
new vm.Script(fn, { filename: "planner-validation.js" }).runInNewContext(context);
const normalize = input => vm.runInNewContext(
  "normalizePlannerRequest(" + JSON.stringify(input) + ")", context
);
const idA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const idB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const idC = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

test("Carousel planner accepts 2–10 unique media IDs and preserves their order", () => {
  const result = normalize({
    itemType: "carousel", title: "  Summer routine  ",
    caption: "A clear product overview",
    mediaIds: [idB, idA, idC]
  });
  assert.equal(result.ok, true);
  assert.equal(result.value.itemType, "carousel");
  assert.equal(result.value.title, "Summer routine");
  assert.deepEqual(JSON.parse(JSON.stringify(result.value.mediaIds)), [idB, idA, idC]);
  assert.equal(result.value.status, "draft");
  assert.equal(result.value.plannedAt, null);
});

test("Carousel planner rejects fewer than 2, more than 10, and duplicate IDs", () => {
  assert.equal(normalize({itemType:"carousel",title:"Slides",mediaIds:[idA]}).error,"carousel_media_count_invalid");
  assert.equal(normalize({itemType:"carousel",title:"Slides",mediaIds:Array.from({length:11},(_,i)=>"a".repeat(8)+"-aaaa-4aaa-8aaa-"+String(i).padStart(12,"0"))}).error,"carousel_media_count_invalid");
  assert.equal(normalize({itemType:"carousel",title:"Slides",mediaIds:[idA,idA]}).error,"carousel_media_count_invalid");
});

test("Story planner requires exactly one supported media reference", () => {
  assert.equal(normalize({itemType:"story",title:"Story",mediaIds:[]}).error,"story_media_count_invalid");
  assert.equal(normalize({itemType:"story",title:"Story",mediaIds:[idA,idB]}).error,"story_media_count_invalid");
  const result=normalize({itemType:"story",title:"Story",mediaIds:[idA],plannedAt:"2099-01-01T12:00:00.000Z"});
  assert.equal(result.ok,true);
  assert.equal(result.value.status,"planned");
  assert.equal(result.value.plannedAt,"2099-01-01T12:00:00.000Z");
});

test("Planner validates title, caption, media IDs and schedule time", () => {
  assert.equal(normalize(null).error,"invalid_planner_input");
  assert.equal(normalize({itemType:"photo",title:"No",mediaIds:[idA,idB]}).error,"invalid_planner_type");
  assert.equal(normalize({itemType:"carousel",title:"",mediaIds:[idA,idB]}).error,"invalid_planner_title");
  assert.equal(normalize({itemType:"carousel",title:"x".repeat(121),mediaIds:[idA,idB]}).error,"invalid_planner_title");
  assert.equal(normalize({itemType:"carousel",title:"Caption",caption:"x".repeat(2201),mediaIds:[idA,idB]}).error,"planner_caption_too_long");
  assert.equal(normalize({itemType:"story",title:"Story",mediaIds:["not-a-uuid"]}).error,"invalid_media_id");
  assert.equal(normalize({itemType:"story",title:"Story",mediaIds:[idA],plannedAt:"not-a-date"}).error,"invalid_planned_at");
  assert.equal(normalize({itemType:"story",title:"Story",mediaIds:[idA],plannedAt:"2000-01-01T00:00:00.000Z"}).error,"planned_at_must_be_at_least_1_minute_in_future");
});

test("Carousel and Stories planner is separate from the automatic Instagram publisher", () => {
  const publisherStart=worker.indexOf("async function publishDraft(postId, env)");
  const publisherEnd=worker.indexOf("async function cleanupStaleUploads",publisherStart);
  const publisher=worker.slice(publisherStart,publisherEnd);
  const schedulerStart=worker.indexOf("async function runScheduled(env)");
  const schedulerEnd=worker.indexOf("\n}\n\nexport default",schedulerStart);
  const scheduler=worker.slice(schedulerStart,schedulerEnd);
  assert.ok(publisherStart>=0&&publisherEnd>publisherStart);
  assert.ok(schedulerStart>=0&&schedulerEnd>schedulerStart);
  assert.doesNotMatch(publisher,/social_planner_items|social_planner_media/);
  assert.doesNotMatch(scheduler,/social_planner_items|social_planner_media/);
  assert.match(worker,/url\.pathname === "\/admin\/planner"/);
});
