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
  "function canDeleteMedia(usageCount,isDeleting)",
  "function normalizeMediaListOptions(url)"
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

test("media library date filters validate inclusive date ranges and safe sort choices", () => {
  context.URL = URL;
  const normalize = query => vm.runInNewContext(
    "normalizeMediaListOptions(new URL(" + JSON.stringify("https://example.test/admin/media?"+query) + "))",
    context
  );
  const newest = normalize("from=2026-12-01&to=2026-12-10&sort=newest");
  assert.equal(newest.ok, true);
  assert.equal(newest.fromDate, "2026-12-01");
  assert.equal(newest.toDate, "2026-12-10");
  assert.match(newest.orderBy, /created_at DESC/);
  assert.equal(normalize("from=2026-02-30").error, "invalid_media_date");
  assert.equal(normalize("from=2026-12-11&to=2026-12-10").error, "invalid_media_date_range");
  assert.equal(normalize("sort=created_by_user_input").error, "invalid_media_sort");
  assert.match(normalize("sort=size").orderBy, /byte_size DESC/);
});


test("JPEG upload removes the R2 object when D1 registration fails", () => {
  const start = worker.indexOf("async function uploadMedia(request, env)");
  const end = worker.indexOf("function normalizeMediaFolderName", start);
  const upload = worker.slice(start, end);
  assert.match(upload, /await env\.MEDIA\.put\(key, bytes/);
  assert.match(upload, /catch \(error\)[\s\S]*?env\.MEDIA\.delete\(key\)/);
  assert.match(upload, /Failed to clean up unregistered image upload/);
});
test("media deletion can recover stale delete leases without racing active deletes", () => {
  const start = worker.indexOf("async function deleteMediaItem(mediaId,env)");
  const end = worker.indexOf("\nfunction canEditPost", start);
  const deletion = worker.slice(start, end);
  assert.match(deletion, /SELECT id,r2_key,is_deleting,delete_started_at/);
  assert.match(deletion, /is_deleting=1 AND \(delete_started_at IS NULL OR delete_started_at < datetime\('now','-5 minutes'\)\)/);
  assert.match(deletion, /delete_started_at=CURRENT_TIMESTAMP/);
  assert.match(deletion, /is_deleting=0,delete_started_at=NULL/);
  assert.match(deletion, /media_delete_in_progress/);
  assert.match(deletion, /DELETE FROM social_media WHERE id=\? AND is_deleting=1/);
});

