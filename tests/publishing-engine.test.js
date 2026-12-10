import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizePostMediaIds,
  validatePostMediaAssets,
  buildCarouselChildPayload,
  buildCarouselParentPayload,
  buildStoryContainerPayload,
  expectedInstagramMediaType,
  normalizeCarouselContainerState
} from "../publishing-engine.js";

const id = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");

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

test("builds Story containers without sending an unsupported caption field", () => {
  assert.deepEqual(buildStoryContainerPayload({mime_type:"image/jpeg"}, "https://cdn.test/story.jpg"), {
    media_type:"STORIES", image_url:"https://cdn.test/story.jpg"
  });
  assert.deepEqual(buildStoryContainerPayload({mime_type:"video/mp4"}, "https://cdn.test/story.mp4"), {
    media_type:"STORIES", video_url:"https://cdn.test/story.mp4"
  });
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
