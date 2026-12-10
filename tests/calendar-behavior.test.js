import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

import { DASHBOARD_HTML } from "../dashboard-ui.js";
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
  let depth = 0;
  let state = "code";
  let escaped = false;

  for (let index = open; index < source.length; index++) {
    const char = source[index];
    const next = source[index + 1];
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

function readDashboardScript() {
  const match = DASHBOARD_HTML.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match, "dashboard inline script should exist");
  return match[1];
}
class FakeElement {
  constructor() {
    this.children = [];
    this.className = "";
    this.textContent = "";
    this.title = "";
    this.onclick = null;
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = [...children]; }
}

function calendarHarness({ timeZone = "UTC", posts = [], offset = 0, mode = "month", statusFilter = "all", typeFilter = "all", canManagePost = () => false, connected = false, trialMode = false } = {}) {
  const previousTimeZone = process.env.TZ;
  process.env.TZ = timeZone;
  try {
    class FixedDate extends Date {
      constructor(...args) {
        if (args.length === 0) super("2026-12-31T20:30:00.000Z");
        else super(...args);
      }
    }

    const ids = [
      "calendarGrid", "calendarMonth", "calendarCount", "calendarWeekdays",
      "calendarPrev", "calendarNext", "calendarToday", "calendarStatusFilter", "calendarTypeFilter"
    ];
    const elements = new Map(ids.map(id => [id, new FakeElement()]));
    elements.get("calendarStatusFilter").value = statusFilter;
    elements.get("calendarTypeFilter").value = typeFilter;
    const quickMoveCalls = [];
    const script = readDashboardScript();
    const status = functionSource(script, "function effectivePostStatus(post)");
    const renderer = functionSource(script, "function renderCalendar()");
    const handlerStart = script.indexOf('$("calendarPrev").onclick=');
    const handlerEnd = script.indexOf("function renderHistory()", handlerStart);
    assert.ok(handlerStart >= 0 && handlerEnd > handlerStart, "calendar controls must be wired");
    const handlers = script.slice(handlerStart, handlerEnd);

    const context = {
      $: id => elements.get(id),
      posts,
      calendarOffset: offset,
      calendarViewMode: mode,
      canManagePost,
      connected,
      trialMode,
      quickMoveCalendarPost: post => quickMoveCalls.push(post.id),
      document: { createElement: () => new FakeElement() },
      Date: FixedDate,
      Intl,
      Map,
      Object,
      String,
      Number
    };
    new vm.Script(status + "\n" + renderer + "\n" + handlers + "\nrenderCalendar();", {
      filename: "calendar-behavior-test.js"
    }).runInNewContext(context);

    return {
      elements,
      get offset() { return context.calendarOffset; },
      click(id) {
        const handler = elements.get(id).onclick;
        assert.equal(typeof handler, "function", id + " must have a click handler");
        handler();
      },
      setFilter(id, value) {
        const element = elements.get(id);
        element.value = value;
        assert.equal(typeof element.onchange, "function", id + " must have a change handler");
        element.onchange();
      },
      get month() { return elements.get("calendarMonth").textContent; },
      get count() { return elements.get("calendarCount").textContent; },
      get cells() { return elements.get("calendarGrid").children; },
      get quickMoveCalls() { return quickMoveCalls; }
    };
  } finally {
    if (previousTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimeZone;
  }
}

function eventFor(harness, caption) {
  for (const cell of harness.cells) {
    const event = cell.children.find(child => child.textContent.includes(caption));
    if (event) return { cell, event };
  }
  return null;
}

test("calendar navigation moves across year boundaries and Today resets the month", () => {
  const calendar = calendarHarness();
  assert.match(calendar.month.toLowerCase(), /январ/);
  assert.match(calendar.month, /2027/);
  assert.equal(calendar.cells.length, 42);

  calendar.click("calendarPrev");
  assert.match(calendar.month.toLowerCase(), /декабр/);
  assert.match(calendar.month, /2026/);

  calendar.click("calendarNext");
  assert.match(calendar.month.toLowerCase(), /январ/);
  assert.match(calendar.month, /2027/);

  calendar.click("calendarNext");
  assert.match(calendar.month.toLowerCase(), /феврал/);
  assert.match(calendar.month, /2027/);

  calendar.click("calendarToday");
  assert.equal(calendar.offset, 0);
  assert.match(calendar.month.toLowerCase(), /январ/);
  assert.equal(calendar.cells.length, 42);
});

test("draft and scheduled posts use the post status when target status is pending", () => {
  const posts = [
    {
      id: "draft-1", caption: "draft-post", post_type: "image",
      status: "draft", target_status: "pending",
      created_at: "2026-12-28T08:00:00.000Z"
    },
    {
      id: "scheduled-1", caption: "scheduled-post", post_type: "reel",
      status: "scheduled", target_status: "pending",
      scheduled_at: "2026-12-29T08:00:00.000Z",
      created_at: "2026-12-28T08:00:00.000Z"
    }
  ];
  const calendar = calendarHarness({ posts, offset: -1 });

  const draft = eventFor(calendar, "draft-post");
  assert.ok(draft);
  assert.match(draft.event.className, /draft/);
  assert.equal(draft.cell.children[0].textContent, "28");

  const scheduled = eventFor(calendar, "scheduled-post");
  assert.ok(scheduled);
  assert.match(scheduled.event.className, /scheduled/);
  assert.equal(scheduled.cell.children[0].textContent, "29");
});

test("published posts are placed on the actual publish date, not the former scheduled date", () => {
  const post = {
    id: "published-1", caption: "published-post", post_type: "image",
    status: "published", target_status: "published",
    scheduled_at: "2027-01-01T00:00:00.000Z",
    published_at: "2026-12-27T08:00:00.000Z",
    created_at: "2026-12-20T08:00:00.000Z"
  };
  const calendar = calendarHarness({ posts: [post], offset: -1 });

  const published = eventFor(calendar, "published-post");
  assert.ok(published);
  assert.match(published.event.className, /published/);
  assert.equal(published.cell.children[0].textContent, "27");
  assert.equal(calendar.count, "1 материалов в этом месяце");
});

test("calendar shows only three events per day and counts the overflow", () => {
  const posts = Array.from({ length: 4 }, (_, index) => ({
    id: "draft-" + index,
    caption: "draft-" + index,
    post_type: "image",
    status: "draft",
    target_status: "pending",
    created_at: "2026-12-27T08:00:00.000Z"
  }));
  const calendar = calendarHarness({ posts, offset: -1 });
  const day = calendar.cells.find(cell => cell.children[0]?.textContent === "27" &&
    cell.children.some(child => child.textContent === "▧ Фото · draft-0"));

  assert.ok(day);
  assert.equal(day.children.filter(child => child.className.includes("calendar-event")).length, 3);
  assert.equal(day.children.at(-1).textContent, "+ ещё 1");
  assert.equal(calendar.count, "4 материалов в этом месяце");
});

test("calendar status resolution preserves exceptional target states", () => {
  const posts = [
    ["failed", "failed", "failed-post"],
    ["publishing", "publishing", "publishing-post"],
    ["publish_unknown", "publish_unknown", "review-post"]
  ].map(([status, target_status, caption]) => ({
    id: caption, caption, post_type: "image", status,
    target_status, scheduled_at: "2027-01-01T00:00:00.000Z"
  }));
  const calendar = calendarHarness({ posts });
  assert.match(eventFor(calendar, "failed-post").event.className, /failed/);
  assert.match(eventFor(calendar, "publishing-post").event.className, /publishing/);
  assert.match(eventFor(calendar, "review-post").event.className, /unknown/);
});

test("week view renders seven days with 24 Tashkent time slots", () => {
  const posts = [{
    id: "week-reel", caption: "week-view-reel", post_type: "reel",
    status: "scheduled", target_status: "pending",
    scheduled_at: "2027-01-02T07:00:00.000Z",
    created_at: "2026-12-31T08:00:00.000Z"
  }];
  const calendar = calendarHarness({ posts, mode: "week" });
  assert.match(calendar.month, /янв/);
  assert.match(calendar.count, /1 материалов за неделю/);
  assert.equal(calendar.cells.length, 200);
  assert.equal(calendar.elements.get("calendarWeekdays").hidden, true);
  const event = calendar.cells.flatMap(slot => slot.children).find(child =>
    child.textContent.includes("week-view-reel")
  );
  assert.ok(event);
  assert.match(event.className, /calendar-time-event/);
});

test("day view renders a single 24-hour timeline", () => {
  const posts = [{
    id: "day-photo", caption: "day-view-photo", post_type: "image",
    status: "draft", target_status: "pending",
    created_at: "2027-01-01T08:00:00.000Z"
  }];
  const calendar = calendarHarness({ posts, mode: "day" });
  assert.match(calendar.month.toLowerCase(), /пятниц/);
  assert.match(calendar.count, /1 материалов за день/);
  assert.equal(calendar.cells.length, 50);
  assert.equal(calendar.elements.get("calendarWeekdays").hidden, true);
  const event = calendar.cells.flatMap(slot => slot.children).find(child =>
    child.textContent.includes("day-view-photo")
  );
  assert.ok(event);
  assert.match(event.className, /calendar-time-event/);
});

test("calendar date conversion and demo drag-and-drop use Tashkent UTC+5", async () => {
  const script = readDashboardScript();
  const converter = functionSource(script, "function calendarTashkentIso(");
  const safeGuard = functionSource(script, "function canManagePost(");
  const active = functionSource(script, "function activePosts()");
  const move = functionSource(script, "async function calendarMovePost(");
  const context = {
    Date,
    Intl,
    Number,
    String,
    Set,
    demoPosts: [{
      id: "demo-drag",
      caption: "demo-drag-caption",
      post_type: "reel",
      status: "scheduled",
      target_status: "pending",
      scheduled_at: "2027-01-02T07:00:00.000Z",
      created_at: "2027-01-01T08:00:00.000Z",
      isDemo: true
    }],
    posts: [],
    trialMode: true,
    calendarMoveIds: new Set(),
    renderStats() {},
    renderHistory() {},
    renderCalendar() {},
    notify() {},
    say() {}
  };
  new vm.Script(
    converter + "\n" + safeGuard + "\n" + active +
    "\nconst calendarMoveIds = new Set();" + "\n" + move
  ).runInNewContext(context);
  const iso = vm.runInNewContext(
    "calendarTashkentIso('2027-01-03',14,30)", context
  );
  assert.equal(iso, "2027-01-03T09:30:00.000Z");
  await vm.runInNewContext(
    "calendarMovePost('demo-drag','2027-01-03',14)", context
  );
  assert.equal(context.demoPosts[0].scheduled_at, "2027-01-03T09:00:00.000Z");
  assert.equal(context.demoPosts[0].status, "scheduled");
});

test("calendar filters by status and content type without mutating source posts", () => {
  const posts = [
    {
      id: "draft-image", caption: "draft-image", post_type: "image",
      status: "draft", target_status: "pending",
      created_at: "2026-12-29T08:00:00.000Z"
    },
    {
      id: "scheduled-reel", caption: "scheduled-reel", post_type: "reel",
      status: "scheduled", target_status: "pending",
      scheduled_at: "2026-12-29T09:00:00.000Z",
      created_at: "2026-12-28T08:00:00.000Z"
    }
  ];
  const calendar = calendarHarness({ posts, offset: -1 });
  assert.ok(eventFor(calendar, "draft-image"));
  assert.ok(eventFor(calendar, "scheduled-reel"));

  calendar.setFilter("calendarStatusFilter", "scheduled");
  assert.equal(eventFor(calendar, "draft-image"), null);
  assert.ok(eventFor(calendar, "scheduled-reel"));

  calendar.setFilter("calendarTypeFilter", "image");
  assert.equal(eventFor(calendar, "scheduled-reel"), null);
  assert.equal(calendar.count, "0 материалов в этом месяце");
  assert.equal(posts.length, 2);
});

test("calendar highlights days that contain scheduled posts in the same time slot", () => {
  const posts = ["a", "b"].map(id => ({
    id, caption: "collision-" + id, post_type: "image",
    status: "scheduled", target_status: "pending",
    scheduled_at: "2026-12-29T09:10:00.000Z",
    created_at: "2026-12-28T08:00:00.000Z"
  }));
  const calendar = calendarHarness({ posts, offset: -1 });
  assert.ok(calendar.cells.some(cell => cell.className.includes("has-conflict")));
});

test("mobile calendar renders a quick reschedule action only for safely editable stored media", () => {
  const posts = [
    {
      id: "scheduled-touch", caption: "scheduled-touch", post_type: "image",
      status: "scheduled", target_status: "pending", media_id: "media-touch",
      scheduled_at: "2026-12-29T08:00:00.000Z",
      created_at: "2026-12-28T08:00:00.000Z"
    },
    {
      id: "publishing-touch", caption: "publishing-touch", post_type: "image",
      status: "publishing", target_status: "publishing", media_id: "media-live",
      scheduled_at: "2026-12-29T08:30:00.000Z",
      created_at: "2026-12-28T08:00:00.000Z"
    }
  ];
  const calendar = calendarHarness({
    posts, offset: -1, connected: true,
    canManagePost: post => ["draft", "scheduled"].includes(post.status)
  });
  const scheduled = eventFor(calendar, "scheduled-touch");
  assert.ok(scheduled);
  const quick = scheduled.cell.children.find(child => child.className === "calendar-quick-move");
  assert.ok(quick, "editable media should expose a touch-friendly reschedule action");
  quick.onclick({ preventDefault() {}, stopPropagation() {} });
  assert.deepEqual(calendar.quickMoveCalls, ["scheduled-touch"]);

  const publishing = eventFor(calendar, "publishing-touch");
  assert.ok(publishing);
  assert.equal(publishing.cell.children.some(child => child.className === "calendar-quick-move"), false);
});

test("calendar date/time helper formats instants in Asia/Tashkent", () => {
  const script = readDashboardScript();
  const helper = functionSource(script, "function calendarTashkentParts(value)");
  const context = { Date, Intl, Number, Object };
  new vm.Script(helper + "\nresult=calendarTashkentParts(value);").runInNewContext({
    ...context,
    value: "2026-12-10T10:23:00.000Z",
    result: null
  });
  const resultContext = {
    Date, Intl, Number, Object,
    value: "2026-12-10T10:23:00.000Z",
    result: null
  };
  new vm.Script(helper + "\nresult=calendarTashkentParts(value);").runInNewContext(resultContext);
  assert.deepEqual(JSON.parse(JSON.stringify(resultContext.result)), {
    date: "2026-12-10", time: "15:23"
  });
});
