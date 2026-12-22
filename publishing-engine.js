
const DEFAULT_INSTAGRAM_ACCOUNT_ID = "17841473206961066";

export function normalizeInstagramTrialReelPermalink(value) {
  if(typeof value!=="string"||value.length>1000)return {ok:false,error:"invalid_instagram_permalink"};
  let url;
  try{url=new URL(value.trim())}catch{return {ok:false,error:"invalid_instagram_permalink"}}
  const host=url.hostname.toLowerCase();
  if(url.protocol!=="https:"||!["instagram.com","www.instagram.com"].includes(host)||url.username||url.password||url.port){
    return {ok:false,error:"instagram_permalink_host_invalid"};
  }
  const match=/^\/reel\/([A-Za-z0-9_-]{5,32})\/?$/.exec(url.pathname);
  if(!match)return {ok:false,error:"instagram_trial_reel_permalink_required"};
  const shortcode=match[1];
  return {ok:true,shortcode,permalink:"https://www.instagram.com/reel/"+shortcode+"/"};
}

export function isValidInstagramMediaId(value) {
  return typeof value === "string" && /^[0-9]{5,30}$/.test(value);
}

export function resolveInstagramAccountId(env) {
  const configured = typeof env?.INSTAGRAM_ACCOUNT_ID === "string" ? env.INSTAGRAM_ACCOUNT_ID.trim() : "";
  const valid = /^[0-9]{5,30}$/.test(configured);
  const staging = String(env?.DEPLOYMENT_ENV || "").trim().toLowerCase() === "staging";
  if (staging) return valid ? configured : null;
  return valid ? configured : DEFAULT_INSTAGRAM_ACCOUNT_ID;
}

const IMAGE_MIME = "image/jpeg";
const VIDEO_MIMES = new Set(["video/mp4", "video/quicktime"]);
const POST_TYPES = new Set(["image", "reel", "carousel", "story"]);
const UUID_PATTERN = /^[0-9a-f-]{36}$/i;

export function normalizePostMediaIds(postType, value) {
  if (!POST_TYPES.has(postType)) return { ok: false, error: "invalid_post_type" };
  const raw = Array.isArray(value) ? value : [];
  const mediaIds = [];
  const seen = new Set();
  for (const item of raw) {
    if (typeof item !== "string" || !UUID_PATTERN.test(item)) {
      return { ok: false, error: "invalid_media_id" };
    }
    if (seen.has(item)) return { ok: false, error: "duplicate_media_id" };
    seen.add(item);
    mediaIds.push(item);
  }
  if ((postType === "image" || postType === "reel" || postType === "story") && mediaIds.length !== 1) {
    return { ok: false, error: "media_count_invalid" };
  }
  if (postType === "carousel" && (mediaIds.length < 2 || mediaIds.length > 10)) {
    return { ok: false, error: "carousel_media_count_invalid" };
  }
  return { ok: true, mediaIds };
}

export function validatePostMediaAssets(postType, assets) {
  if (!POST_TYPES.has(postType) || !Array.isArray(assets)) {
    return { ok: false, error: "invalid_post_media" };
  }
  const count = assets.length;
  if ((postType === "image" || postType === "reel" || postType === "story") && count !== 1) {
    return { ok: false, error: "media_count_invalid" };
  }
  if (postType === "carousel" && (count < 2 || count > 10)) {
    return { ok: false, error: "carousel_media_count_invalid" };
  }
  for (const asset of assets) {
    const mime = String(asset?.mime_type || asset?.mimeType || "");
    if (postType === "image" && mime !== IMAGE_MIME) return { ok: false, error: "jpeg_required" };
    if (postType === "reel" && !VIDEO_MIMES.has(mime)) return { ok: false, error: "reel_video_required" };
    if ((postType === "carousel" || postType === "story") && mime !== IMAGE_MIME && !VIDEO_MIMES.has(mime)) {
      return { ok: false, error: postType === "carousel" ? "carousel_media_type_unsupported" : "story_media_type_unsupported" };
    }
  }
  return { ok: true };
}

export function buildCarouselChildPayload(asset, mediaUrl) {
  const mime = String(asset?.mime_type || asset?.mimeType || "");
  if (mime === IMAGE_MIME) return { image_url: mediaUrl, is_carousel_item: true };
  if (VIDEO_MIMES.has(mime)) return { video_url: mediaUrl, media_type: "VIDEO", is_carousel_item: true };
  throw new TypeError("carousel_media_type_unsupported");
}

export function buildCarouselParentPayload(caption, childContainerIds) {
  if (!Array.isArray(childContainerIds) || childContainerIds.length < 2 || childContainerIds.length > 10 ||
      childContainerIds.some(id => typeof id !== "string" || !/^\d{5,30}$/.test(id))) {
    throw new TypeError("carousel_children_invalid");
  }
  return { media_type: "CAROUSEL", children: childContainerIds.join(","), caption: String(caption || "") };
}

export function buildStoryContainerPayload(asset, mediaUrl, caption = "") {
  const mime = String(asset?.mime_type || asset?.mimeType || "");
  const text = typeof caption === "string" ? caption.trim() : "";
  const captionFields = text ? { caption: text } : {};
  if (mime === IMAGE_MIME) return { media_type: "STORIES", image_url: mediaUrl, ...captionFields };
  if (VIDEO_MIMES.has(mime)) return { media_type: "STORIES", video_url: mediaUrl, ...captionFields };
  throw new TypeError("story_media_type_unsupported");
}

export function expectedInstagramMediaType(postType, mimeType) {
  if (postType === "carousel") return "CAROUSEL_ALBUM";
  if (postType === "reel") return "VIDEO";
  if (postType === "story") return VIDEO_MIMES.has(String(mimeType || "")) ? "VIDEO" : "IMAGE";
  if (postType === "image") return "IMAGE";
  return null;
}

export function normalizeCarouselContainerState(raw, mediaIds) {
  let value = raw;
  if (typeof raw === "string" && raw) {
    try { value = JSON.parse(raw); } catch { return { ok: false, error: "publish_media_state_invalid" }; }
  }
  if (value === null || value === undefined || value === "") {
    return { ok: true, state: { version: 1, mediaIds: [...mediaIds], childContainers: {} } };
  }
  if (!value || typeof value !== "object" || value.version !== 1 ||
      !Array.isArray(value.mediaIds) || value.mediaIds.length !== mediaIds.length ||
      value.mediaIds.some((id, index) => id !== mediaIds[index]) ||
      !value.childContainers || typeof value.childContainers !== "object" || Array.isArray(value.childContainers)) {
    return { ok: false, error: "publish_media_state_invalid" };
  }
  const childContainers = {};
  for (const [mediaId, containerId] of Object.entries(value.childContainers)) {
    if (!mediaIds.includes(mediaId) || typeof containerId !== "string" || !/^\d{5,30}$/.test(containerId)) {
      return { ok: false, error: "publish_media_state_invalid" };
    }
    childContainers[mediaId] = containerId;
  }
  return { ok: true, state: { version: 1, mediaIds: [...mediaIds], childContainers } };
}
