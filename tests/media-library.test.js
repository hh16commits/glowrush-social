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
      else if ((state === "single" && char === "'") || (state === "double" && char === '"' ) || (state === "template" && char === "`")) state = "code";
      continue;
    }
    if (state === "line") { if (char === "\n") state = "code"; continue; }
    if (state === "block") { if (char === "*" && next === "/") { state = "code"; index++; } continue; }
    if (char === "/" && next === "/") { state = "line"; index++; continue; }
    if (char === "/" && next === "*") { state = "block"; index++; continue; }
    if (char === "'") { state = "single"; continue; }
    if (char === '"' ) { state = "double"; continue; }
    if (char === "`") { state = "template"; continue; }
    if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return source.slice(start, index + 1);
  }
  throw new Error("Unbalanced function: " + marker);
}

const names = [
  "function normalizeMediaFolderName(value)",
  "function normalizeMediaTags(value)",
  "function canDeleteMedia(usageCount,isDeleting)"
];
const helpers = names.map(name => extractFunction(worker, name)).join("\n");
const context = {};
new vm.Script(helpers, { filename: "media-library-validation.js" }).runInNewContext(context);

test("folder names are normalized and reject unsafe path/control characters", () => {
  const normalize = value => vm.runInNewContext("normalizeMediaFolderName(" + JSON.stringify(value) + ")", context);
  assert.deepEqual(JSON.parse(JSON.stringify(normalize("  New   Arrivals  "))), { ok: true, name: "New Arrivals" });
  assert.equal(normalize("").error, "invalid_folder_name");
  assert.equal(normalize("a".repeat(61)).error, "invalid_folder_name");
  assert.equal(normalize("../private").error, "invalid_folder_name");
  assert.equal(normalize("folder\\\\name").error, "invalid_folder_name");
});

test("tag normalization trims, deduplicates case-insensitively and enforces limits", () => {
  const normalize = value => vm.runInNewContext("normalizeMediaTags(" + JSON.stringify(value) + ")", context);
  assert.deepEqual(JSON.parse(JSON.stringify(normalize([" KBeauty ", "kbeauty", "GlowRush", "  "]))), { ok: true, tags: ["KBeauty", "GlowRush"] });
  assert.equal(normalize("not-an-array").error, "invalid_tags");
  assert.equal(normalize(Array.from({ length: 13 }, (_, i) => "tag" + i)).error, "invalid_tags");
  assert.equal(normalize(["x".repeat(33)]).error, "tag_too_long");
});

test("media cannot be deleted while referenced or already deleting", () => {
  const canDelete = (count, deleting = false) => vm.runInNewContext("canDeleteMedia(" + count + "," + deleting + ")", context);
  assert.equal(canDelete(0), true);
  assert.equal(canDelete(1), false);
  assert.equal(canDelete(0, true), false);
  assert.equal(canDelete(null), true);
});
