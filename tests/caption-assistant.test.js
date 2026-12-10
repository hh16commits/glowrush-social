import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeCaptionRequest,
  buildCaptionMessages,
  normalizeCaptionModelOutput,
  normalizeCaptionTranslationRequest,
  buildCaptionTranslationMessages,
  normalizeCaptionTranslationOutput,
  normalizeCaptionVariantRequest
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

test("all six GlowRush copy styles and both caption lengths are normalized", () => {
  const styles = ["premium", "minimal", "friendly", "promotional", "professional", "beauty_expert"];
  for (const style of styles) {
    const normalized = normalizeCaptionRequest({
      productName: "GlowRush Serum", details: "Label states fragrance-free.", style, length: "long"
    });
    assert.equal(normalized.ok, true);
    assert.equal(normalized.value.style, style);
    assert.equal(normalized.value.tone, style);
    assert.equal(normalized.value.length, "long");
  }
  assert.equal(normalizeCaptionRequest({
    productName: "Serum", details: "Verified facts", style: "not-supported"
  }).value.style, "friendly");
  assert.equal(normalizeCaptionRequest({
    productName: "Serum", details: "Verified facts", length: "short"
  }).value.length, "short");
  assert.equal(normalizeCaptionRequest({
    productName: "Serum", details: "Verified facts", length: "invalid"
  }).value.length, "short");
});

test("legacy tones are accepted as aliases without breaking older clients", () => {
  const aliases = { warm: "friendly", expert: "professional", playful: "promotional" };
  for (const [tone, style] of Object.entries(aliases)) {
    const normalized = normalizeCaptionRequest({
      productName: "Serum", details: "Label states fragrance-free.", tone
    });
    assert.equal(normalized.ok, true);
    assert.equal(normalized.value.style, style);
    assert.equal(normalized.value.tone, style);
  }
  const explicitStyleWins = normalizeCaptionRequest({
    productName: "Serum", details: "Verified facts", style: "beauty_expert", tone: "warm"
  });
  assert.equal(explicitStyleWins.value.style, "beauty_expert");
});

test("caption prompt applies requested style and length while keeping cosmetic claims grounded", () => {
  const normalized = normalizeCaptionRequest({
    productName: "GlowRush Serum",
    details: "Product label lists niacinamide.",
    language: "uz",
    style: "beauty_expert",
    length: "long",
    callToAction: "Mahsulotni ko‘ring"
  });
  const messages = buildCaptionMessages(normalized.value);
  assert.match(messages[0].content, /Beauty-expert voice/);
  assert.match(messages[0].content, /3–5 informative sentences/);
  assert.match(messages[0].content, /Never invent ingredients/);
  assert.match(messages[0].content, /Return CTA separately/);
  assert.match(messages[1].content, /"style":"beauty_expert"/);
  assert.match(messages[1].content, /"length":"long"/);
  assert.match(messages[1].content, /Mahsulotni ko‘ring/);
});

test("structured caption output returns a separate CTA and style metadata", () => {
  const result = normalizeCaptionModelOutput({
    response: JSON.stringify({
      caption: "A careful, simple skincare introduction.",
      hashtags: ["#GlowRush", "#KBeauty"],
      cta: "Discover the product",
      storyOverlay: ""
    })
  }, {
    format: "feed",
    style: "promotional",
    length: "short",
    callToAction: "Shop the product page"
  });
  assert.equal(result.ok, true);
  assert.equal(result.value.cta, "Discover the product");
  assert.equal(result.value.style, "promotional");
  assert.equal(result.value.length, "short");
  assert.deepEqual(result.value.hashtags, ["#GlowRush", "#KBeauty"]);
});

test("requested CTA is retained when a model omits the separate CTA field", () => {
  const result = normalizeCaptionModelOutput({
    response: JSON.stringify({
      caption: "A grounded description.",
      hashtags: ["#GlowRush"],
      storyOverlay: ""
    })
  }, { format: "reel", style: "professional", length: "long", callToAction: "Ask us for product details" });
  assert.equal(result.ok, true);
  assert.equal(result.value.cta, "Ask us for product details");
  assert.equal(result.value.style, "professional");
  assert.equal(result.value.length, "long");
});


test("caption translation validates source and target language and field sizes", () => {
  assert.equal(normalizeCaptionTranslationRequest(null).error, "invalid_translation_input");
  assert.equal(normalizeCaptionTranslationRequest({caption:"",targetLanguage:"uz"}).error, "translation_caption_required");
  assert.equal(normalizeCaptionTranslationRequest({caption:"Text",targetLanguage:"de"}).error, "translation_target_language_invalid");
  assert.equal(normalizeCaptionTranslationRequest({caption:"Text",sourceLanguage:"ru",targetLanguage:"ru"}).error, "translation_language_unchanged");
  assert.equal(normalizeCaptionTranslationRequest({caption:"x".repeat(2201),targetLanguage:"en"}).error, "translation_caption_too_long");
  assert.equal(normalizeCaptionTranslationRequest({caption:"Text",cta:"x".repeat(161),targetLanguage:"en"}).error, "translation_cta_too_long");
  const valid = normalizeCaptionTranslationRequest({
    caption:"GlowRush serum for everyday care.",
    cta:"Explore the product",
    storyOverlay:"Discover GlowRush",
    productName:"GlowRush Serum",
    sourceLanguage:"en",
    targetLanguage:"uz",
    hashtags:["#GlowRush","#KBeauty"]
  });
  assert.equal(valid.ok,true);
  assert.equal(valid.value.targetLanguageName,"Uzbek in Latin script");
  assert.deepEqual(valid.value.hashtags,["#GlowRush","#KBeauty"]);
});

test("translation prompt preserves brand/product names and forbids adding claims or offers", () => {
  const input=normalizeCaptionTranslationRequest({
    caption:"Medicube Collagen Night Wrapping Mask — lightweight texture.",
    cta:"Write to us in Direct",
    storyOverlay:"Discover GlowRush",
    productName:"Medicube Collagen Night Wrapping Mask",
    sourceLanguage:"en",
    targetLanguage:"ru"
  }).value;
  const messages=buildCaptionTranslationMessages(input);
  assert.equal(messages.length,2);
  assert.match(messages[0].content,/Translate only the text that is provided/);
  assert.match(messages[0].content,/Do not add ingredients, benefits, medical or clinical claims/);
  assert.match(messages[0].content,/product names, brand names/);
  assert.match(messages[0].content,/valid JSON object/);
  assert.match(messages[1].content,/Medicube Collagen Night Wrapping Mask/);
  assert.match(messages[1].content,/Write to us in Direct/);
});

test("translation output requires separate translated CTA and Story overlay fields", () => {
  const input=normalizeCaptionTranslationRequest({
    caption:"Original caption",
    cta:"Original CTA",
    storyOverlay:"Original overlay",
    sourceLanguage:"en",
    targetLanguage:"ru",
    hashtags:["#GlowRush","#KBeauty"]
  }).value;
  const result=normalizeCaptionTranslationOutput({
    response:JSON.stringify({
      caption:"Переведённая подпись",
      cta:"Напишите нам в Direct",
      storyOverlay:"Откройте GlowRush"
    })
  },input);
  assert.equal(result.ok,true);
  assert.equal(result.value.language,"ru");
  assert.equal(result.value.sourceLanguage,"en");
  assert.deepEqual(result.value.hashtags,["#GlowRush","#KBeauty"]);
  assert.equal(normalizeCaptionTranslationOutput({response:'{"caption":"Only caption"}'},input).error,"translated_cta_missing");
  assert.equal(normalizeCaptionTranslationOutput({response:"not json"},input).error,"invalid_translation_response");
});

test("saved AI caption variants validate content and normalize metadata", () => {
  assert.equal(normalizeCaptionVariantRequest(null).error,"invalid_caption_variant");
  assert.equal(normalizeCaptionVariantRequest({language:"ru",caption:""}).error,"caption_variant_caption_invalid");
  assert.equal(normalizeCaptionVariantRequest({language:"de",caption:"Some text"}).error,"caption_variant_language_invalid");
  assert.equal(normalizeCaptionVariantRequest({language:"ru",caption:"x".repeat(2201)}).error,"caption_variant_caption_invalid");
  const result=normalizeCaptionVariantRequest({
    productName:" GlowRush Serum ",
    language:"ru",
    format:"reel",
    style:"beauty_expert",
    length:"long",
    caption:" A verified caption ",
    cta:" Ask us for details ",
    hashtags:["#GlowRush","#KBeauty","#kbeauty"],
    storyOverlay:"Overlay",
    variantType:"translated",
    sourceLanguage:"en",
    isFavorite:true
  });
  assert.equal(result.ok,true);
  assert.equal(result.value.productName,"GlowRush Serum");
  assert.equal(result.value.caption,"A verified caption");
  assert.deepEqual(result.value.hashtags,["#GlowRush","#KBeauty"]);
  assert.equal(result.value.variantType,"translated");
  assert.equal(result.value.sourceLanguage,"en");
  assert.equal(result.value.isFavorite,true);
});
