import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function extractQuotedString(source, start) {
  if (source[start] !== '"') throw new Error("Expected a double-quoted DASHBOARD_HTML literal");
  let escaped = false;
  for (let index = start + 1; index < source.length; index++) {
    const char = source[index];
    if (escaped) escaped = false;
    else if (char === "\\") escaped = true;
    else if (char === '"') return source.slice(start, index + 1);
  }
  throw new Error("Unterminated DASHBOARD_HTML literal");
}

function findFunctionEnd(source, openBrace) {
  let depth = 0;
  let state = "code";
  let escaped = false;

  for (let index = openBrace; index < source.length; index++) {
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
    if (state === "line-comment") {
      if (char === "\n") state = "code";
      continue;
    }
    if (state === "block-comment") {
      if (char === "*" && next === "/") { state = "code"; index++; }
      continue;
    }
    if (char === "/" && next === "/") { state = "line-comment"; index++; continue; }
    if (char === "/" && next === "*") { state = "block-comment"; index++; continue; }
    if (char === "'") { state = "single"; continue; }
    if (char === '"') { state = "double"; continue; }
    if (char === "`") { state = "template"; continue; }
    if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return index + 1;
  }
  throw new Error("Unbalanced function body");
}

function dashboardScript() {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  const marker = "const DASHBOARD_HTML = ";
  const assignment = worker.indexOf(marker);
  assert.notEqual(assignment, -1, "DASHBOARD_HTML must exist");
  const start = assignment + marker.length;
  const html = new vm.Script(extractQuotedString(worker, start)).runInNewContext();
  const match = html.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match, "dashboard inline script must exist");
  return match[1];
}

function calendarFunction() {
  const script = dashboardScript();
  const marker = "function renderCalendar()";
  const start = script.indexOf(marker);
  assert.notEqual(start, -1, "renderCalendar must exist");
  const open = script.indexOf("{", start);
  return script.slice(start, findFunctionEnd(script, open));
}

function statusFunction() {
  const script = dashboardScript();
  const marker = "function effectivePostStatus(post)";
  const start = script.indexOf(marker);
  assert.notEqual(start, -1, "effectivePostStatus must exist");
  const open = script.indexOf("{", start);
  return script.slice(start, findFunctionEnd(script, open));
}

class FakeElement {
  constructor() {
    this.children = [];
    this.className = "";
    this.textContent = "";
    this.title = "";
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = [...children]; }
}

function renderCalendarAt(timeZone, posts = []) {
  const previousTimeZone = process.env.TZ;
  process.env.TZ = timeZone;
  try {
    const RealDate = Date;
    class FixedDate extends RealDate {
      constructor(...args) {
        if (args.length === 0) super("2026-12-31T20:30:00.000Z");
        else super(...args);
      }
    }

    const elements = new Map([
      ["calendarGrid", new FakeElement()],
      ["calendarMonth", new FakeElement()],
      ["calendarCount", new FakeElement()]
    ]);
    const context = {
      $: id => elements.get(id),
      posts,
      calendarOffset: 0,
      document: { createElement: () => new FakeElement() },
      Date: FixedDate,
      Intl,
      Map,
      Object,
      String,
      Number
    };
    new vm.Script(statusFunction() + "\n" + calendarFunction() + "\nrenderCalendar();", {
      filename: "dashboard-calendar-test.js"
    }).runInNewContext(context);
    return {
      grid: elements.get("calendarGrid"),
      month: elements.get("calendarMonth").textContent,
      count: elements.get("calendarCount").textContent
    };
  } finally {
    if (previousTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimeZone;
  }
}

test("calendar month and day buckets always use Asia/Tashkent across browser time zones", () => {
  const post = {
    id: "post-boundary",
    caption: "boundary-check",
    post_type: "image",
    status: "scheduled",
    target_status: "scheduled",
    scheduled_at: "2026-12-31T20:10:00.000Z"
  };

  for (const zone of ["Pacific/Auckland", "America/Los_Angeles"]) {
    const result = renderCalendarAt(zone, [post]);
    assert.match(result.month.toLowerCase(), /январ/, zone + " month label");
    assert.match(result.month, /2027/, zone + " year label");
    assert.equal(result.count, "1 материалов в этом месяце", zone + " item count");

    const eventCell = result.grid.children.find(cell =>
      cell.children.some(child => child.textContent === "▧ Фото · boundary-check")
    );
    assert.ok(eventCell, zone + " boundary post must be visible");
    assert.equal(eventCell.children[0].textContent, "1", zone + " post belongs to Jan 1");
    assert.ok(!eventCell.className.includes("muted"), zone + " Jan 1 must belong to current month");
  }
});

test("calendar keeps the explicit review state visually distinct", () => {
  const post = {
    id: "post-review",
    caption: "review-required",
    post_type: "reel",
    status: "publishing",
    target_status: "publish_unknown",
    scheduled_at: "2026-12-31T20:10:00.000Z"
  };
  const result = renderCalendarAt("Asia/Tashkent", [post]);
  const event = result.grid.children
    .flatMap(cell => cell.children)
    .find(child => child.textContent.includes("review-required"));

  assert.ok(event);
  assert.match(event.className, /unknown/);
});
