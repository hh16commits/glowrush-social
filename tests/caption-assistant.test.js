import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeCaptionRequest,
  buildCaptionMessages,
  normalizeCaptionModelOutput
} from "../caption-assistant.js";

test("caption request validates product fields and enforces input limits", () => {
  assert.equal(normalizeCaptionRequest(null).error, "invalid_input");
  assert.equal(normalizeCaptionRequest({ productName: "", details: "facts" }).error, "product_name_required");
  assert.equal(normalizeCaptionRequest({ productName: "Serum", details: "" }).error, "product_details_required");
  assert.equal(normalizeCaptionRequest({ productName: "x".repeat(121), details: "facts" }).error, "product_name_too_long");
  assert.equal(normalizeCaptionRequest({ productName: "Serum", details: "x".repeat(1501) }).error, "product_details_too_long");
  assert.equal(normalizeCaptionRequest({ productName: "Serum", details: "facts", language: "en", audience: "x".repeat(201) }).error, "audience_too_long");
  assert.equal(normalizeCaptionRequest({ productName: "Serum", details: "facts", callToAction: "x".repeat(161) }).error, "cta_too_long");
});

test("Uzbek, Russian and English are accepted; inherited object properties are not languages", () => {
  for (const language of ["uz", "ru", "en"]) {
    const result = normalizeCaptionRequest({ productName: "Serum", details: "Lightweight texture", language });
    assert.equal(result.ok, true);
    assert.equal(result.value.language, language);
  }
  const unsafe = normalizeCaptionRequest({ productName: "Serum", details: "Lightweight texture", language: "toString" });
  assert.equal(unsafe.ok, true);
  assert.equal(unsafe.value.language, "ru");
  assert.equal(unsafe.value.languageName, "Russian");
});

test("caption prompt keeps user product facts as data and prohibits invented cosmetic claims", () => {
  const request = normalizeCaptionRequest({
    productName: "GlowRush Serum",
    details: "Hydrating serum. Product label says fragrance-free.",
    audience: "Korean skincare fans",
    callToAction: "Напишите в Direct",
    language: "ru",
    format: "feed",
    tone: "premium"
  });
  const messages = buildCaptionMessages(request.value);
  assert.equal(messages.length, 2);
  assert.equal(messages[0].role, "system");
  assert.match(messages[0].content, /Never invent ingredients/);
  assert.match(messages[0].content, /medical effects/);
  assert.match(messages[0].content, /valid JSON object/);
  assert.equal(messages[1].role, "user");
  assert.match(messages[1].content, /GlowRush Serum/);
  assert.match(messages[1].content, /fragrance-free/);
});

test("model JSON response returns normalized caption, hashtags and story overlay", () => {
  const result = normalizeCaptionModelOutput({
    response: JSON.stringify({
      caption: "GlowRush — забота о ежедневном уходе.",
      hashtags: ["#GlowRush", "#KBeauty", "#KBeauty", "#уход за кожей", "###UzbekBeauty"],
      storyOverlay: "Откройте GlowRush"
    })
  }, "story");
  assert.equal(result.ok, true);
  assert.equal(result.value.caption, "GlowRush — забота о ежедневном уходе.");
  assert.deepEqual(result.value.hashtags, ["#GlowRush", "#KBeauty", "#уходзакожей", "#UzbekBeauty"]);
  assert.equal(result.value.storyOverlay, "Откройте GlowRush");
});

test("OpenAI-compatible model response is supported and non-story overlays are omitted", () => {
  const result = normalizeCaptionModelOutput({
    choices: [{ message: { content: JSON.stringify({
      caption: "Fresh everyday skincare.",
      hashtags: ["glowrush", "skincare"],
      storyOverlay: "This is for a story"
    }) } }]
  }, "feed");
  assert.equal(result.ok, true);
  assert.equal(result.value.storyOverlay, "");
  assert.deepEqual(result.value.hashtags, ["#GlowRush", "#skincare"]);
});

test("empty and oversized model responses are rejected", () => {
  assert.equal(normalizeCaptionModelOutput({ response: " " }).error, "empty_ai_response");
  assert.equal(normalizeCaptionModelOutput({ response: JSON.stringify({ caption: "x".repeat(2201), hashtags: [] }) }).error, "invalid_ai_caption");
});
