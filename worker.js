import { isSupportedVideoHeader } from "./video-validation.js";
import { normalizeMetaGraphError, formatMetaGraphError } from "./meta-api-error.js";
import { normalizePostMediaIds, validatePostMediaAssets, buildCarouselChildPayload, buildCarouselParentPayload, buildStoryContainerPayload, expectedInstagramMediaType, normalizeCarouselContainerState, resolveInstagramAccountId, isValidInstagramMediaId, normalizeInstagramTrialReelPermalink } from "./publishing-engine.js";
import { normalizeFetchLayerTrialReels } from "./trial-reel-discovery.js";
import { callFetchLayerTrialReels } from "./fetchlayer-mcp.js";
import { isSupportedInstagramMediaType, normalizeInstagramDeleteError, normalizeInstagramMediaReadError } from "./instagram-media-capability.js";
import { DASHBOARD_HTML } from "./dashboard-ui.js";
import { normalizeCaptionRequest, buildCaptionMessages, normalizeCaptionModelOutput, normalizeCaptionTranslationRequest, buildCaptionTranslationMessages, normalizeCaptionTranslationOutput, normalizeCaptionVariantRequest } from "./caption-assistant.js";
import { canAccessAdminRoute, visiblePostTargetError, normalizeAdminInvite, normalizeAdminRoleUpdate, normalizeCampaign, normalizeCompetitor, normalizeObservation, normalizeHashtagSet, rankScheduleSlots, buildContentIdeasMessages, normalizeContentIdeas, normalizeCatalogProduct, summarizeCampaignPerformance } from "./growth-workspace.js";
import { buildBrandContext, normalizeBrandProfile, normalizeBrandFact } from "./brand-intelligence.js";
import { reportException, identifyUser, captureEvent, observeAI, emitLog } from "./posthog.js";

const PWA_MANIFEST = "{\"id\":\"/\",\"name\":\"GlowRush Social\",\"short_name\":\"GlowRush\",\"description\":\"Планирование и автопубликация контента GlowRush в Instagram\",\"start_url\":\"/\",\"scope\":\"/\",\"display\":\"standalone\",\"display_override\":[\"standalone\",\"minimal-ui\"],\"orientation\":\"portrait\",\"background_color\":\"#fff6fa\",\"theme_color\":\"#d94387\",\"categories\":[\"business\",\"productivity\",\"social\"],\"icons\":[{\"src\":\"/icon.svg\",\"sizes\":\"any\",\"type\":\"image/svg+xml\",\"purpose\":\"any\"},{\"src\":\"/icon.svg\",\"sizes\":\"192x192\",\"type\":\"image/svg+xml\",\"purpose\":\"maskable\"},{\"src\":\"/icon.svg\",\"sizes\":\"512x512\",\"type\":\"image/svg+xml\",\"purpose\":\"maskable\"}]}";
const PWA_SERVICE_WORKER = "const CACHE=\"glowrush-social-shell-v5\";\nconst SHELL=[\"/\",\"/manifest.webmanifest\",\"/icon.svg\"];\nself.addEventListener(\"install\",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));\nself.addEventListener(\"activate\",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(\"glowrush-social-\")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));\nself.addEventListener(\"fetch\",e=>{const r=e.request,u=new URL(r.url);if(r.method!==\"GET\"||u.origin!==self.location.origin)return;if(u.pathname.startsWith(\"/admin/\")||u.pathname.startsWith(\"/media/\")||u.pathname===\"/health\")return;if(SHELL.includes(u.pathname)){e.respondWith(fetch(r).then(async response=>{try{const cache=await caches.open(CACHE);await cache.put(r,response.clone())}catch{}return response}).catch(()=>caches.match(r).then(response=>response||caches.match(\"/\"))));}});";
const PWA_ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#f78fbd\"/><stop offset=\"1\" stop-color=\"#cf287d\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"116\" fill=\"url(#g)\"/><circle cx=\"256\" cy=\"256\" r=\"174\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".25\" stroke-width=\"12\"/><path d=\"M346 176c-24-25-55-38-92-38-76 0-132 54-132 130 0 77 57 131 134 131 39 0 70-11 96-35v-91H248v54h44v12c-10 8-23 12-39 12-43 0-72-33-72-83 0-49 29-82 72-82 23 0 42 8 58 24z\" fill=\"#fff\"/><path d=\"M366 110l10 30 30 10-30 10-10 30-10-30-30-10 30-10z\" fill=\"#fff\"/></svg>";

const META_API_VERSION = "v27.0";
const VERIFIED_FACEBOOK_PAGE_ID = "1267430826461289";
const META_SYSTEM_USER_REQUIRED_SCOPES = Object.freeze({
  grid: ["instagram_basic", "pages_show_list", "pages_read_engagement"],
  comments: ["instagram_basic", "instagram_manage_comments", "pages_read_engagement"],
  publishing: ["instagram_content_publish"],
  insights: ["instagram_manage_insights"]
});
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_REEL_BYTES = 1024 * 1024 * 1024;
const VIDEO_CHUNK_SIZE = 16 * 1024 * 1024;
const PUBLIC_ORIGIN = "https://glowrush-social.hh1676443.workers.dev";
function publicOrigin(env) {
  const configured = typeof env?.PUBLIC_ORIGIN === "string" ? env.PUBLIC_ORIGIN.trim() : "";
  return (configured || PUBLIC_ORIGIN).replace(/\/+$/, "");
}
const ADMIN_CONTEXT = new WeakMap();

function json(data, statusOrInit = 200) {
  const init=typeof statusOrInit==="number"
    ?{status:statusOrInit}
    :statusOrInit&&typeof statusOrInit==="object"&&!Array.isArray(statusOrInit)
      ?statusOrInit
      :{};
  const status=Number.isInteger(init.status)?init.status:200;
  const headers=new Headers({
    "Cache-Control":"no-store, max-age=0",
    "X-Content-Type-Options":"nosniff",
    "Referrer-Policy":"no-referrer",
    "Access-Control-Allow-Origin":"*"
  });
  if(init.headers)new Headers(init.headers).forEach((value,key)=>headers.set(key,value));
  return Response.json(data,{...init,status,headers});
}

function uuid() {
  return crypto.randomUUID();
}

async function digestAdminKey(value) {
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
}
function adminContext(request) {
  return ADMIN_CONTEXT.get(request)||{id:"legacy_admin",name:"Administrator",role:"owner",actor:"admin_api"};
}

function tashkentDateKey(timestamp=Date.now()){
  const parts=new Intl.DateTimeFormat("en-GB",{
    timeZone:"Asia/Tashkent",year:"numeric",month:"2-digit",day:"2-digit"
  }).formatToParts(new Date(timestamp));
  const values=Object.fromEntries(parts.map(part=>[part.type,part.value]));
  return values.year+"-"+values.month+"-"+values.day;
}

function secondsUntilTashkentMidnight(timestamp=Date.now()){
  const date=tashkentDateKey(timestamp).split("-").map(Number);
  const nextMidnightUtc=Date.UTC(date[0],date[1]-1,date[2]+1)-5*60*60*1000;
  return Math.max(1,Math.ceil((nextMidnightUtc-timestamp)/1000));
}

async function readAiJson(request,maxBytes=8192){
  const declared=Number(request.headers.get("Content-Length")||0);
  if(Number.isFinite(declared)&&declared>maxBytes)return {ok:false,status:413,error:"ai_payload_too_large"};
  let raw;
  try{raw=await request.text()}catch{return {ok:false,status:400,error:"invalid_json"}}
  if(new TextEncoder().encode(raw).byteLength>maxBytes)return {ok:false,status:413,error:"ai_payload_too_large"};
  try{return {ok:true,value:JSON.parse(raw)}}catch{return {ok:false,status:400,error:"invalid_json"}}
}

async function consumeAiRequestLimit(request,env,operation){
  const policies={
    caption:{perMinute:5,perDay:60,accountPerDay:300},
    translation:{perMinute:8,perDay:120,accountPerDay:300},
    ideas:{perMinute:3,perDay:30,accountPerDay:150}
  };
  const policy=policies[operation];
  if(!policy)return {ok:false,status:400,error:"ai_operation_invalid"};
  if(!env.DB)return {ok:false,status:503,error:"ai_rate_limit_not_ready"};
  const now=Date.now(),minuteBucket=Math.floor(now/60000),dayBucket=tashkentDateKey(now);
  const identity=adminContext(request);
  const actorId=String(identity.id||identity.actor||"legacy_admin").slice(0,160);
  try{
    // One D1 statement reserves both the team and actor budget or reserves neither.
    // This prevents rejected actor requests from consuming the shared account allowance.
    const result=await env.DB.prepare(
      "WITH limits(actor_id,operation,minute_bucket,day_bucket,max_minute,max_day) AS ("+
        "VALUES(?,?,?,?,?,?),(?,?,?,?,?,?)"+
      "), allowed AS ("+
        "SELECT CASE WHEN EXISTS ("+
          "SELECT 1 FROM limits l LEFT JOIN social_ai_request_limits current "+
          "ON current.actor_id=l.actor_id AND current.operation=l.operation "+
          "WHERE (CASE WHEN current.minute_bucket=l.minute_bucket THEN current.minute_count ELSE 0 END)>=CAST(l.max_minute AS INTEGER) "+
          "OR (CASE WHEN current.day_bucket=l.day_bucket THEN current.day_count ELSE 0 END)>=CAST(l.max_day AS INTEGER)"+
        ") THEN 0 ELSE 1 END AS ok"+
      ") "+
      "INSERT INTO social_ai_request_limits(actor_id,operation,minute_bucket,minute_count,day_bucket,day_count) "+
      "SELECT l.actor_id,l.operation,l.minute_bucket,1,l.day_bucket,1 FROM limits l,allowed WHERE allowed.ok=1 "+
      "ON CONFLICT(actor_id,operation) DO UPDATE SET "+
      "minute_count=CASE WHEN social_ai_request_limits.minute_bucket=excluded.minute_bucket "+
      "THEN social_ai_request_limits.minute_count+1 ELSE 1 END,"+
      "minute_bucket=excluded.minute_bucket,"+
      "day_count=CASE WHEN social_ai_request_limits.day_bucket=excluded.day_bucket "+
      "THEN social_ai_request_limits.day_count+1 ELSE 1 END,"+
      "day_bucket=excluded.day_bucket,updated_at=CURRENT_TIMESTAMP "+
      "WHERE (CASE WHEN social_ai_request_limits.minute_bucket=excluded.minute_bucket "+
      "THEN social_ai_request_limits.minute_count ELSE 0 END)<("+
        "SELECT CAST(max_minute AS INTEGER) FROM limits WHERE actor_id=excluded.actor_id"+
      ") AND (CASE WHEN social_ai_request_limits.day_bucket=excluded.day_bucket "+
      "THEN social_ai_request_limits.day_count ELSE 0 END)<("+
        "SELECT CAST(max_day AS INTEGER) FROM limits WHERE actor_id=excluded.actor_id"+
      ") RETURNING actor_id,minute_count,day_count"
    ).bind(
      "__account__",operation,minuteBucket,dayBucket,60,policy.accountPerDay,
      actorId,operation,minuteBucket,dayBucket,policy.perMinute,policy.perDay
    ).all();
    const rows=result.results||[];
    if(rows.length===2){
      const actor=rows.find(row=>row.actor_id===actorId);
      return {
        ok:true,
        remainingPerMinute:Math.max(0,policy.perMinute-Number(actor.minute_count)),
        remainingToday:Math.max(0,policy.perDay-Number(actor.day_count))
      };
    }
    const current=await env.DB.prepare(
      "SELECT actor_id,minute_bucket,minute_count,day_bucket,day_count "+
      "FROM social_ai_request_limits WHERE operation=? AND actor_id IN (?,?)"
    ).bind(operation,"__account__",actorId).all();
    const entries=new Map((current.results||[]).map(row=>[row.actor_id,row]));
    const blocked=(row,perMinute,perDay)=>{
      const minuteBlocked=Number(row?.minute_bucket)===minuteBucket&&Number(row?.minute_count)>=perMinute;
      const dayBlocked=row?.day_bucket===dayBucket&&Number(row?.day_count)>=perDay;
      return {
        blocked:minuteBlocked||dayBlocked,
        retryAfterSeconds:Math.max(
          minuteBlocked?Math.max(1,60-Math.floor((now%60000)/1000)):0,
          dayBlocked?secondsUntilTashkentMidnight(now):0
        )
      };
    };
    const account=blocked(entries.get("__account__"),60,policy.accountPerDay);
    if(account.blocked)return {ok:false,status:429,error:"ai_rate_limited",retryAfterSeconds:account.retryAfterSeconds,scope:"account"};
    const actor=blocked(entries.get(actorId),policy.perMinute,policy.perDay);
    if(actor.blocked)return {ok:false,status:429,error:"ai_rate_limited",retryAfterSeconds:actor.retryAfterSeconds,scope:"actor"};
    return {ok:false,status:503,error:"ai_rate_limit_conflict"};
  }catch(_error){
    return {ok:false,status:503,error:"ai_rate_limit_not_ready"};
  }
}

function aiRateLimitResponse(result){
  if(result.ok)return null;
  if(result.error==="ai_rate_limited"){
    return json({
      ok:false,error:result.error,
      message:"Достигнут лимит AI-запросов. Повторите попытку позже.",
      retryAfterSeconds:result.retryAfterSeconds
    },429);
  }
  if(result.error==="ai_payload_too_large"){
    return json({ok:false,error:result.error,message:"Слишком большой запрос. Максимальный размер — 8 КБ."},413);
  }
  if(result.error==="invalid_json")return json({ok:false,error:result.error},400);
  if(result.error==="ai_rate_limit_not_ready"){
    return json({ok:false,error:result.error,message:"Таблица лимитов AI ещё не применена в этой среде. Обратитесь к администратору."},503);
  }
  return json({ok:false,error:result.error||"ai_request_failed"},result.status||400);
}
async function isAuthorized(request, env) {
  const auth=request.headers.get("Authorization")||"";
  if(!auth.startsWith("Bearer "))return false;
  const supplied=auth.slice(7);
  if(!supplied||supplied.length>512)return false;
  const expected=env.SOCIAL_ADMIN_API_KEY||env.SOCIAL_ADMIN_TOKEN;
  if(expected){
    const [a,b]=await Promise.all([
      crypto.subtle.digest("SHA-256",new TextEncoder().encode(expected)),
      crypto.subtle.digest("SHA-256",new TextEncoder().encode(supplied))
    ]);
    const aa=new Uint8Array(a),bb=new Uint8Array(b);
    let diff=aa.length^bb.length;
    for(let i=0;i<Math.max(aa.length,bb.length);i++)diff|=(aa[i]||0)^(bb[i]||0);
    if(diff===0){ADMIN_CONTEXT.set(request,{id:"owner",name:"Owner",role:"owner",actor:"owner"});return true;}
  }
  if(!env.DB)return false;
  try{
    const hash=await digestAdminKey(supplied);
    const member=await env.DB.prepare("SELECT id,name,email,role FROM social_admin_users WHERE key_hash=? AND revoked_at IS NULL LIMIT 1").bind(hash).first();
    if(!member)return false;
    ADMIN_CONTEXT.set(request,{id:member.id,name:member.name,role:member.role,actor:member.name});
    await env.DB.prepare("UPDATE social_admin_users SET last_used_at=CURRENT_TIMESTAMP WHERE id=?").bind(member.id).run().catch(()=>{});
    return true;
  }catch(_error){return false;}
}
function authorizeAdminRoute(request,url) {
  const identity=adminContext(request),role=identity.role,method=request.method,path=url.pathname;
  if(canAccessAdminRoute(role,method,path))return null;
  let message="This account does not have permission for this action.";
  if(path.startsWith("/admin/team"))message="Team access is visible only to the owner and administrators; only the owner can change it.";
  else if(path.startsWith("/admin/approvals"))message="Approval requires an approver or owner.";
  else if(role==="viewer")message="This account has read-only access.";
  else if(role==="approver")message="Approver accounts can only review approval requests.";
  else if(role==="editor")message="Editors can create content and submit it for approval, but cannot publish, approve, or delete.";
  return json({ok:false,error:"forbidden",message},403);
}

async function graphGet(path, token) {
  const url = new URL("https://graph.facebook.com/" + META_API_VERSION + path);
  url.searchParams.set("access_token", token);
  const response = await fetch(url.toString(), { headers: { accept: "application/json" } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.error) {
    const metaError=normalizeMetaGraphError(body.error||{});
    const error=new Error(formatMetaGraphError(metaError));
    error.metaError=metaError;
    throw error;
  }
  return body;
}

async function getInstagramGridMediaPreview(request,mediaId,env){
  const identity=adminContext(request);
  if(!["owner","admin","editor","approver","viewer"].includes(identity.role))return json({ok:false,error:"forbidden"},403);
  if(!isValidInstagramMediaId(mediaId))return json({ok:false,error:"invalid_instagram_media_id"},400);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"instagram_account_not_configured"},503);
  const token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!token)return json({ok:false,error:"instagram_grid_read_token_missing"},503);
  if(!env.DB)return json({ok:false,error:"database_not_ready"},503);
  const channel=await env.DB.prepare(
    "SELECT id FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected"},409);
  let detail;
  try{
    detail=await graphGet("/"+encodeURIComponent(mediaId)+"?fields=id,caption,media_type,media_product_type,timestamp,permalink,thumbnail_url,media_url,children{media_type,media_url,thumbnail_url}",token);
  }catch(error){
    const metaError=error?.metaError||{};
    return json({ok:false,error:"instagram_media_preview_lookup_failed",metaCode:metaError.code??null,metaSubcode:metaError.subcode??null,message:insightsErrorMessage(error)},502);
  }
  if(String(detail.id||"")!==mediaId)return json({ok:false,error:"instagram_media_not_found"},404);
  return json({ok:true,media:gridMediaPreview(detail),refreshedAt:new Date().toISOString()},{
    headers:{"Cache-Control":"private, no-store, max-age=0"}
  });
}

async function downloadInstagramGridVideo(request,mediaId,env){
  const identity=adminContext(request);
  if(!["owner","admin"].includes(identity.role))return json({ok:false,error:"forbidden",message:"Скачивание оригиналов доступно только владельцу и администраторам."},403);
  if(!isValidInstagramMediaId(mediaId))return json({ok:false,error:"invalid_instagram_media_id"},400);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"instagram_account_not_configured"},503);
  const token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!token)return json({ok:false,error:"instagram_grid_read_token_missing",message:"Не настроен токен чтения Instagram."},503);
  if(!env.DB)return json({ok:false,error:"database_not_ready"},503);
  const channel=await env.DB.prepare(
    "SELECT id FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected"},409);
  let media;
  try{
    media=await graphGet("/"+encodeURIComponent(mediaId)+"?fields=id,media_type,media_product_type,media_url",token);
  }catch(error){
    const metaError=error?.metaError||{};
    return json({ok:false,error:"instagram_media_download_lookup_failed",metaCode:metaError.code??null,metaSubcode:metaError.subcode??null,message:insightsErrorMessage(error)},502);
  }
  if(String(media.id||"")!==mediaId)return json({ok:false,error:"instagram_media_not_found"},404);
  if(!["VIDEO","REELS"].includes(String(media.media_type||"").toUpperCase())&&String(media.media_product_type||"").toUpperCase()!=="REELS"){
    return json({ok:false,error:"instagram_media_not_video",message:"Скачивание доступно только для видео и Reels."},422);
  }
  if(typeof media.media_url!=="string"||!media.media_url)return json({ok:false,error:"instagram_original_video_unavailable",message:"Meta не вернула оригинальный видеофайл. Обновите Grid и повторите попытку позже."},410);
  let sourceUrl;
  try{sourceUrl=new URL(media.media_url)}catch{return json({ok:false,error:"instagram_media_url_invalid"},502)}
  const trustedHost=host=>host==="cdninstagram.com"||host.endsWith(".cdninstagram.com")||host==="fbcdn.net"||host.endsWith(".fbcdn.net");
  if(sourceUrl.protocol!=="https:"||!trustedHost(sourceUrl.hostname.toLowerCase()))return json({ok:false,error:"instagram_media_host_rejected"},502);
  let upstream;
  try{
    const range=request.headers?.get?.("range")||null;
    const rangeMatch=range&&/^bytes=\d*-\d*$/.test(range)?range:null;
    const upstreamHeaders={accept:"video/mp4,video/*;q=0.9,application/octet-stream;q=0.8"};
    if(rangeMatch)upstreamHeaders.range=rangeMatch;
    let currentUrl=sourceUrl;
    for(let redirectCount=0;redirectCount<=5;redirectCount++){
      if(currentUrl.protocol!=="https:"||!trustedHost(currentUrl.hostname.toLowerCase()))return json({ok:false,error:"instagram_media_redirect_rejected"},502);
      upstream=await fetch(currentUrl.href,{headers:upstreamHeaders,redirect:"manual"});
      if(![301,302,303,307,308].includes(upstream.status))break;
      const location=upstream.headers.get("location");
      if(!location||redirectCount===5)return json({ok:false,error:"instagram_media_redirect_limit"},502);
      let nextUrl;
      try{nextUrl=new URL(location,currentUrl)}catch{return json({ok:false,error:"instagram_media_redirect_invalid"},502)}
      if(nextUrl.protocol!=="https:"||!trustedHost(nextUrl.hostname.toLowerCase()))return json({ok:false,error:"instagram_media_redirect_rejected"},502);
      currentUrl=nextUrl;
    }
  }catch{return json({ok:false,error:"instagram_media_download_failed",message:"Не удалось получить видео с CDN Instagram. Повторите попытку."},502)}
  if(!upstream.ok||!upstream.body)return json({ok:false,error:"instagram_media_download_failed",message:"CDN Instagram не отдал видеофайл."},502);
  const contentType=(upstream.headers.get("content-type")||"video/mp4").split(";")[0].trim().toLowerCase();
  if(!(contentType.startsWith("video/")||contentType==="application/octet-stream"))return json({ok:false,error:"instagram_media_not_video",message:"Источник вернул не видеофайл."},502);
  const contentLength=Number(upstream.headers.get("content-length")||0);
  const contentRange=upstream.headers.get("content-range")||"";
  const contentRangeMatch=contentRange.match(/^bytes\s+\d+-\d+\/(\d+|\*)$/i);
  const completeLength=contentRangeMatch&&contentRangeMatch[1]!=="*"?Number(contentRangeMatch[1]):contentLength;
  if(Number.isFinite(completeLength)&&completeLength>250*1024*1024)return json({ok:false,error:"instagram_media_too_large",message:"Видео превышает допустимый размер скачивания 250 МБ."},413);
  const responseHeaders=new Headers({
    "Content-Type":contentType,
    "Content-Disposition":"attachment; filename=\"GlowRush_Reel_"+mediaId+(contentType==="video/webm"?".webm":contentType==="video/quicktime"?".mov":".mp4")+"\"",
    "Cache-Control":"private, no-store, max-age=0",
    "X-Content-Type-Options":"nosniff",
    "Accept-Ranges":upstream.headers.get("accept-ranges")||"bytes"
  });
  for(const header of ["content-length","content-range"]){const value=upstream.headers.get(header);if(value)responseHeaders.set(header,value)}
  return new Response(upstream.body,{status:upstream.status===206?206:200,headers:responseHeaders});
}

function buildInstagramMediaEdge(accountId, includeChildren, limit) {
  const fields = includeChildren
    ? "id,caption,media_type,media_product_type,timestamp,permalink,media_url,thumbnail_url,children{media_type,media_url,thumbnail_url}"
    : "id,caption,media_type,media_product_type,timestamp,permalink,media_url,thumbnail_url";
  return "/" + encodeURIComponent(accountId) + "/media?fields=" + fields + "&limit=" + String(Math.max(1, Math.min(60, Number(limit) || 1)));
}

async function fetchInstagramMediaFeed(accountId, token, limit = 60) {
  try {
    const response = await graphGet(buildInstagramMediaEdge(accountId, true, limit), token);
    return { response, mode: "full", nestedMediaError: null };
  } catch (fullError) {
    try {
      const response = await graphGet(buildInstagramMediaEdge(accountId, false, limit), token);
      return { response, mode: "fallback", nestedMediaError: fullError?.metaError || null };
    } catch (fallbackError) {
      fallbackError.instagramMediaRead = {
        full: fullError?.metaError || null,
        fallback: fallbackError?.metaError || null
      };
      throw fallbackError;
    }
  }
}


async function graphDelete(path, token) {
  const url = new URL("https://graph.facebook.com/" + META_API_VERSION + path);
  url.searchParams.set("access_token", token);
  const response = await fetch(url.toString(), { method: "DELETE", headers: { accept: "application/json" } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.error) {
    const metaError=normalizeMetaGraphError(body.error||{});
    const error=new Error(formatMetaGraphError(metaError));
    error.metaError=metaError;
    throw error;
  }
  return body;
}


function insightNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return insightNumber(value.value);
  }
  return null;
}

function mapInsightTotals(data) {
  const totals = {};
  for (const metric of Array.isArray(data) ? data : []) {
    if (!metric || typeof metric.name !== "string") continue;
    const direct = insightNumber(metric.total_value);
    const first = Array.isArray(metric.values) && metric.values.length === 1
      ? insightNumber(metric.values[0]?.value)
      : null;
    if (direct !== null) totals[metric.name] = direct;
    else if (first !== null) totals[metric.name] = first;
  }
  return totals;
}

function mapInsightTrend(data) {
  const points = new Map();
  for (const metric of Array.isArray(data) ? data : []) {
    if (!metric || typeof metric.name !== "string" || !Array.isArray(metric.values)) continue;
    for (const entry of metric.values) {
      const value = insightNumber(entry?.value);
      const rawDate = entry?.end_time || entry?.timestamp;
      if (value === null || !rawDate) continue;
      const date = new Date(rawDate);
      if (Number.isNaN(date.getTime())) continue;
      const key = date.toISOString().slice(0, 10);
      if (!points.has(key)) points.set(key, { date: key });
      points.get(key)[metric.name] = value;
    }
  }
  return [...points.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function calculateEngagementRate(interactions, reach) {
  if (!Number.isFinite(interactions) || !Number.isFinite(reach) || reach <= 0) return null;
  return Math.round((interactions / reach) * 10000) / 100;
}

function insightsErrorMessage(error) {
  const code = Number(error?.metaError?.code);
  const message = error instanceof Error ? error.message : String(error || "");
  if (code === 200 || message.includes("(code 200)") || message.toLowerCase().includes("permission")) {
    return "Meta не разрешила читать Insights. Проверьте доступ instagram_manage_insights или instagram_business_manage_insights для способа авторизации приложения.";
  }
  if (code === 80002 || code === 80001 || message.includes("(code 80002)") || message.includes("(code 80001)")) {
    return "Meta временно ограничила частоту запросов. Подождите и обновите данные позже.";
  }
  if (code === 190 || message.includes("(code 190)")) {
    return "Meta отклонила токен доступа. Проверьте срок действия и настройки авторизации Instagram.";
  }
  return "Не удалось получить данные Instagram от Meta. Повторите попытку позже.";
}

async function persistAnalyticsSnapshots(env,instagramUserId,points){
  if(!env?.DB||!instagramUserId||!Array.isArray(points)||!points.length)return {saved:0,error:null};
  const valid=points.filter(point=>/^\d{4}-\d{2}-\d{2}$/.test(String(point.date||"")));
  let saved=0;
  try{
    for(let offset=0;offset<valid.length;offset+=25){
      const batch=valid.slice(offset,offset+25).map(point=>env.DB.prepare(
        "INSERT INTO social_analytics_daily_snapshots(instagram_user_id,snapshot_date,reach,views,accounts_engaged,total_interactions) VALUES(?,?,?,?,?,?) "+
        "ON CONFLICT(instagram_user_id,snapshot_date) DO UPDATE SET "+
        "reach=COALESCE(excluded.reach,social_analytics_daily_snapshots.reach),"+
        "views=COALESCE(excluded.views,social_analytics_daily_snapshots.views),"+
        "accounts_engaged=COALESCE(excluded.accounts_engaged,social_analytics_daily_snapshots.accounts_engaged),"+
        "total_interactions=COALESCE(excluded.total_interactions,social_analytics_daily_snapshots.total_interactions),"+
        "sampled_at=CURRENT_TIMESTAMP WHERE social_analytics_daily_snapshots.sampled_at<datetime('now','-1 hour')"
      ).bind(
        instagramUserId,point.date,
        Number.isFinite(point.reach)?Math.round(point.reach):null,
        Number.isFinite(point.views)?Math.round(point.views):null,
        Number.isFinite(point.accounts_engaged)?Math.round(point.accounts_engaged):null,
        Number.isFinite(point.total_interactions)?Math.round(point.total_interactions):null
      ));
      const results=await env.DB.batch(batch);
      saved+=(results||[]).reduce((sum,row)=>sum+Number(row.meta?.changes||0),0);
    }
    return {saved,error:null};
  }catch(_error){return {saved,error:"snapshot_write_failed"}}
}
async function readAnalyticsSnapshots(env,instagramUserId,days){
  if(!env?.DB||!instagramUserId)return [];
  try{
    const result=await env.DB.prepare(
      "SELECT snapshot_date AS date,reach,views,accounts_engaged,total_interactions,sampled_at "+
      "FROM social_analytics_daily_snapshots WHERE instagram_user_id=? "+
      "AND snapshot_date>=date('now',?) ORDER BY snapshot_date ASC"
    ).bind(instagramUserId,"-"+days+" days").all();
    return result.results||[];
  }catch(_error){return []}
}

function buildPreviousAnalyticsRange(currentSince,days){
  const duration=days*86400;
  // Meta's `until` timestamp is exclusive; the previous range ends exactly where the current range begins.
  return {since:currentSince-duration,until:currentSince};
}

function buildAccountInsightsQuery(metrics,since,until,period,metricType="total_value"){
  const names=Array.isArray(metrics)?metrics.filter(name=>typeof name==="string"&&name.trim()):[];
  if(!names.length)throw new Error("At least one Instagram account insight metric is required.");
  if(period!=="day")throw new Error("Instagram account Insights range requests must use period=day.");
  if(!["total_value","time_series"].includes(metricType))throw new Error("Unsupported Instagram insights metric_type.");
  if(metricType==="time_series"&&(names.length!==1||names[0]!=="reach")) {
    throw new Error("Meta account time_series currently supports reach only.");
  }
  if(!Number.isFinite(Number(since))||!Number.isFinite(Number(until))||Number(since)>Number(until)) {
    throw new Error("A valid Instagram insights date range is required.");
  }
  return new URLSearchParams({
    metric:names.join(","),
    period,
    metric_type:metricType,
    since:String(since),
    until:String(until)
  });
}

function splitAnalyticsRange(since,until,maxDays=30){
  const start=Number(since),end=Number(until),maxSeconds=Number(maxDays)*86400;
  if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||!Number.isFinite(maxSeconds)||maxSeconds<=0){
    throw new Error("A valid Instagram insights date range is required.");
  }
  const ranges=[];
  for(let cursor=start;cursor<end;){
    const next=Math.min(cursor+maxSeconds,end);
    ranges.push({since:cursor,until:next});
    cursor=next;
  }
  return ranges;
}

async function fetchAccountInsightRanges(accountId,metrics,ranges,token,metricType){
  return Promise.allSettled(ranges.map(range=>{
    const query=buildAccountInsightsQuery(metrics,range.since,range.until,"day",metricType);
    return graphGet("/"+encodeURIComponent(accountId)+"/insights?"+query.toString(),token);
  }));
}

function combineInsightRangeTotals(results,metricNames){
  const totals={};
  if(!Array.isArray(results)||!results.length)return totals;
  const mapped=results.map(result=>result?.status==="fulfilled"?mapInsightTotals(result.value?.data):null);
  for(const name of metricNames){
    if(mapped.some(chunk=>!chunk||!Number.isFinite(chunk[name])))continue;
    totals[name]=mapped.reduce((sum,chunk)=>sum+Number(chunk[name]),0);
  }
  return totals;
}

function combineInsightRangeTrends(results){
  const points=new Map();
  for(const result of Array.isArray(results)?results:[]){
    if(result?.status!=="fulfilled")continue;
    for(const point of mapInsightTrend(result.value?.data)){
      points.set(point.date,{...(points.get(point.date)||{}),...point});
    }
  }
  return [...points.values()].sort((a,b)=>a.date.localeCompare(b.date));
}

function insightRangeError(results){
  const errors=(Array.isArray(results)?results:[])
    .filter(result=>result?.status==="rejected")
    .map(result=>insightsErrorMessage(result.reason));
  return errors.length?[...new Set(errors)].join(" "):null;
}

function addDailyAdditiveAnalyticsTotals(summary,trend){
  const result={...(summary||{})};
  if(!Array.isArray(trend)||!trend.length)return result;
  for(const name of ["views","total_interactions"]){
    if(result[name]===undefined){
      const values=trend.map(point=>point?.[name]).filter(Number.isFinite);
      if(values.length)result[name]=values.reduce((total,value)=>total+value,0);
    }
  }
  // Reach and accounts_engaged are unique-account metrics; never sum daily values into range totals.
  return result;
}

function buildAnalyticsComparison(current,previous){
  const output={};
  for(const name of ["reach","views","accounts_engaged","total_interactions","profile_views","website_clicks","profile_links_taps"]){
    const currentValue=Number.isFinite(current?.[name])?Number(current[name]):null;
    const previousValue=Number.isFinite(previous?.[name])?Number(previous[name]):null;
    const available=currentValue!==null&&previousValue!==null;
    const delta=available?currentValue-previousValue:null;
    output[name]={
      current:currentValue,
      previous:previousValue,
      delta,
      changePercent:available&&previousValue!==0?Math.round(delta/previousValue*1000)/10:null
    };
  }
  return output;
}

async function getInstagramAnalytics(url, env) {
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"staging_test_account_id_missing",message:"Укажите отдельный тестовый Instagram Account ID в Staging binding accountId."},503);
  if (!env.META_SYSTEM_USER_ACCESS_TOKEN) {
    return json({ ok: false, error: "meta_token_missing", message: "Не настроен META_SYSTEM_USER_ACCESS_TOKEN." }, 503);
  }

  const days = Number(url.searchParams.get("days") || 30);
  if (![7, 30, 90].includes(days)) {
    return json({ ok: false, error: "invalid_analytics_range", message: "Допустимые периоды: 7, 30 или 90 дней." }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  const since = now - days * 86400;
  const until = now;
  const previousRange=buildPreviousAnalyticsRange(since,days);
  const token = env.META_SYSTEM_USER_ACCESS_TOKEN;
  const metrics = ["reach", "views", "accounts_engaged", "total_interactions"];
  const rangeMetrics=days===90?["views","total_interactions"]:metrics;
  const currentRanges=splitAnalyticsRange(since,until,30);

  let summary = {};
  let trend = [];
  let summaryError = null;
  let trendError = null;

  // Meta rejects account Insights queries spanning more than 30 days. Fetch
  // contiguous chunks, summing additive totals only and merging daily points.
  const [summaryResults,trendResults]=await Promise.all([
    fetchAccountInsightRanges(accountId,rangeMetrics,currentRanges,token,"total_value"),
    fetchAccountInsightRanges(accountId,["reach"],currentRanges,token,"time_series")
  ]);
  summary=combineInsightRangeTotals(summaryResults,rangeMetrics);
  summaryError=insightRangeError(summaryResults);
  trend=combineInsightRangeTrends(trendResults);
  trendError=insightRangeError(trendResults);

  // Meta only exposes the most recent 90 days, so a preceding 90-day range is
  // outside its retention window. Do not make doomed comparison requests.
  const comparisonAvailable=days<90;
  let previousSummary={},previousTrend=[],previousProfileMetrics={};
  let previousSummaryError=null,previousTrendError=null,previousProfileMetricsError=null;
  if(comparisonAvailable){
    const previousSummaryQuery=buildAccountInsightsQuery(metrics,previousRange.since,previousRange.until,"day","total_value");
    const previousTrendQuery=buildAccountInsightsQuery(["reach"],previousRange.since,previousRange.until,"day","time_series");
    const previousProfileQuery=buildAccountInsightsQuery(["profile_views","website_clicks","profile_links_taps"],previousRange.since,previousRange.until,"day","total_value");
    const [previousSummaryResult,previousTrendResult,previousProfileResult]=await Promise.allSettled([
      graphGet("/"+encodeURIComponent(accountId)+"/insights?"+previousSummaryQuery.toString(),token),
      graphGet("/"+encodeURIComponent(accountId)+"/insights?"+previousTrendQuery.toString(),token),
      graphGet("/"+encodeURIComponent(accountId)+"/insights?"+previousProfileQuery.toString(),token)
    ]);
    previousSummary=previousSummaryResult.status==="fulfilled"
      ?mapInsightTotals(previousSummaryResult.value.data):{};
    previousTrend=previousTrendResult.status==="fulfilled"
      ?mapInsightTrend(previousTrendResult.value.data):[];
    previousProfileMetrics=previousProfileResult.status==="fulfilled"
      ?mapInsightTotals(previousProfileResult.value.data):{};
    previousSummaryError=previousSummaryResult.status==="rejected"
      ?insightsErrorMessage(previousSummaryResult.reason):null;
    previousTrendError=previousTrendResult.status==="rejected"
      ?insightsErrorMessage(previousTrendResult.reason):null;
    previousProfileMetricsError=previousProfileResult.status==="rejected"
      ?insightsErrorMessage(previousProfileResult.reason):null;
  }
  previousSummary=addDailyAdditiveAnalyticsTotals(previousSummary,previousTrend);

  // Persist daily observations independently. Daily reach stays daily and is never
  // summed into a range-level unique reach value.
  const snapshotWrite=await persistAnalyticsSnapshots(env,accountId,trend);
  const storedTrend=await readAnalyticsSnapshots(env,accountId,days);
  const trendByDate=new Map(storedTrend.map(point=>[point.date,{
    date:point.date,
    reach:Number.isFinite(point.reach)?Number(point.reach):undefined,
    views:Number.isFinite(point.views)?Number(point.views):undefined,
    accounts_engaged:Number.isFinite(point.accounts_engaged)?Number(point.accounts_engaged):undefined,
    total_interactions:Number.isFinite(point.total_interactions)?Number(point.total_interactions):undefined
  }]));
  for(const point of trend){
    const previous=trendByDate.get(point.date)||{date:point.date};
    for(const key of ["reach","views","accounts_engaged","total_interactions"]){
      if(Number.isFinite(point[key]))previous[key]=point[key];
    }
    trendByDate.set(point.date,previous);
  }
  const liveTrendCount=trend.length;
  trend=[...trendByDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
  const historySource=liveTrendCount&&storedTrend.length?"merged":liveTrendCount?"live":storedTrend.length?"saved_snapshots":"unavailable";
  const historySampledAt=storedTrend.reduce((latest,point)=>!latest||String(point.sampled_at)>latest?String(point.sampled_at):latest,null);

  // Supplemental profile and interaction metrics are isolated from the core request,
  // so one unsupported optional metric cannot blank the existing analytics dashboard.
  let profile=null,profileError=null,profileMetrics={},profileMetricsError=null;
  const [profileResults,profileInsightResults]=await Promise.all([
    Promise.allSettled([graphGet("/"+encodeURIComponent(accountId)+"?fields=id,username,followers_count,media_count",token)]),
    fetchAccountInsightRanges(accountId,["profile_views","website_clicks","profile_links_taps","likes","comments","shares","saves"],currentRanges,token,"total_value")
  ]);
  const profileResult=profileResults[0];
  if(profileResult.status==="fulfilled"){
    const value=profileResult.value||{};
    profile={username:value.username||null,followersCount:Number.isFinite(Number(value.followers_count))?Number(value.followers_count):null,mediaCount:Number.isFinite(Number(value.media_count))?Number(value.media_count):null};
  }else profileError=insightsErrorMessage(profileResult.reason);
  profileMetrics=combineInsightRangeTotals(profileInsightResults,["profile_views","website_clicks","profile_links_taps","likes","comments","shares","saves"]);
  profileMetricsError=insightRangeError(profileInsightResults);

  // Derive only additive totals from actual daily observations when a range total is omitted.
  summary=addDailyAdditiveAnalyticsTotals(summary,trend);
  const comparisonMetrics=buildAnalyticsComparison(
    {...summary,...profileMetrics},
    {...previousSummary,...previousProfileMetrics}
  );

  let mediaItems = [];
  let mediaError = null;
  try {
    const media = await graphGet(
      "/" + encodeURIComponent(accountId) +
      "/media?fields=id,caption,media_type,media_product_type,timestamp,permalink&limit=8",
      token
    );

    const rawItems = Array.isArray(media.data) ? media.data : [];
    for (let index = 0; index < rawItems.length; index += 4) {
      const batch = rawItems.slice(index, index + 4);
      const results = await Promise.all(batch.map(async item => {
        const base = {
          id: String(item.id || ""),
          caption: String(item.caption || ""),
          mediaType: item.media_type || "UNKNOWN",
          productType: item.media_product_type || null,
          timestamp: item.timestamp || null,
          permalink: item.permalink || null,
          metrics: {},
          insightsError: null
        };
        if (!base.id) return base;

        const metricNames = "views,reach,total_interactions,likes,comments,saved,shares";
        const path = "/" + encodeURIComponent(base.id) + "/insights?metric=" + encodeURIComponent(metricNames);
        try {
          const insights = await graphGet(path, token);
          base.metrics = mapInsightTotals(insights.data);
        } catch (firstError) {
          // Keep a useful partial result when a placement does not expose every optional metric.
          try {
            const fallback = await graphGet(
              "/" + encodeURIComponent(base.id) + "/insights?metric=" + encodeURIComponent("views,reach,total_interactions"),
              token
            );
            base.metrics = mapInsightTotals(fallback.data);
            base.insightsError = insightsErrorMessage(firstError);
          } catch (fallbackError) {
            base.insightsError = insightsErrorMessage(fallbackError);
          }
        }

        base.engagementRate = calculateEngagementRate(
          base.metrics.total_interactions,
          base.metrics.reach
        );
        return base;
      }));
      mediaItems.push(...results);
    }
    mediaItems.sort((a, b) =>
      (b.metrics.total_interactions ?? -1) - (a.metrics.total_interactions ?? -1)
    );
  } catch (error) {
    mediaError = insightsErrorMessage(error);
  }

  return json({
    ok: true,
    generatedAt: new Date().toISOString(),
    range: { days, since, until },
    account: {
      metrics: summary,
      profile,
      profileMetrics,
      profileError,
      profileMetricsError,
      trend,
      summaryError,
      trendError
    },
    history: {
      source: historySource,
      storedDays: storedTrend.length,
      sampledAt: historySampledAt,
      snapshotsSaved: snapshotWrite.saved,
      snapshotError: snapshotWrite.error
    },
    comparison: {
      currentRange:{since,until},
      previousRange:comparisonAvailable?previousRange:null,
      unavailableReason:comparisonAvailable?null:"Meta Insights доступны только за последние 90 дней; предыдущие 90 дней нельзя запросить для сравнения.",
      metrics:comparisonMetrics,
      errors:{
        summary:previousSummaryError,
        trend:previousTrendError,
        profile:previousProfileMetricsError
      }
    },
    content: {
      items: mediaItems,
      error: mediaError
    },
    notes: {
      reach: summary.reach === undefined
        ? days===90
          ? "Meta не предоставляет единый уникальный охват сразу за 90 дней; дневные и 30-дневные уникальные значения нельзя складывать."
          : "Суммарный уникальный охват не предоставлен Meta для выбранного периода."
        : "Охват — уникальные аккаунты за выбранный период.",
      range:days===90
        ?"Запросы разбиты на три окна по 30 дней. Просмотры и взаимодействия суммированы; уникальный охват и вовлечённые аккаунты за все 90 дней отдельно не агрегируются."
        :null,
      engagementRate: "Взаимодействия / охват × 100; рассчитано по total_interactions."
    }
  });
}

function gridMediaPreview(item){
  const children=Array.isArray(item?.children?.data)?item.children.data:[];
  const firstChild=children.find(child=>child&&typeof child==="object"&&typeof (child.media_url||child.thumbnail_url)==="string");
  const isVideo=item?.media_type==="VIDEO"||item?.media_product_type==="REELS";
  const thumbnail=isVideo?(item.thumbnail_url||firstChild?.thumbnail_url||firstChild?.media_url):(item.media_url||firstChild?.media_url||firstChild?.thumbnail_url);
  return {
    id:String(item?.id||""),
    caption:String(item?.caption||""),
    mediaType:String(item?.media_type||"UNKNOWN"),
    productType:item?.media_product_type||null,
    timestamp:item?.timestamp||null,
    permalink:item?.permalink||null,
    thumbnailUrl:typeof thumbnail==="string"&&thumbnail.startsWith("https://")?thumbnail:null,
    videoUrl:isVideo&&typeof item?.media_url==="string"&&item.media_url.startsWith("https://")?item.media_url:null,
    childCount:children.length
  };
}
async function recordActivity(env,event){
  if(!env?.DB)return;
  const action=String(event?.action||"unknown").slice(0,80);
  const entityType=String(event?.entityType||"system").slice(0,40);
  const entityId=event?.entityId?String(event.entityId).slice(0,80):null;
  const summary=String(event?.summary||"").slice(0,240);
  const actor=String(event?.actor||"admin_api").slice(0,80);
  let metadata="{}";
  try{
    const raw=JSON.stringify(event?.metadata&&typeof event.metadata==="object"?event.metadata:{});
    if(raw&&raw.length<=1800)metadata=raw;
  }catch{}
  try{
    await env.DB.prepare(
      "INSERT INTO social_activity_log(id,actor,action,entity_type,entity_id,summary,metadata_json) VALUES(?,?,?,?,?,?,?)"
    ).bind(uuid(),actor,action,entityType,entityId,summary,metadata).run();
  }catch(_error){}
}
async function sendTelegramMessage(env,message){
  const token=env?.TELEGRAM_BOT_TOKEN,chatId=env?.TELEGRAM_CHAT_ID;
  if(!token||!chatId)return {sent:false,reason:"not_configured"};
  try{
    const response=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{
      method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({chat_id:chatId,text:String(message||"").slice(0,3500),disable_web_page_preview:true})
    });
    const body=await response.json().catch(()=>({}));
    return response.ok&&body.ok?{sent:true}:{sent:false,reason:"telegram_rejected"};
  }catch(_error){return {sent:false,reason:"telegram_unavailable"};}
}
async function createAdminNotification(env,notification){
  if(!env?.DB)return;
  const type=String(notification?.type||"info").slice(0,60);
  const title=String(notification?.title||"GlowRush Social").slice(0,120);
  const message=String(notification?.message||"").slice(0,320);
  const entityType=notification?.entityType?String(notification.entityType).slice(0,40):null;
  const entityId=notification?.entityId?String(notification.entityId).slice(0,80):null;
  let metadata="{}";
  try{
    const raw=JSON.stringify(notification?.metadata&&typeof notification.metadata==="object"?notification.metadata:{});
    if(raw&&raw.length<=1200)metadata=raw;
  }catch{}
  try{
    await env.DB.prepare(
      "INSERT INTO social_notifications(id,notification_type,title,message,entity_type,entity_id,metadata_json) VALUES(?,?,?,?,?,?,?)"
    ).bind(uuid(),type,title,message,entityType,entityId,metadata).run();
    if(["post.published","post.publish_failed","post.publish_unknown"].includes(type))await sendTelegramMessage(env,"GlowRush Social · "+title+"\n"+message);
  }catch(_error){}
}
async function listActivity(url,env){
  const limit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
  const offset=Math.min(5000,Math.max(0,Number(url.searchParams.get("offset")||0)||0));
  const result=await env.DB.prepare(
    "SELECT id,actor,action,entity_type,entity_id,summary,metadata_json,created_at FROM social_activity_log ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?"
  ).bind(limit,offset).all();
  const entries=(result.results||[]).map(row=>{
    let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
    return {...row,metadata};
  });
  return json({ok:true,entries,limit,offset,hasMore:entries.length===limit});
}
async function listAdminNotifications(url,env){
  const limit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||30)||30));
  const offset=Math.min(5000,Math.max(0,Number(url.searchParams.get("offset")||0)||0));
  const unreadOnly=url.searchParams.get("unread")==="1";
  const where=unreadOnly?"WHERE read_at IS NULL":"";
  const [items,count]=await Promise.all([
    env.DB.prepare(
      "SELECT id,notification_type,title,message,entity_type,entity_id,metadata_json,read_at,created_at FROM social_notifications "+
      where+" ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?"
    ).bind(limit,offset).all(),
    env.DB.prepare("SELECT COUNT(*) AS unread_count FROM social_notifications WHERE read_at IS NULL").first()
  ]);
  const notifications=(items.results||[]).map(row=>{
    let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
    return {...row,metadata,unread:!row.read_at};
  });
  return json({ok:true,notifications,unreadCount:Number(count?.unread_count||0),limit,offset,hasMore:notifications.length===limit});
}
async function markNotificationRead(notificationId,env){
  const result=await env.DB.prepare(
    "UPDATE social_notifications SET read_at=COALESCE(read_at,CURRENT_TIMESTAMP) WHERE id=?"
  ).bind(notificationId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"notification_not_found"},404);
  const count=await env.DB.prepare("SELECT COUNT(*) AS unread_count FROM social_notifications WHERE read_at IS NULL").first();
  return json({ok:true,read:true,unreadCount:Number(count?.unread_count||0)});
}
async function markAllNotificationsRead(env){
  const result=await env.DB.prepare("UPDATE social_notifications SET read_at=CURRENT_TIMESTAMP WHERE read_at IS NULL").run();
  return json({ok:true,updated:Number(result.meta?.changes||0),unreadCount:0});
}

function catalogRequestSignal(requestSignal){
  const timeoutSignal=AbortSignal.timeout(6000);
  return requestSignal?AbortSignal.any([requestSignal,timeoutSignal]):timeoutSignal;
}
async function searchGlowRushCatalog(url,requestSignal){
  const q=String(url.searchParams.get("q")||"").trim().slice(0,60);
  const locale=["ru","uz","en"].includes(url.searchParams.get("locale"))?url.searchParams.get("locale"):"ru";
  if(q.length<2)return json({ok:true,items:[]});
  try{
    const endpoint=new URL("https://glowrush.uz/api/search/suggest");
    endpoint.searchParams.set("q",q);endpoint.searchParams.set("locale",locale);
    const response=await fetch(endpoint.toString(),{
      headers:{accept:"application/json"},
      signal:catalogRequestSignal(requestSignal)
    });
    const body=await response.json().catch(()=>({}));
    if(!response.ok||body.success!==true)return json({ok:false,error:"catalog_unavailable",message:"Каталог GlowRush временно недоступен."},502);
    const products=Array.isArray(body.data?.products)?body.data.products:[];
    return json({ok:true,items:products.slice(0,8).map(product=>normalizeCatalogProduct(product,locale)).filter(Boolean)});
  }catch(error){
    if(error?.name==="TimeoutError")return json({ok:false,error:"catalog_timeout",message:"Каталог GlowRush отвечает слишком долго. Повторите поиск."},504);
    return json({ok:false,error:"catalog_unavailable",message:"Не удалось связаться с каталогом GlowRush."},502);
  }
}
async function getGlowRushProduct(productId,locale="ru",requestSignal){
  if(typeof productId!=="string"||!/^[A-Za-z0-9_-]{1,40}$/.test(productId))return null;
  const endpoint=new URL("https://glowrush.uz/api/products/by-ids");
  endpoint.searchParams.set("ids",productId);
  endpoint.searchParams.set("locale",["ru","uz","en"].includes(locale)?locale:"ru");
  const response=await fetch(endpoint.toString(),{
    headers:{accept:"application/json"},
    signal:catalogRequestSignal(requestSignal)
  });
  const body=await response.json().catch(()=>({}));
  if(!response.ok||body.success!==true||!Array.isArray(body.data))throw new Error("catalog_unavailable");
  return normalizeCatalogProduct(body.data[0],locale);
}

async function generateCaption(request,env){
  const body=await readAiJson(request);
  if(!body.ok)return aiRateLimitResponse(body);
  let input=body.value;
  let catalogProduct=null;
  if(input&&typeof input.productId==="string"){
    try{
      catalogProduct=await getGlowRushProduct(input.productId,input.language||"ru",request.signal);
    }catch(error){
      const timedOut=error?.name==="TimeoutError";
      return json({
        ok:false,
        error:timedOut?"catalog_timeout":"catalog_unavailable",
        message:timedOut?"Каталог GlowRush отвечает слишком долго. Попробуйте позже.":"Не удалось получить товар из каталога GlowRush. Попробуйте позже."
      },timedOut?504:502);
    }
    if(!catalogProduct)return json({ok:false,error:"catalog_product_not_found",message:"Товар не найден в актуальном каталоге GlowRush."},404);
    input={...input,productName:catalogProduct.brand?catalogProduct.brand+" "+catalogProduct.name:catalogProduct.name,
      details:[catalogProduct.shortDescription,String(input.details||"").trim()].filter(Boolean).join("\n").slice(0,1500)};
  }
  const normalized=normalizeCaptionRequest(input);
  if(!normalized.ok){
    const messages={
      product_name_required:"Укажите название продукта.",
      product_name_too_long:"Название продукта слишком длинное.",
      product_details_required:"Добавьте факты о продукте: назначение, текстуру или особенности из описания производителя.",
      product_details_too_long:"Описание продукта слишком длинное (максимум 1 500 символов).",
      audience_too_long:"Описание аудитории слишком длинное.",
      cta_too_long:"Призыв к действию слишком длинный."
    };
    return json({ok:false,error:normalized.error,message:messages[normalized.error]||"Проверьте данные продукта."},400);
  }
  if(!env.AI||typeof env.AI.run!=="function"){
    return json({ok:false,error:"ai_binding_missing",message:"Workers AI не подключён к этой среде."},503);
  }
  const rate=await consumeAiRequestLimit(request,env,"caption");
  const rateResponse=aiRateLimitResponse(rate);if(rateResponse)return rateResponse;
  const brandContext=await loadBrandContext(env);
  try{
    const result=await env.AI.run("@cf/zai-org/glm-4.7-flash",{
      messages:buildCaptionMessages({...normalized.value,brandContext}),
      max_completion_tokens:1100,
      temperature:0.65,
      stream:false
    });
    const parsed=normalizeCaptionModelOutput(result,normalized.value);
    if(!parsed.ok)return json({ok:false,error:"ai_response_invalid",message:"Модель вернула пустой или некорректный текст. Попробуйте ещё раз."},502);
    await recordActivity(env,{action:"ai.caption.generated",entityType:"ai_caption",summary:"Создана подпись с помощью AI",metadata:{language:normalized.value.language,format:normalized.value.format,style:normalized.value.style,length:normalized.value.length,model:"@cf/zai-org/glm-4.7-flash",productId:catalogProduct?.id||null,brandProfileVersion:brandContext.profileVersion,brandFacts:brandContext.factCount}});
    return json({
      ok:true,
      model:"@cf/zai-org/glm-4.7-flash",
      language:normalized.value.language,
      format:normalized.value.format,
      style:normalized.value.style,
      tone:normalized.value.tone,
      length:normalized.value.length,
      generatedAt:new Date().toISOString(),
      caption:parsed.value.caption,
      hashtags:parsed.value.hashtags,
      cta:parsed.value.cta,
      storyOverlay:parsed.value.storyOverlay,
      catalogProduct:catalogProduct?{id:catalogProduct.id,name:catalogProduct.name,brand:catalogProduct.brand,productUrl:catalogProduct.productUrl}:null,
      brandContext:{available:brandContext.available,profileVersion:brandContext.profileVersion,factCount:brandContext.factCount,warnings:brandContext.warnings}
    });
  }catch(_error){
    return json({ok:false,error:"ai_generation_failed",message:"Не удалось создать подпись. Проверьте доступность Workers AI и повторите попытку."},502);
  }
}

async function translateCaption(request,env){
  const body=await readAiJson(request);
  if(!body.ok)return aiRateLimitResponse(body);
  const input=body.value;
  const normalized=normalizeCaptionTranslationRequest(input);
  if(!normalized.ok){
    const messages={
      translation_caption_required:"Нет текста для перевода.",
      translation_caption_too_long:"Подпись слишком длинная для перевода.",
      translation_cta_too_long:"CTA превышает допустимую длину.",
      translation_story_overlay_too_long:"Текст Story overlay слишком длинный.",
      translation_product_name_too_long:"Название продукта слишком длинное.",
      translation_target_language_invalid:"Выберите язык перевода.",
      translation_language_unchanged:"Выбранный язык совпадает с исходным."
    };
    return json({ok:false,error:normalized.error,message:messages[normalized.error]||"Проверьте текст и язык перевода."},400);
  }
  if(!env.AI||typeof env.AI.run!=="function"){
    return json({ok:false,error:"ai_binding_missing",message:"Workers AI не подключён к этой среде."},503);
  }
  const rate=await consumeAiRequestLimit(request,env,"translation");
  const rateResponse=aiRateLimitResponse(rate);if(rateResponse)return rateResponse;
  try{
    const result=await env.AI.run("@cf/zai-org/glm-4.7-flash",{
      messages:buildCaptionTranslationMessages(normalized.value),
      max_completion_tokens:850,
      temperature:0.15,
      stream:false
    });
    const parsed=normalizeCaptionTranslationOutput(result,normalized.value);
    if(!parsed.ok)return json({ok:false,error:"ai_translation_invalid",message:"Модель вернула неполный перевод. Исходный текст сохранён; попробуйте ещё раз."},502);
    const identity=adminContext(request);
    await recordActivity(env,{
      actor:identity.name||identity.actor,
      action:"ai.caption.translated",
      entityType:"ai_caption",
      summary:"Переведена AI-подпись",
      metadata:{sourceLanguage:normalized.value.sourceLanguage,targetLanguage:normalized.value.targetLanguage,model:"@cf/zai-org/glm-4.7-flash"}
    });
    return json({
      ok:true,
      model:"@cf/zai-org/glm-4.7-flash",
      sourceLanguage:parsed.value.sourceLanguage,
      language:parsed.value.language,
      caption:parsed.value.caption,
      cta:parsed.value.cta,
      storyOverlay:parsed.value.storyOverlay,
      hashtags:parsed.value.hashtags,
      generatedAt:new Date().toISOString()
    });
  }catch(_error){
    return json({ok:false,error:"ai_translation_failed",message:"Не удалось перевести подпись. Проверьте доступность Workers AI и повторите попытку."},502);
  }
}

function parseCaptionVariantRow(row){
  let hashtags=[];
  try{const parsed=JSON.parse(row.hashtags_json||"[]");if(Array.isArray(parsed))hashtags=parsed.filter(value=>typeof value==="string").slice(0,12)}catch{}
  return {
    id:row.id,
    productName:row.product_name||"",
    language:row.language,
    format:row.format,
    style:row.style,
    length:row.length,
    caption:row.caption,
    cta:row.cta||"",
    hashtags,
    storyOverlay:row.story_overlay||"",
    variantType:row.variant_type||"generated",
    sourceLanguage:row.source_language||null,
    isFavorite:Number(row.is_favorite)===1,
    actorName:row.actor_name||"Administrator",
    canManage:Number(row.can_manage)===1,
    createdAt:row.created_at,
    updatedAt:row.updated_at
  };
}

async function listAiCaptionVariants(url,request,env){
  const rawLimit=Number(url.searchParams.get("limit")||30);
  const rawOffset=Number(url.searchParams.get("offset")||0);
  const limit=Number.isInteger(rawLimit)?Math.max(1,Math.min(50,rawLimit)):30;
  const offset=Number.isInteger(rawOffset)?Math.max(0,Math.min(10000,rawOffset)):0;
  const favoritesOnly=url.searchParams.get("favorites")==="1";
  const identity=adminContext(request);
  const canViewAll=["owner","admin","approver","viewer"].includes(identity.role);
  const createdBy=identity.id||"legacy_admin";
  const canManageAll=["owner","admin"].includes(identity.role);
  try{
    const result=await env.DB.prepare(
      "SELECT id,created_by,product_name,language,format,style,length,caption,cta,hashtags_json,story_overlay,"+
      "variant_type,source_language,is_favorite,actor_name,created_at,updated_at "+
      "FROM social_ai_caption_variants WHERE (?=0 OR is_favorite=1) "+
      "AND (?=1 OR created_by=?) "+
      "ORDER BY is_favorite DESC,created_at DESC,id DESC LIMIT ? OFFSET ?"
    ).bind(favoritesOnly?1:0,canViewAll?1:0,createdBy,limit+1,offset).all();
    const rows=result.results||[];
    const hasMore=rows.length>limit;
    const items=rows.slice(0,limit).map(row=>parseCaptionVariantRow({
      ...row,can_manage:canManageAll||row.created_by===createdBy?1:0
    }));
    return json({ok:true,items,limit,offset,hasMore});
  }catch(_error){
    return json({ok:false,error:"ai_history_not_ready",message:"Хранилище AI History доступно после применения staging-миграции 0007 к тестовой D1."},503);
  }
}

async function saveAiCaptionVariant(request,env){
  let input;
  try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeCaptionVariantRequest(input);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Проверьте текст, язык и параметры сохраняемого варианта."},400);
  const value=normalized.value,identity=adminContext(request),id=uuid();
  try{
    await env.DB.prepare(
      "INSERT INTO social_ai_caption_variants("+
      "id,created_by,actor_name,product_name,language,format,style,length,caption,cta,hashtags_json,"+
      "story_overlay,variant_type,source_language,is_favorite) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).bind(
      id,identity.id||"legacy_admin",identity.name||identity.actor||"Administrator",
      value.productName,value.language,value.format,value.style,value.length,value.caption,value.cta,
      JSON.stringify(value.hashtags),value.storyOverlay,value.variantType,value.sourceLanguage,value.isFavorite?1:0
    ).run();
    await recordActivity(env,{
      actor:identity.name||identity.actor,
      action:"ai.caption.saved",
      entityType:"ai_caption_variant",
      entityId:id,
      summary:"Сохранён вариант AI-подписи",
      metadata:{language:value.language,style:value.style,length:value.length,variantType:value.variantType}
    });
    return json({ok:true,item:{id,...value,canManage:true,actorName:identity.name||"Administrator",createdAt:new Date().toISOString()}},201);
  }catch(_error){
    return json({ok:false,error:"ai_history_not_ready",message:"Хранилище AI History доступно после применения staging-миграции 0007 к тестовой D1."},503);
  }
}

async function updateAiCaptionVariant(request,id,env){
  let input;
  try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  if(!input||typeof input!=="object"||Array.isArray(input)||typeof input.isFavorite!=="boolean"){
    return json({ok:false,error:"invalid_favorite_value",message:"Для изменения избранного передайте isFavorite: true или false."},400);
  }
  const identity=adminContext(request),isPrivileged=["owner","admin"].includes(identity.role);
  try{
    const result=await env.DB.prepare(
      "UPDATE social_ai_caption_variants SET is_favorite=?,updated_at=CURRENT_TIMESTAMP "+
      "WHERE id=? AND (?=1 OR created_by=?)"
    ).bind(input.isFavorite?1:0,id,isPrivileged?1:0,identity.id||"legacy_admin").run();
    if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"caption_variant_not_found"},404);
    await recordActivity(env,{
      actor:identity.name||identity.actor,
      action:"ai.caption.favorite.updated",
      entityType:"ai_caption_variant",
      entityId:id,
      summary:input.isFavorite?"AI-вариант добавлен в избранное":"AI-вариант удалён из избранного",
      metadata:{isFavorite:input.isFavorite}
    });
    return json({ok:true,id,isFavorite:input.isFavorite});
  }catch(_error){
    return json({ok:false,error:"ai_history_not_ready",message:"Хранилище AI History доступно после применения staging-миграции 0007 к тестовой D1."},503);
  }
}

async function deleteAiCaptionVariant(id,request,env){
  const identity=adminContext(request),isPrivileged=["owner","admin"].includes(identity.role);
  try{
    const result=await env.DB.prepare(
      "DELETE FROM social_ai_caption_variants WHERE id=? AND (?=1 OR created_by=?)"
    ).bind(id,isPrivileged?1:0,identity.id||"legacy_admin").run();
    if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"caption_variant_not_found"},404);
    await recordActivity(env,{
      actor:identity.name||identity.actor,
      action:"ai.caption.deleted",
      entityType:"ai_caption_variant",
      entityId:id,
      summary:"Удалён сохранённый AI-вариант"
    });
    return json({ok:true,id,deleted:true});
  }catch(_error){
    return json({ok:false,error:"ai_history_not_ready",message:"Хранилище AI History доступно после применения staging-миграции 0007 к тестовой D1."},503);
  }
}

async function getInstagramGridInsights(url,env){
  const ids=[...new Set((url.searchParams.get("ids")||"").split(",").map(value=>value.trim()).filter(Boolean))];
  if(!ids.length||ids.length>12||ids.some(id=>!/^[0-9]{5,30}$/.test(id)))return json({ok:false,error:"invalid_grid_insights_ids",message:"Запрашивайте от 1 до 12 корректных ID видео за один пакет."},400);
  const accountId=resolveInstagramAccountId(env),token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!accountId)return json({ok:false,error:"instagram_account_not_configured"},503);
  if(!token)return json({ok:false,error:"meta_token_missing"},503);
  const channel=await env.DB.prepare("SELECT id FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1").bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected"},409);
  let mediaResponse;
  try{mediaResponse=await graphGet("/"+encodeURIComponent(accountId)+"/media?fields=id,media_type,media_product_type&limit=100",token)}
  catch(error){return json({ok:false,error:"instagram_media_lookup_failed",message:insightsErrorMessage(error)},502)}
  const owned=new Set((Array.isArray(mediaResponse.data)?mediaResponse.data:[]).filter(item=>item&&item.id&&(item.media_type==="VIDEO"||item.media_type==="REELS"||item.media_product_type==="REELS")).map(item=>String(item.id)));
  const metricNames=["views","likes","comments","shares","reposts"],results=[];
  const makeResult=(id,totals,error=null)=>({
    id,views:Number.isFinite(totals.views)?Math.round(totals.views):null,
    likes:Number.isFinite(totals.likes)?Math.round(totals.likes):null,
    comments:Number.isFinite(totals.comments)?Math.round(totals.comments):null,
    shares:Number.isFinite(totals.shares)?Math.round(totals.shares):null,
    reposts:Number.isFinite(totals.reposts)?Math.round(totals.reposts):null,
    shareCount:Number.isFinite(totals.shares)?Math.round(totals.shares):Number.isFinite(totals.reposts)?Math.round(totals.reposts):null,error
  });
  const accepted=ids.filter(id=>owned.has(id));
  for(let offset=0;offset<accepted.length;offset+=4){
    const batch=accepted.slice(offset,offset+4);
    const settled=await Promise.all(batch.map(async id=>{
      try{
        const response=await graphGet("/"+encodeURIComponent(id)+"/insights?metric="+encodeURIComponent(metricNames.join(",")),token);
        return makeResult(id,mapInsightTotals(response.data));
      }catch(error){
        if(error?.metaError?.code===100){
          const values=await Promise.all(metricNames.map(async metric=>{
            try{const response=await graphGet("/"+encodeURIComponent(id)+"/insights?metric="+encodeURIComponent(metric),token);const totals=mapInsightTotals(response.data);return Number.isFinite(totals[metric])?Math.round(totals[metric]):null}
            catch{return null}
          }));
          const totals=Object.fromEntries(metricNames.map((metric,index)=>[metric,values[index]]));
          return makeResult(id,totals,values.some(Number.isFinite)?null:insightsErrorMessage(error));
        }
        return makeResult(id,{},insightsErrorMessage(error));
      }
    }));
    results.push(...settled);
  }
  for(const id of ids)if(!owned.has(id))results.push(makeResult(id,{},"Показатели доступны только для видео и Reels подключённого Instagram-аккаунта."));
  return json({ok:true,generatedAt:new Date().toISOString(),items:results});
}

async function getInstagramGridComments(request,url,env){
  const mediaId=String(url.searchParams.get("media_id")||"").trim();
  const after=String(url.searchParams.get("after")||"").trim();
  if(!/^[0-9]{5,30}$/.test(mediaId))return json({ok:false,error:"invalid_instagram_media_id"},400);
  if(after&&!/^[A-Za-z0-9+/_=-]{1,512}$/.test(after))return json({ok:false,error:"invalid_instagram_comments_cursor"},400);
  const identity=adminContext(request);
  if(!["owner","admin","editor","approver","viewer"].includes(identity.role))return json({ok:false,error:"forbidden"},403);
  const accountId=resolveInstagramAccountId(env),token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!accountId)return json({ok:false,error:"instagram_account_not_configured"},503);
  if(!token)return json({ok:false,error:"meta_token_missing"},503);
  if(!env.DB)return json({ok:false,error:"database_not_ready"},503);
  const channel=await env.DB.prepare("SELECT id FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1").bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected"},409);
  let feed;
  try{feed=await graphGet("/"+encodeURIComponent(accountId)+"/media?fields=id&limit=100",token)}
  catch(error){return json({ok:false,error:"instagram_media_lookup_failed",message:insightsErrorMessage(error)},502)}
  let owned=(Array.isArray(feed.data)?feed.data:[]).some(item=>String(item?.id||"")===mediaId);
  if(!owned){
    const row=await env.DB.prepare("SELECT 1 AS found FROM social_trial_reel_catalog WHERE channel_id=? AND instagram_account_id=? AND media_id=? AND deleted_at IS NULL LIMIT 1").bind(channel.id,accountId,mediaId).first().catch(()=>null);
    owned=Boolean(row?.found);
  }
  if(!owned)return json({ok:false,error:"instagram_media_not_owned"},404);
  try{
    const commentsPath="/"+encodeURIComponent(mediaId)+"/comments?fields=id,text,timestamp,username,like_count,hidden,comment_count,parent_id&limit=12"+(after?"&after="+encodeURIComponent(after):"");
    const response=await graphGet(commentsPath,token);
    const items=(Array.isArray(response.data)?response.data:[]).map(item=>({
      id:String(item.id||""),text:String(item.text||""),username:String(item.username||"Instagram user"),
      timestamp:item.timestamp||null,likeCount:Number.isFinite(Number(item.like_count))?Number(item.like_count):null,
      hidden:item.hidden===true,replyCount:Number.isFinite(Number(item.comment_count))?Number(item.comment_count):0,
      parentId:item.parent_id?String(item.parent_id):null
    })).filter(item=>item.id&&item.text);
    const nextAfter=typeof response.paging?.cursors?.after==="string"?response.paging.cursors.after:"";
    const hasMore=Boolean(response.paging?.next&&nextAfter);
    return json({ok:true,items,hasMore,nextAfter:hasMore?nextAfter:null,generatedAt:new Date().toISOString()},{headers:{"Cache-Control":"private, no-store, max-age=0"}});
  }catch(error){return json({ok:false,error:"instagram_comments_unavailable",message:insightsErrorMessage(error)},502)}
}
async function getInstagramGridCommentContext(request,mediaId,commentId,env,write=false){
  if(!/^[0-9]{5,30}$/.test(String(mediaId||"")))return {ok:false,response:json({ok:false,error:"invalid_instagram_media_id"},400)};
  if(!/^[0-9]{5,30}$/.test(String(commentId||"")))return {ok:false,response:json({ok:false,error:"invalid_instagram_comment_id"},400)};
  const identity=adminContext(request);
  const allowed=write?["owner","admin"]:["owner","admin","editor","approver","viewer"];
  if(!allowed.includes(identity.role))return {ok:false,response:json({ok:false,error:"forbidden",message:write?"Ответы и модерация доступны только владельцу и администраторам.":"forbidden"},403)};
  const accountId=resolveInstagramAccountId(env),token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!accountId)return {ok:false,response:json({ok:false,error:"instagram_account_not_configured"},503)};
  if(!token)return {ok:false,response:json({ok:false,error:"meta_token_missing"},503)};
  if(!env.DB)return {ok:false,response:json({ok:false,error:"database_not_ready"},503)};
  const channel=await env.DB.prepare("SELECT id FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1").bind(accountId).first();
  if(!channel?.id)return {ok:false,response:json({ok:false,error:"instagram_channel_not_connected"},409)};
  let owned=false;
  try{
    const feed=await graphGet("/"+encodeURIComponent(accountId)+"/media?fields=id&limit=100",token);
    owned=(Array.isArray(feed.data)?feed.data:[]).some(item=>String(item?.id||"")===String(mediaId));
  }catch(error){
    return {ok:false,response:json({ok:false,error:"instagram_media_lookup_failed",message:insightsErrorMessage(error)},502)};
  }
  if(!owned){
    const row=await env.DB.prepare("SELECT 1 AS found FROM social_trial_reel_catalog WHERE channel_id=? AND instagram_account_id=? AND media_id=? AND deleted_at IS NULL LIMIT 1").bind(channel.id,accountId,String(mediaId)).first().catch(()=>null);
    owned=Boolean(row?.found);
  }
  if(!owned)return {ok:false,response:json({ok:false,error:"instagram_media_not_owned"},404)};
  let comment;
  try{comment=await graphGet("/"+encodeURIComponent(commentId)+"?fields=id,hidden,media{id},parent_id",token)}
  catch(error){
    return {ok:false,response:json({ok:false,error:"instagram_comment_lookup_failed",message:insightsErrorMessage(error),metaCode:error?.metaError?.code??null,metaSubcode:error?.metaError?.subcode??null},502)};
  }
  if(String(comment.id||"")!==String(commentId)||String(comment.media?.id||"")!==String(mediaId))
    return {ok:false,response:json({ok:false,error:"instagram_comment_not_on_media"},404)};
  return {ok:true,accountId,token,channel,comment,identity};
}
async function getInstagramGridCommentReplies(request,url,env){
  const mediaId=String(url.searchParams.get("media_id")||"").trim();
  const commentId=String(url.searchParams.get("comment_id")||"").trim();
  const after=String(url.searchParams.get("after")||"").trim();
  if(after&&!/^[A-Za-z0-9+/_=-]{1,512}$/.test(after))return json({ok:false,error:"invalid_instagram_comments_cursor"},400);
  const context=await getInstagramGridCommentContext(request,mediaId,commentId,env,false);
  if(!context.ok)return context.response;
  try{
    const path="/"+encodeURIComponent(commentId)+"/replies?fields=id,text,timestamp,username,like_count,hidden,parent_id&limit=12"+(after?"&after="+encodeURIComponent(after):"");
    const response=await graphGet(path,context.token);
    const items=(Array.isArray(response.data)?response.data:[]).map(item=>({
      id:String(item.id||""),text:String(item.text||""),username:String(item.username||"Instagram user"),
      timestamp:item.timestamp||null,likeCount:Number.isFinite(Number(item.like_count))?Number(item.like_count):null,
      hidden:item.hidden===true,parentId:item.parent_id?String(item.parent_id):null
    })).filter(item=>item.id&&item.text);
    const nextAfter=typeof response.paging?.cursors?.after==="string"?response.paging.cursors.after:"";
    const hasMore=Boolean(response.paging?.next&&nextAfter);
    return json({ok:true,items,hasMore,nextAfter:hasMore?nextAfter:null},{headers:{"Cache-Control":"private, no-store, max-age=0"}});
  }catch(error){
    return json({ok:false,error:"instagram_comment_replies_unavailable",message:insightsErrorMessage(error),metaCode:error?.metaError?.code??null,metaSubcode:error?.metaError?.subcode??null},502);
  }
}
async function postInstagramGridCommentAction(request,env){
  const parsed=await readAiJson(request,8192);
  if(!parsed.ok)return json({ok:false,error:parsed.error},parsed.status);
  const input=parsed.value&&typeof parsed.value==="object"&&!Array.isArray(parsed.value)?parsed.value:{};
  const mediaId=String(input.mediaId||"").trim(),commentId=String(input.commentId||"").trim();
  const action=String(input.action||"").trim();
  if(!["reply","hide","unhide"].includes(action))return json({ok:false,error:"instagram_comment_action_invalid"},400);
  const context=await getInstagramGridCommentContext(request,mediaId,commentId,env,true);
  if(!context.ok)return context.response;
  if(action==="reply"){
    const message=typeof input.message==="string"?input.message.trim():"";
    if(!message||message.length>1000)return json({ok:false,error:"instagram_comment_reply_message_invalid",message:"Ответ должен содержать от 1 до 1000 символов."},400);
    if(context.comment.hidden===true)return json({ok:false,error:"instagram_hidden_comment_cannot_be_replied_to",message:"Сначала покажите комментарий, затем можно будет ответить."},409);
    try{
      const result=await graphPost("/"+encodeURIComponent(commentId)+"/replies",context.token,{message});
      return json({ok:true,action,commentId,replyId:result.id?String(result.id):null,generatedAt:new Date().toISOString()},{headers:{"Cache-Control":"private, no-store, max-age=0"}});
    }catch(error){
      const metaCode=error?.metaError?.code??null;
      return json({ok:false,error:"instagram_comment_reply_failed",message:Number(metaCode)===200?"Meta отклонила публичный ответ. Проверьте instagram_manage_comments, доступ System User к Instagram и ограничения Meta.":insightsErrorMessage(error),metaCode,metaSubcode:error?.metaError?.subcode??null},502);
    }
  }
  const desiredHidden=action==="hide";
  if(context.comment.hidden===desiredHidden)return json({ok:true,action,commentId,hidden:desiredHidden,unchanged:true});
  try{
    await graphPost("/"+encodeURIComponent(commentId)+"?hide="+String(desiredHidden),context.token,{});
    return json({ok:true,action,commentId,hidden:desiredHidden,generatedAt:new Date().toISOString()},{headers:{"Cache-Control":"private, no-store, max-age=0"}});
  }catch(error){
    const metaCode=error?.metaError?.code??null;
    return json({ok:false,error:"instagram_comment_moderation_failed",message:Number(metaCode)===200?"Meta отклонила модерацию. Проверьте instagram_manage_comments и доступ System User к публикации.":insightsErrorMessage(error),metaCode,metaSubcode:error?.metaError?.subcode??null},502);
  }
}
async function importInstagramTrialReels(request,env){
  const identity=adminContext(request);
  if(!["owner","admin"].includes(identity.role))return json({ok:false,error:"forbidden",message:"Импорт Trial Reels доступен только владельцу и администраторам."},403);
  const parsed=await readAiJson(request,16*1024);
  if(!parsed.ok)return json({ok:false,error:parsed.error},parsed.status);
  const input=parsed.value&&typeof parsed.value==="object"&&!Array.isArray(parsed.value)?parsed.value:{};
  const rawLinks=Array.isArray(input.permalinks)?input.permalinks:
    typeof input.permalinks==="string"?input.permalinks.split(/\r?\n/):
    typeof input.permalink==="string"?input.permalink.split(/\r?\n/):[];
  const links=rawLinks.map(value=>typeof value==="string"?value.trim():"").filter(Boolean);
  if(!links.length)return json({ok:false,error:"trial_reel_links_required",message:"Вставьте одну или несколько ссылок Instagram Reels."},400);
  if(links.length>25)return json({ok:false,error:"trial_reel_import_limit",message:"За один раз можно добавить не больше 25 ссылок."},400);
  const normalized=links.map((value,index)=>({index:index+1,...normalizeInstagramTrialReelPermalink(value)}));
  const invalid=normalized.filter(item=>!item.ok);
  if(invalid.length)return json({
    ok:false,error:"invalid_trial_reel_links",
    message:"Импорт не выполнен: проверьте ссылки в указанных строках. Нужны прямые ссылки вида instagram.com/reel/…",
    invalidLines:invalid.map(item=>({line:item.index,error:item.error}))
  },400);
  const unique=[...new Map(normalized.map(item=>[item.shortcode,item])).values()];
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"instagram_account_not_configured"},503);
  const channel=await env.DB.prepare(
    "SELECT id,external_account_id,username FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected"},409);
  const imported=[];
  const duplicates=[];
  for(const item of unique){
    const existing=await env.DB.prepare(
      "SELECT id FROM social_trial_reel_imports WHERE channel_id=? AND shortcode=? LIMIT 1"
    ).bind(channel.id,item.shortcode).first();
    const id=existing?.id||uuid();
    await env.DB.prepare(
      "INSERT INTO social_trial_reel_imports(id,channel_id,shortcode,permalink,caption,imported_by) VALUES(?,?,?,?,?,?) "+
      "ON CONFLICT(channel_id,shortcode) DO UPDATE SET permalink=excluded.permalink,updated_at=CURRENT_TIMESTAMP"
    ).bind(id,channel.id,item.shortcode,item.permalink,"Trial Reel · "+item.shortcode,String(identity.name||identity.actor||"admin").slice(0,120)).run();
    const entry={id,shortcode:item.shortcode,permalink:item.permalink};
    if(existing)duplicates.push(entry);else imported.push(entry);
  }
  await recordActivity(env,{
    actor:identity.name||identity.actor,
    action:"instagram.trial_reels.imported",
    entityType:"instagram_trial_reel_import",
    entityId:imported[0]?.id||duplicates[0]?.id||null,
    summary:"Добавлено ссылок Trial Reels: "+imported.length+"; уже существовало: "+duplicates.length+".",
    metadata:{added:imported.length,duplicates:duplicates.length,shortcodes:unique.map(item=>item.shortcode)}
  });
  return json({ok:true,added:imported.length,duplicates:duplicates.length,items:[...imported,...duplicates]},imported.length?201:200);
}

async function removeImportedInstagramTrialReel(request,importId,env){
  const identity=adminContext(request);
  if(!["owner","admin"].includes(identity.role))return json({ok:false,error:"forbidden"},403);
  if(!/^[0-9a-f-]{36}$/i.test(importId))return json({ok:false,error:"invalid_trial_reel_import_id"},400);
  const accountId=resolveInstagramAccountId(env);
  const channel=await env.DB.prepare(
    "SELECT id FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected"},409);
  const existing=await env.DB.prepare(
    "SELECT id,shortcode FROM social_trial_reel_imports WHERE id=? AND channel_id=? LIMIT 1"
  ).bind(importId,channel.id).first();
  if(!existing)return json({ok:false,error:"trial_reel_import_not_found"},404);
  await env.DB.prepare(
    "DELETE FROM social_trial_reel_imports WHERE id=? AND channel_id=?"
  ).bind(importId,channel.id).run();
  await recordActivity(env,{
    actor:identity.name||identity.actor,
    action:"instagram.trial_reels.unlinked",
    entityType:"instagram_trial_reel_import",
    entityId:importId,
    summary:"Удалена только импортированная ссылка Trial Reel "+existing.shortcode+".",
    metadata:{shortcode:existing.shortcode,instagramMediaDeleted:false}
  });
  return json({ok:true,removed:true,instagramMediaDeleted:false,message:"Ссылка удалена из GlowRush Social. Оригинальная публикация в Instagram не затронута."});
}

async function syncInstagramTrialReels(request,env){
  const identity=adminContext(request);
  if(!["owner","admin"].includes(identity.role))return json({ok:false,error:"forbidden",message:"Поиск и управление Trial Reels доступны только владельцу и администраторам."},403);
  if(!env.FETCHLAYER_API_KEY)return json({
    ok:false,error:"fetchlayer_not_configured",
    message:"Для автоматического поиска старых Trial Reels подключите бесплатный FetchLayer API key как секрет Worker FETCHLAYER_API_KEY."
  },503);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"instagram_account_not_configured"},503);
  const channel=await env.DB.prepare(
    "SELECT id,external_account_id,username FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected"},409);
  const username=String(channel.username||"").trim().replace(/^@/,"");
  if(!username)return json({ok:false,error:"instagram_username_missing",message:"Не удалось определить username подключённого Instagram-аккаунта."},409);
  const provider=await callFetchLayerTrialReels(env.FETCHLAYER_API_KEY,username);
  if(!provider.ok){
    const status=provider.error==="fetchlayer_api_key_invalid"?401:
      provider.error==="fetchlayer_limit_reached"?429:
      provider.error==="fetchlayer_request_failed"?502:503;
    const messages={
      fetchlayer_api_key_invalid:"FetchLayer отклонил API key. Проверьте секрет FETCHLAYER_API_KEY в Cloudflare.",
      fetchlayer_limit_reached:"Исчерпан бесплатный лимит или лимит тарифного плана FetchLayer.",
      fetchlayer_unavailable:provider.timedOut?"Поиск Trial Reels занял слишком много времени. Попробуйте ещё раз.":"FetchLayer временно недоступен. Попробуйте позже.",
      fetchlayer_request_failed:"FetchLayer вернул некорректный ответ. Попробуйте позже."
    };
    return json({
      ok:false,error:provider.error,message:messages[provider.error]||"Не удалось выполнить поиск Trial Reels.",
      ...(Number.isInteger(provider.providerStatus)?{providerStatus:provider.providerStatus}:{})
    },status);
  }
  const normalized=normalizeFetchLayerTrialReels(provider.payload,username,accountId);
  if(!normalized.ok){
    const messages={
      fetchlayer_account_mismatch:"FetchLayer вернул данные другого Instagram-аккаунта. Импорт остановлен для защиты публикаций.",
      fetchlayer_account_private:"FetchLayer сообщает, что профиль Instagram закрыт. Автоматический поиск недоступен.",
      fetchlayer_account_restricted:"Instagram ограничил публичный доступ к данным этого профиля.",
      fetchlayer_trial_reels_missing:"FetchLayer вернул неполный ответ без списка Trial Reels.",
      fetchlayer_scan_incomplete:"FetchLayer не подтвердил успешную проверку Trial Reels."
    };
    return json({ok:false,error:normalized.error,message:messages[normalized.error]||"Не удалось подтвердить список Trial Reels."},normalized.error==="fetchlayer_scan_incomplete"?503:422);
  }
  try{
    if(normalized.complete){
      await env.DB.prepare(
        "UPDATE social_trial_reel_catalog SET is_current_trial=0 WHERE channel_id=? AND instagram_account_id=? AND deleted_at IS NULL"
      ).bind(channel.id,accountId).run();
    }
    for(const item of normalized.items){
      await env.DB.prepare(
        "INSERT INTO social_trial_reel_catalog("+
        "id,channel_id,instagram_account_id,media_id,shortcode,permalink,caption,thumbnail_url,published_at,"+
        "like_count,comment_count,play_count,duration_seconds,is_current_trial,checked_through,last_checked_at"+
        ") VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP) "+
        "ON CONFLICT(channel_id,media_id) DO UPDATE SET "+
        "instagram_account_id=excluded.instagram_account_id,shortcode=excluded.shortcode,permalink=excluded.permalink,"+
        "caption=excluded.caption,thumbnail_url=excluded.thumbnail_url,published_at=excluded.published_at,"+
        "like_count=excluded.like_count,comment_count=excluded.comment_count,play_count=excluded.play_count,"+
        "duration_seconds=excluded.duration_seconds,is_current_trial=1,checked_through=excluded.checked_through,"+
        "last_checked_at=CURRENT_TIMESTAMP WHERE social_trial_reel_catalog.deleted_at IS NULL"
      ).bind(
        uuid(),channel.id,accountId,item.id,item.shortcode,item.permalink,item.caption,item.thumbnailUrl,item.timestamp,
        item.likeCount,item.commentCount,item.playCount,item.durationSeconds,1,normalized.checkedThrough
      ).run();
    }
    await recordActivity(env,{
      actor:identity.name||identity.actor,
      action:"instagram.trial_reels.synced",
      entityType:"instagram_trial_reel_catalog",
      entityId:channel.id,
      summary:"Синхронизировано Trial Reels: "+normalized.items.length+". Проверка "+(normalized.complete?"полная":"частичная")+".",
      metadata:{username,found:normalized.items.length,status:normalized.status,complete:normalized.complete,pagesFetched:normalized.pagesFetched,checkedThrough:normalized.checkedThrough}
    });
    return json({
      ok:true,username,status:normalized.status,complete:normalized.complete,
      checkedThrough:normalized.checkedThrough,since:normalized.since,
      found:normalized.items.length,pagesFetched:normalized.pagesFetched,notes:normalized.notes,
      message:normalized.complete?"Поиск Trial Reels завершён.":"Получена частичная выборка Trial Reels; непроверенная часть истории сохранена."
    },200);
  }catch(_error){
    return json({ok:false,error:"trial_reel_catalog_not_ready",message:"Хранилище Trial Reels ещё не готово. Проверьте миграцию D1 0015."},503);
  }
}

async function getInstagramGrid(env){
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"staging_test_account_id_missing"},503);
  const token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!token)return json({ok:false,error:"meta_token_missing",message:"Не настроен META_SYSTEM_USER_ACCESS_TOKEN."},503);
  const channel=await env.DB.prepare(
    "SELECT id,external_account_id,username FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected",message:"Сначала подключите настроенный Instagram-аккаунт."},409);

  const local=await env.DB.prepare(
    "SELECT p.id,p.caption,p.post_type,p.status,p.scheduled_at,p.created_at,p.trial_strategy,"+
    "t.status AS target_status,t.external_post_id,t.publish_lock_token,t.publish_lock_expires_at,"+
    "json_extract(t.media_ids_json,'$[0]') AS media_id,m.mime_type,m.original_filename "+
    "FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id AND t.channel_id=? "+
    "LEFT JOIN social_media m ON m.id=json_extract(t.media_ids_json,'$[0]') "+
    "WHERE p.status IN ('draft','scheduled') AND p.post_type!='story' "+
    "AND t.status IN ('pending','failed') "+
    "AND t.external_post_id IS NULL AND t.publish_lock_token IS NULL AND t.publish_lock_expires_at IS NULL "+
    "ORDER BY CASE WHEN p.status='scheduled' THEN 0 ELSE 1 END,p.scheduled_at ASC,p.created_at ASC LIMIT 100"
  ).bind(channel.id).all();
  const localItems=(local.results||[]).map(item=>({
    id:item.id,
    caption:item.caption||"",
    postType:item.post_type,
    status:item.status,
    scheduledAt:item.scheduled_at||null,
    createdAt:item.created_at,
    targetStatus:item.target_status||"pending",
    mediaId:item.media_id||null,
    mimeType:item.mime_type||null,
    filename:item.original_filename||null,
    isTrialReel:item.post_type==="reel"&&item.trial_strategy!=="none",
    trialGraduationStrategy:item.trial_strategy==="SS_PERFORMANCE"?"SS_PERFORMANCE":"MANUAL",
    editable:true
  }));
  const scheduled=localItems.filter(item=>item.status==="scheduled");
  const drafts=localItems.filter(item=>item.status==="draft");

  // Trial Reels stay discoverable in GlowRush's own history even while Instagram
  // keeps ungraduated trials out of the public profile feed. Their label is based
  // only on our persisted trial_strategy, never inferred from VIDEO/REELS.
  let trialReels=[];
  let trialMediaWarning=null;
  try{
    const trialResult=await env.DB.prepare(
      "SELECT p.id AS post_id,p.caption,p.trial_strategy,COALESCE(t.published_at,p.published_at) AS published_at,"+
      "t.external_post_id,json_extract(t.media_ids_json,'$[0]') AS media_id,m.mime_type,m.original_filename "+
      "FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id AND t.channel_id=? "+
      "LEFT JOIN social_media m ON m.id=json_extract(t.media_ids_json,'$[0]') "+
      "WHERE p.post_type='reel' AND p.trial_strategy IN ('MANUAL','SS_PERFORMANCE') "+
      "AND p.status='published' AND t.status='published' AND t.external_post_id IS NOT NULL "+
      "ORDER BY COALESCE(t.published_at,p.published_at) DESC LIMIT 60"
    ).bind(channel.id).all();
    const trialRows=(trialResult.results||[]).filter(row=>/^\d{5,30}$/.test(String(row.external_post_id||"")));
    for(let offset=0;offset<trialRows.length;offset+=8){
      const batch=trialRows.slice(offset,offset+8);
      const details=await Promise.allSettled(batch.map(row=>graphGet(
        "/"+encodeURIComponent(String(row.external_post_id))+"?fields=id,caption,media_type,media_product_type,timestamp,permalink,thumbnail_url,media_url",
        token
      )));
      details.forEach((result,index)=>{
        const row=batch[index],detail=result.status==="fulfilled"?(result.value||{}):{};
        if(result.status==="rejected")trialMediaWarning="Некоторые Trial Reels показаны без миниатюры: Meta не вернула детали отдельных медиа.";
        const media=gridMediaPreview({
          ...detail,
          id:String(row.external_post_id),
          caption:row.caption||detail.caption||"",
          media_type:detail.media_type||"VIDEO",
          media_product_type:detail.media_product_type||"REELS",
          timestamp:detail.timestamp||row.published_at||null
        });
        trialReels.push({
          ...media,
          postId:String(row.post_id),
          mediaId:row.media_id||null,
          mimeType:row.mime_type||"video/mp4",
          filename:row.original_filename||null,
          isTrialReel:true,
          trialGraduationStrategy:row.trial_strategy==="SS_PERFORMANCE"?"SS_PERFORMANCE":"MANUAL",
          origin:"glowrush_trial_publish"
        });
      });
    }
  }catch(_error){
    trialMediaWarning="Не удалось загрузить список Trial Reels из истории GlowRush Social.";
  }

  let trialScan={configured:Boolean(env.FETCHLAYER_API_KEY),lastSyncedAt:null,checkedThrough:null};
  try{
    const catalog=await env.DB.prepare(
      "SELECT media_id,shortcode,permalink,caption,thumbnail_url,published_at,like_count,comment_count,play_count,"+
      "duration_seconds,is_current_trial,checked_through,last_checked_at "+
      "FROM social_trial_reel_catalog WHERE channel_id=? AND instagram_account_id=? AND deleted_at IS NULL "+
      "ORDER BY COALESCE(published_at,last_checked_at) DESC LIMIT 120"
    ).bind(channel.id,accountId).all();
    const catalogRows=(catalog.results||[]).filter(row=>{
      const id=String(row.media_id||"");
      return id.length>=8&&id.length<=30&&[...id].every(char=>char>="0"&&char<="9")&&!row.thumbnail_url&&!trialReels.some(item=>String(item.id)===id);
    });
    for(let offset=0;offset<catalogRows.length;offset+=8){
      const batch=catalogRows.slice(offset,offset+8);
      const details=await Promise.allSettled(batch.map(row=>graphGet(
        "/"+encodeURIComponent(String(row.media_id))+"?fields=id,caption,media_type,media_product_type,timestamp,permalink,thumbnail_url,media_url",
        token
      )));
      details.forEach((result,index)=>{
        const row=batch[index];
        const detail=result.status==="fulfilled"&&result.value&&typeof result.value==="object"?result.value:{};
        const media=gridMediaPreview({
          ...detail,id:String(row.media_id),caption:row.caption||detail.caption||"",
          media_type:detail.media_type||"VIDEO",media_product_type:detail.media_product_type||"REELS",
          timestamp:detail.timestamp||row.published_at||null,
          thumbnail_url:detail.thumbnail_url||row.thumbnail_url||null
        });
        if(result.status==="rejected"||(!media.thumbnailUrl&&!media.videoUrl)){
          trialMediaWarning="Некоторые Trial Reels пока недоступны для предпросмотра: Instagram не вернул миниатюру или видеоссылку.";
        }
        trialReels.push({
          ...media,shortcode:String(row.shortcode||""),
          likeCount:Number.isSafeInteger(row.like_count)?row.like_count:null,
          commentCount:Number.isSafeInteger(row.comment_count)?row.comment_count:null,
          playCount:Number.isSafeInteger(row.play_count)?row.play_count:null,
          durationSeconds:Number.isFinite(row.duration_seconds)?row.duration_seconds:null,
          isTrialReel:true,isCurrentTrial:Number(row.is_current_trial)===1,
          origin:"fetchlayer_trial_reel_catalog",deleteAllowed:true,
          checkedThrough:row.checked_through||null,lastCheckedAt:row.last_checked_at||null
        });
        if(row.last_checked_at&&(!trialScan.lastSyncedAt||row.last_checked_at>trialScan.lastSyncedAt))trialScan.lastSyncedAt=row.last_checked_at;
        if(row.checked_through&&(!trialScan.checkedThrough||row.checked_through>trialScan.checkedThrough))trialScan.checkedThrough=row.checked_through;
      });
    }
  }catch(_error){
    trialMediaWarning="Хранилище найденных Trial Reels не готово. Примените D1-миграцию 0015.";
  }

  // Existing Trial Reels posted directly in Instagram can be registered by permalink.
  // Manual imports are clearly marked and never treated as Graph API-owned media for delete actions.
  try{
    const importedResult=await env.DB.prepare(
      "SELECT id,shortcode,permalink,caption,created_at FROM social_trial_reel_imports "+
      "WHERE channel_id=? ORDER BY created_at DESC LIMIT 60"
    ).bind(channel.id).all();
    for(const row of importedResult.results||[]){
      trialReels.push({
        id:"trial-import-"+String(row.id),
        importId:String(row.id),
        shortcode:String(row.shortcode),
        caption:row.caption||("Trial Reel · "+String(row.shortcode)),
        mediaType:"VIDEO",
        productType:"REELS",
        timestamp:null,
        importedAt:row.created_at||null,
        permalink:row.permalink,
        thumbnailUrl:null,
        isTrialReel:true,
        origin:"manual_link_import",
        deleteAllowed:false
      });
    }
  }catch(_error){
    trialMediaWarning="Не удалось прочитать импортированные Trial Reels. Проверьте миграцию хранилища Trial Reels.";
  }

  let current=[];
  let liveError=null;
  let partialNote=null;
  try{
    const feed=await fetchInstagramMediaFeed(channel.external_account_id,token,60);
    if(feed.mode==="fallback"){
      partialNote="Meta не вернула вложенные миниатюры каруселей; элементы альбомов запрашиваются отдельно.";
    }
    const response=feed.response;
    const raw=Array.isArray(response.data)?response.data:[];
    const carouselItems=raw.filter(item=>item?.media_type==="CAROUSEL_ALBUM"&&(!Array.isArray(item.children?.data)||!item.children.data.length));
    for(let offset=0;offset<carouselItems.length;offset+=4){
      const batch=carouselItems.slice(offset,offset+4);
      const results=await Promise.allSettled(batch.map(item=>graphGet(
        "/"+encodeURIComponent(String(item.id))+"/children?fields=id,media_type,media_url,thumbnail_url&limit=10",
        token
      )));
      results.forEach((result,index)=>{
        if(result.status==="fulfilled")batch[index].children=result.value;
        else partialNote="Некоторые миниатюры каруселей не удалось загрузить.";
      });
    }
    const knownTrialIds=new Set(trialReels.map(item=>String(item.id)));
    current=raw.filter(item=>item&&item.id&&!knownTrialIds.has(String(item.id))).map(gridMediaPreview);
    const missingPreview=raw.filter(item=>item&&item.id&&!knownTrialIds.has(String(item.id))&&
      (item.media_type==="VIDEO"||item.media_product_type==="REELS")&&
      !gridMediaPreview(item).thumbnailUrl&&!gridMediaPreview(item).videoUrl).slice(0,12);
    for(let offset=0;offset<missingPreview.length;offset+=4){
      const batch=missingPreview.slice(offset,offset+4);
      const details=await Promise.allSettled(batch.map(item=>graphGet(
        "/"+encodeURIComponent(String(item.id))+"?fields=id,caption,media_type,media_product_type,timestamp,permalink,thumbnail_url,media_url",
        token
      )));
      details.forEach((result,index)=>{
        if(result.status!=="fulfilled"){
          partialNote="Некоторые видео не получили миниатюры от Instagram. Откройте карточку, чтобы запросить предпросмотр повторно.";
          return;
        }
        const refreshed=gridMediaPreview(result.value||{});
        const target=current.find(item=>String(item.id)===String(batch[index].id));
        if(target){
          if(refreshed.thumbnailUrl)target.thumbnailUrl=refreshed.thumbnailUrl;
          if(refreshed.videoUrl)target.videoUrl=refreshed.videoUrl;
          if(refreshed.permalink)target.permalink=refreshed.permalink;
        }
      });
    }
    current.sort((a,b)=>new Date(b.timestamp||0)-new Date(a.timestamp||0));
  }catch(error){
    liveError=insightsErrorMessage(error);
  }
  return json({
    ok:true,
    generatedAt:new Date().toISOString(),
    account:{id:channel.external_account_id,username:channel.username||null},
    current,
    trialReels,
    trialScan,
    scheduled,
    drafts,
    liveError,
    partialNote:partialNote||trialMediaWarning,
    notes:{
      current:"Текущая сетка получена из Instagram Graph API.",
      planned:"В прогнозе запланированные публикации располагаются перед текущей сеткой в порядке будущего профиля.",
      pinned:"Закреплённые в Instagram публикации и ручное изменение сетки не моделируются."
    }
  });
}


function normalizeGridReorderInput(input){
  if(!input||typeof input!=="object"||Array.isArray(input)||!Array.isArray(input.postIds)){
    return {ok:false,error:"invalid_grid_reorder_input"};
  }
  const postIds=input.postIds.map(value=>typeof value==="string"?value.trim():"");
  if(postIds.length<2||postIds.length>100)return {ok:false,error:"grid_reorder_count_invalid"};
  if(postIds.some(id=>!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))){
    return {ok:false,error:"invalid_post_id"};
  }
  if(new Set(postIds).size!==postIds.length)return {ok:false,error:"duplicate_post_id"};
  return {ok:true,postIds};
}

function buildGridReorderPlan(rows,postIds,now=Date.now()){
  if(!Array.isArray(rows)||!Array.isArray(postIds))return {ok:false,error:"grid_reorder_set_changed"};
  if(rows.length!==postIds.length||rows.length<2||rows.length>100)return {ok:false,error:"grid_reorder_set_changed"};
  const byId=new Map();
  for(const row of rows){
    if(!row||typeof row.id!=="string"||byId.has(row.id))return {ok:false,error:"grid_reorder_set_changed"};
    if(row.status!=="scheduled"||!["pending","failed"].includes(row.target_status)||row.external_post_id||
       row.publish_lock_token||row.publish_lock_expires_at||
       (row.approval_status&&row.approval_status!=="approved")){
      return {ok:false,error:"grid_reorder_post_locked"};
    }
    const timestamp=Date.parse(row.scheduled_at||"");
    if(!Number.isFinite(timestamp))return {ok:false,error:"grid_reorder_schedule_invalid"};
    if(timestamp<now+60_000)return {ok:false,error:"grid_reorder_due_post"};
    byId.set(row.id,{...row,timestamp});
  }
  if(postIds.some(id=>!byId.has(id))||new Set(postIds).size!==postIds.length){
    return {ok:false,error:"grid_reorder_set_changed"};
  }
  const slots=[...byId.values()].sort((a,b)=>b.timestamp-a.timestamp);
  if(new Set(slots.map(row=>row.timestamp)).size!==slots.length){
    return {ok:false,error:"grid_schedule_slots_not_unique"};
  }
  const assignments=postIds.map((id,index)=>({id,scheduledAt:slots[index].scheduled_at}));
  const changed=assignments.some(item=>byId.get(item.id).scheduled_at!==item.scheduledAt);
  return {ok:true,changed,assignments};
}

async function reorderInstagramGrid(request,env){
  let input;
  try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeGridReorderInput(input);
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"staging_test_account_id_missing"},503);
  const channel=await env.DB.prepare(
    "SELECT id FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected",message:"Сначала подключите настроенный Instagram-аккаунт."},409);
  const rows=await env.DB.prepare(
    "SELECT p.id,p.status,p.approval_status,p.scheduled_at,"+
    "t.status AS target_status,t.external_post_id,t.publish_lock_token,t.publish_lock_expires_at "+
    "FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id "+
    "JOIN social_channels c ON c.id=t.channel_id "+
    "WHERE c.platform='instagram' AND c.status='connected' AND c.id=? "+
    "AND p.status='scheduled' AND p.post_type IN ('image','reel') AND p.scheduled_at IS NOT NULL "+
    "AND COALESCE(p.approval_status,'approved')='approved' "+
    "AND COALESCE(t.status,'pending') IN ('pending','failed') "+
    "AND t.external_post_id IS NULL AND t.publish_lock_token IS NULL AND t.publish_lock_expires_at IS NULL "+
    "ORDER BY p.scheduled_at DESC,p.created_at DESC LIMIT 101"
  ).bind(channel.id).all();
  if((rows.results||[]).length>100)return json({ok:false,error:"grid_reorder_limit_exceeded",message:"Слишком много запланированных публикаций для одной операции. Обновите очередь и повторите попытку."},409);
  const plan=buildGridReorderPlan(rows.results||[],normalized.postIds,Date.now());
  if(!plan.ok){
    const messages={
      grid_reorder_set_changed:"Очередь изменилась. Обновите Instagram Grid и повторите попытку.",
      grid_reorder_post_locked:"Одна из публикаций уже начала отправляться или недоступна для изменения.",
      grid_reorder_due_post:"В очереди есть публикация, время которой уже наступило или наступит менее чем через минуту. Обновите сетку.",
      grid_reorder_schedule_invalid:"Не удалось проверить время одной из публикаций.",
      grid_schedule_slots_not_unique:"У нескольких публикаций одинаковое время. Измените расписание в календаре перед перестановкой."
    };
    return json({ok:false,error:plan.error,message:messages[plan.error]||"Не удалось переставить публикации."},409);
  }
  if(!plan.changed)return json({ok:true,reordered:false,assignments:plan.assignments});
  const statement=env.DB.prepare(
    "WITH requested AS ("+
      "SELECT json_extract(value,'$.id') AS id,json_extract(value,'$.scheduledAt') AS scheduled_at FROM json_each(?)"+
    "), eligible AS ("+
      "SELECT DISTINCT p.id FROM requested r "+
      "JOIN social_posts p ON p.id=r.id "+
      "JOIN social_post_targets t ON t.post_id=p.id "+
      "JOIN social_channels c ON c.id=t.channel_id "+
      "WHERE c.platform='instagram' AND c.status='connected' AND c.id=? "+
      "AND p.status='scheduled' AND p.post_type IN ('image','reel') AND p.scheduled_at IS NOT NULL "+
      "AND COALESCE(p.approval_status,'approved')='approved' "+
      "AND COALESCE(t.status,'pending') IN ('pending','failed') "+
      "AND t.external_post_id IS NULL AND t.publish_lock_token IS NULL AND t.publish_lock_expires_at IS NULL "+
      "AND datetime(p.scheduled_at)>datetime('now','+1 minute') "+
      "AND NOT EXISTS ("+
        "SELECT 1 FROM social_post_targets blocked "+
        "JOIN social_channels blocked_channel ON blocked_channel.id=blocked.channel_id "+
        "WHERE blocked.post_id=p.id AND blocked_channel.platform='instagram' "+
        "AND (blocked.status NOT IN ('pending','failed') OR blocked.external_post_id IS NOT NULL "+
        "OR blocked.publish_lock_token IS NOT NULL OR blocked.publish_lock_expires_at IS NOT NULL)"+
      ")"+
    ") "+
    "UPDATE social_posts SET "+
      "scheduled_at=(SELECT requested.scheduled_at FROM requested WHERE requested.id=social_posts.id),"+
      "updated_at=CURRENT_TIMESTAMP "+
    "WHERE id IN (SELECT id FROM requested) "+
      "AND status='scheduled' AND scheduled_at IS NOT NULL "+
      "AND COALESCE(approval_status,'approved')='approved' "+
      "AND datetime(scheduled_at)>datetime('now','+1 minute') "+
      "AND (SELECT COUNT(*) FROM eligible)=(SELECT COUNT(*) FROM requested)"
  ).bind(JSON.stringify(plan.assignments),channel.id);
  const result=await statement.run();
  if(Number(result.meta?.changes||0)!==plan.assignments.length){
    return json({ok:false,error:"grid_reorder_conflict",message:"Очередь изменилась во время сохранения. Ни одна публикация не была переставлена; обновите сетку."},409);
  }
  const identity=adminContext(request);
  await recordActivity(env,{
    actor:identity.name||identity.actor,
    action:"grid.schedule.reordered",
    entityType:"instagram_grid",
    entityId:"scheduled",
    summary:"Изменён порядок запланированных публикаций",
    metadata:{count:plan.assignments.length,postIds:normalized.postIds}
  });
  return json({ok:true,reordered:true,assignments:plan.assignments});
}

async function graphPost(path, token, params) {
  const body = new URLSearchParams(params);
  body.set("access_token", token);
  const response = await fetch("https://graph.facebook.com/" + META_API_VERSION + path, {
    method: "POST",
    headers: {
      "accept": "application/json",
      "content-type": "application/x-www-form-urlencoded"
    },
    body
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    const metaError=normalizeMetaGraphError(data.error||{});
    const error=new Error(formatMetaGraphError(metaError));
    error.metaError=metaError;
    throw error;
  }
  return data;
}

async function listTeamMembers(env){
  const result=await env.DB.prepare("SELECT id,name,email,role,key_prefix,created_by,created_at,last_used_at,revoked_at FROM social_admin_users ORDER BY CASE WHEN revoked_at IS NULL THEN 0 ELSE 1 END,created_at DESC").all();
  return json({ok:true,members:result.results||[]});
}
async function createTeamMember(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeAdminInvite(input);if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const identity=adminContext(request),bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
  const token=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  const id=uuid(),hash=await digestAdminKey(token),prefix=token.slice(0,10),v=normalized.value;
  try{
    await env.DB.prepare("INSERT INTO social_admin_users(id,name,email,role,key_hash,key_prefix,created_by) VALUES(?,?,?,?,?,?,?)")
      .bind(id,v.name,v.email,v.role,hash,prefix,identity.name||identity.actor).run();
  }catch(error){
    if(String(error?.message||"").toLowerCase().includes("unique"))return json({ok:false,error:"admin_email_exists",message:"Этот адрес уже используется."},409);
    throw error;
  }
  await recordActivity(env,{actor:identity.name||identity.actor,action:"team.member.created",entityType:"admin",entityId:id,summary:"Добавлен участник команды",metadata:{role:v.role}});
  return json({ok:true,member:{id,name:v.name,email:v.email,role:v.role,keyPrefix:prefix},token,warning:"Ключ показывается только один раз. Скопируйте его сейчас."},201);
}
async function updateTeamMember(request,memberId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeAdminRoleUpdate(input);if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const current=await env.DB.prepare("SELECT id,name,email,role,revoked_at FROM social_admin_users WHERE id=? LIMIT 1").bind(memberId).first();
  if(!current||current.revoked_at)return json({ok:false,error:"team_member_not_found"},404);
  const allowed=["name","email","role"],fields=allowed.filter(key=>Object.hasOwn(normalized.value,key));
  if(!fields.length)return json({ok:false,error:"invalid_admin_role_update"},400);
  if(fields.every(key=>(current[key]??null)===(normalized.value[key]??null)))return json({ok:true,changed:false,member:{id:current.id,name:current.name,email:current.email,role:current.role}});
  const setClause=fields.map(key=>key+"=?").join(", "),params=fields.map(key=>normalized.value[key]);
  try{
    const result=await env.DB.prepare("UPDATE social_admin_users SET "+setClause+" WHERE id=? AND revoked_at IS NULL").bind(...params,memberId).run();
    if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"team_member_not_found"},404);
  }catch(error){
    const message=error instanceof Error?error.message:"";
    if(message.includes("UNIQUE constraint failed"))return json({ok:false,error:"admin_email_already_in_use"},409);
    throw error;
  }
  const identity=adminContext(request),updated={...current,...normalized.value};
  await recordActivity(env,{actor:identity.name||identity.actor,action:"team.member.updated",entityType:"admin",entityId:memberId,summary:"Обновлён профиль участника команды",metadata:{changedFields:fields}});
  return json({ok:true,changed:true,member:{id:updated.id,name:updated.name,email:updated.email,role:updated.role}});
}

async function revokeTeamMember(memberId,request,env){
  const identity=adminContext(request);
  const result=await env.DB.prepare("UPDATE social_admin_users SET revoked_at=COALESCE(revoked_at,CURRENT_TIMESTAMP) WHERE id=? AND revoked_at IS NULL").bind(memberId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"team_member_not_found"},404);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"team.member.revoked",entityType:"admin",entityId:memberId,summary:"Отозван доступ участника команды"});
  return json({ok:true,revoked:true});
}

async function listApprovals(env){
  const result=await env.DB.prepare(
    "SELECT r.id AS request_id,r.requested_by,r.created_at AS requested_at,p.id AS post_id,p.caption,p.post_type,p.scheduled_at,p.created_at,"+
    "json_extract(t.media_ids_json,'$[0]') AS media_id,m.mime_type,m.original_filename "+
    "FROM social_approval_requests r JOIN social_posts p ON p.id=r.post_id "+
    "LEFT JOIN social_post_targets t ON t.post_id=p.id LEFT JOIN social_media m ON m.id=json_extract(t.media_ids_json,'$[0]') "+
    "WHERE r.status='pending' ORDER BY r.created_at ASC LIMIT 100"
  ).all();
  return json({ok:true,items:result.results||[]});
}
async function reviewApproval(request,requestId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const decision=input.status==="approved"?"approved":input.status==="rejected"?"rejected":"";
  if(!decision)return json({ok:false,error:"invalid_approval_decision"},400);
  const note=typeof input.note==="string"?input.note.trim().slice(0,500):"";
  const identity=adminContext(request);
  const pending=await env.DB.prepare("SELECT id,post_id FROM social_approval_requests WHERE id=? AND status='pending'").bind(requestId).first();
  if(!pending)return json({ok:false,error:"approval_not_pending"},409);
  const result=await env.DB.batch([
    // Claim the post transition first. A competing decision can no longer
    // overwrite it after the approval request has left the pending state.
    env.DB.prepare(
      "UPDATE social_posts SET approval_status=?,status=CASE WHEN ?='approved' AND scheduled_at IS NOT NULL AND datetime(scheduled_at)>datetime('now') THEN 'scheduled' ELSE 'draft' END,updated_at=CURRENT_TIMESTAMP "+
      "WHERE id=? AND approval_status='pending' AND status IN ('draft','scheduled') "+
      "AND EXISTS(SELECT 1 FROM social_approval_requests r WHERE r.id=? AND r.post_id=social_posts.id AND r.status='pending')"
    ).bind(decision,decision,pending.post_id,requestId),
    env.DB.prepare(
      "UPDATE social_approval_requests SET status=?,reviewed_by=?,note=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' "+
      "AND EXISTS(SELECT 1 FROM social_posts p WHERE p.id=social_approval_requests.post_id AND p.approval_status=?)"
    ).bind(decision,identity.name||identity.actor,note,requestId,decision)
  ]);
  if(Number(result?.[0]?.meta?.changes||0)!==1||Number(result?.[1]?.meta?.changes||0)!==1){
    return json({ok:false,error:"approval_conflict"},409);
  }
  await recordActivity(env,{actor:identity.name||identity.actor,action:"post.approval."+decision,entityType:"post",entityId:pending.post_id,summary:decision==="approved"?"Публикация одобрена":"Публикация возвращена на доработку",metadata:{note}});
  await createAdminNotification(env,{type:"post.approval."+decision,title:decision==="approved"?"Публикация одобрена":"Публикация отклонена",message:note||"Статус согласования обновлён.",entityType:"post",entityId:pending.post_id});
  return json({ok:true,decision,postId:pending.post_id});
}

async function listCampaigns(env){
  const result=await env.DB.prepare(
    "SELECT c.*,COUNT(cp.post_id) AS post_count,(SELECT json_group_array(json_object('id',p.id,'caption',p.caption,'status',p.status,'post_type',p.post_type)) FROM social_campaign_posts cpx JOIN social_posts p ON p.id=cpx.post_id WHERE cpx.campaign_id=c.id) AS linked_posts_json FROM social_campaigns c LEFT JOIN social_campaign_posts cp ON cp.campaign_id=c.id GROUP BY c.id ORDER BY CASE c.status WHEN 'active' THEN 0 WHEN 'planned' THEN 1 ELSE 2 END,c.created_at DESC LIMIT 100"
  ).all();
  const campaigns=(result.results||[]).map(row=>{
    let linkedPosts=[];try{linkedPosts=JSON.parse(row.linked_posts_json||"[]")}catch{}
    return {...row,linked_posts:Array.isArray(linkedPosts)?linkedPosts:[]};
  });
  return json({ok:true,campaigns});
}

async function getCampaignPerformance(env){
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:true,available:false,reason:"instagram_account_not_configured",campaigns:[]});
  const token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!token)return json({ok:true,available:false,reason:"meta_token_missing",campaigns:[]});
  const channel=await env.DB.prepare(
    "SELECT id FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:true,available:false,reason:"instagram_channel_not_connected",campaigns:[]});

  const result=await env.DB.prepare(
    "SELECT c.id AS campaign_id,c.name AS campaign_name,c.status AS campaign_status,c.budget_uzs,"+
    "p.id AS post_id,p.caption,p.post_type,p.status AS post_status,"+
    "t.external_post_id,t.status AS target_status,COALESCE(t.published_at,p.published_at) AS published_at "+
    "FROM social_campaigns c "+
    "LEFT JOIN social_campaign_posts cp ON cp.campaign_id=c.id "+
    "LEFT JOIN social_posts p ON p.id=cp.post_id "+
    "LEFT JOIN social_post_targets t ON t.post_id=p.id AND t.channel_id=? "+
    "WHERE c.status!='archived' ORDER BY c.created_at DESC,p.published_at DESC LIMIT 1000"
  ).bind(channel.id).all();

  const campaigns=new Map();
  for(const row of result.results||[]){
    if(!campaigns.has(row.campaign_id)){
      campaigns.set(row.campaign_id,{
        id:row.campaign_id,name:row.campaign_name,status:row.campaign_status,
        budget_uzs:row.budget_uzs??null,posts:[]
      });
    }
    if(row.post_id){
      campaigns.get(row.campaign_id).posts.push({
        id:row.post_id,caption:row.caption||"",postType:row.post_type,
        status:row.post_status,targetStatus:row.target_status||null,
        publishedAt:row.published_at||null,
        externalPostId:typeof row.external_post_id==="string"&&row.external_post_id?row.external_post_id:null,
        metrics:null,insightsError:null
      });
    }
  }

  const byExternalId=new Map();
  for(const campaign of campaigns.values()){
    for(const post of campaign.posts){
      if(post.externalPostId&&/^\d{5,30}$/.test(post.externalPostId)&&!byExternalId.has(post.externalPostId)){
        byExternalId.set(post.externalPostId,post);
      }
    }
  }
  const uniqueIds=[...byExternalId.keys()],selectedIds=uniqueIds.slice(0,40),metricsById=new Map();
  for(let offset=0;offset<selectedIds.length;offset+=4){
    const batch=selectedIds.slice(offset,offset+4);
    const settled=await Promise.all(batch.map(async id=>{
      try{
        const response=await graphGet(
          "/"+encodeURIComponent(id)+"/insights?metric="+encodeURIComponent("views,reach,total_interactions,likes,comments,saved,shares"),
          token
        );
        return {id,metrics:mapInsightTotals(response.data),error:null};
      }catch(firstError){
        try{
          const fallback=await graphGet(
            "/"+encodeURIComponent(id)+"/insights?metric="+encodeURIComponent("views,reach,total_interactions"),
            token
          );
          return {id,metrics:mapInsightTotals(fallback.data),error:insightsErrorMessage(firstError)};
        }catch(fallbackError){
          return {id,metrics:{},error:insightsErrorMessage(fallbackError)};
        }
      }
    }));
    for(const item of settled)metricsById.set(item.id,item);
  }

  const output=[];
  for(const campaign of campaigns.values()){
    const posts=campaign.posts.map(post=>{
      const measured=post.externalPostId?metricsById.get(post.externalPostId):null;
      if(measured)return {...post,metrics:measured.metrics,insightsError:measured.error};
      if(post.externalPostId&&!/^\d{5,30}$/.test(post.externalPostId))return {...post,insightsError:"Внешний ID публикации не распознан."};
      return post;
    });
    output.push({
      id:campaign.id,name:campaign.name,status:campaign.status,budget_uzs:campaign.budget_uzs,
      post_count:posts.length,summary:summarizeCampaignPerformance(posts),posts
    });
  }
  const failedPosts=[...metricsById.values()].filter(item=>!Object.values(item.metrics||{}).some(Number.isFinite)).length;
  return json({
    ok:true,available:true,source:"instagram_graph_insights",generatedAt:new Date().toISOString(),
    coverage:{uniquePublishedPosts:uniqueIds.length,queriedPosts:selectedIds.length,limit:40,truncated:uniqueIds.length>selectedIds.length,failedPosts},
    campaigns:output,
    notes:{
      reach:"Сумма охвата отдельных публикаций; один и тот же человек может учитываться в нескольких публикациях.",
      budget:"Бюджет кампании — плановое значение, не фактические расходы.",
      attribution:"Показатели относятся к связанным публикациям Instagram. Продажи и выручка не атрибутируются."
    }
  });
}

async function createCampaign(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const n=normalizeCampaign(input);if(!n.ok)return json({ok:false,error:n.error},400);
  const id=uuid(),identity=adminContext(request),v=n.value;
  await env.DB.prepare("INSERT INTO social_campaigns(id,name,goal,starts_at,ends_at,budget_uzs,status,created_by) VALUES(?,?,?,?,?,?,?,?)")
    .bind(id,v.name,v.goal,v.startsAt,v.endsAt,v.budgetUZS,v.status,identity.name||identity.actor).run();
  await recordActivity(env,{actor:identity.name||identity.actor,action:"campaign.created",entityType:"campaign",entityId:id,summary:"Создана кампания",metadata:{status:v.status}});
  return json({ok:true,campaign:{id,...v}},201);
}
async function updateCampaign(request,campaignId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const current=await env.DB.prepare("SELECT * FROM social_campaigns WHERE id=?").bind(campaignId).first();
  if(!current)return json({ok:false,error:"campaign_not_found"},404);
  const normalized=normalizeCampaign({
    name:input.name===undefined?current.name:input.name,
    goal:input.goal===undefined?current.goal:input.goal,
    startsAt:input.startsAt===undefined?current.starts_at:input.startsAt,
    endsAt:input.endsAt===undefined?current.ends_at:input.endsAt,
    budgetUZS:input.budgetUZS===undefined?current.budget_uzs:input.budgetUZS,
    status:input.status===undefined?current.status:input.status
  });
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const v=normalized.value;
  await env.DB.prepare("UPDATE social_campaigns SET name=?,goal=?,starts_at=?,ends_at=?,budget_uzs=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
    .bind(v.name,v.goal,v.startsAt,v.endsAt,v.budgetUZS,v.status,campaignId).run();
  const identity=adminContext(request);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"campaign.updated",entityType:"campaign",entityId:campaignId,summary:"Обновлена кампания",metadata:{status:v.status}});
  return json({ok:true,campaign:{id:campaignId,...v}});
}
async function archiveCampaign(campaignId,request,env){
  const result=await env.DB.prepare("UPDATE social_campaigns SET status='archived',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status!='archived'").bind(campaignId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"campaign_not_found_or_archived"},404);
  const identity=adminContext(request);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"campaign.archived",entityType:"campaign",entityId:campaignId,summary:"Кампания архивирована"});
  return json({ok:true,archived:true});
}
async function linkCampaignPost(request,campaignId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const postId=typeof input.postId==="string"?input.postId:"";
  if(!/^[0-9a-f-]{36}$/i.test(postId))return json({ok:false,error:"invalid_post_id"},400);
  const campaign=await env.DB.prepare("SELECT id FROM social_campaigns WHERE id=? AND status!='archived'").bind(campaignId).first();
  if(!campaign)return json({ok:false,error:"campaign_not_found"},404);
  const post=await env.DB.prepare("SELECT id FROM social_posts WHERE id=?").bind(postId).first();
  if(!post)return json({ok:false,error:"post_not_found"},404);
  await env.DB.prepare("INSERT OR IGNORE INTO social_campaign_posts(campaign_id,post_id) VALUES(?,?)").bind(campaignId,postId).run();
  return json({ok:true,linked:true});
}
async function unlinkCampaignPost(campaignId,postId,env){
  await env.DB.prepare("DELETE FROM social_campaign_posts WHERE campaign_id=? AND post_id=?").bind(campaignId,postId).run();
  return json({ok:true,unlinked:true});
}

async function listCompetitors(env){
  const result=await env.DB.prepare(
    "SELECT c.*,COUNT(o.id) AS observation_count,MAX(o.observed_at) AS last_observed_at,(SELECT json_group_array(json_object('id',recent.id,'content_url',recent.content_url,'note',recent.note,'public_likes',recent.public_likes,'public_comments',recent.public_comments,'public_views',recent.public_views,'observed_at',recent.observed_at)) FROM (SELECT id,content_url,note,public_likes,public_comments,public_views,observed_at FROM social_competitor_observations WHERE competitor_id=c.id ORDER BY observed_at DESC LIMIT 8) recent) AS observations_json FROM social_competitors c LEFT JOIN social_competitor_observations o ON o.competitor_id=c.id GROUP BY c.id ORDER BY c.created_at DESC LIMIT 100"
  ).all();
  const competitors=(result.results||[]).map(row=>{
    let observations=[];try{observations=JSON.parse(row.observations_json||"[]")}catch{}
    return {...row,observations:Array.isArray(observations)?observations:[]};
  });
  return json({ok:true,competitors});
}
async function createCompetitor(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const n=normalizeCompetitor(input);if(!n.ok)return json({ok:false,error:n.error},400);
  const v=n.value,id=uuid(),identity=adminContext(request);
  try{
    await env.DB.prepare("INSERT INTO social_competitors(id,platform,handle,profile_url,notes,created_by) VALUES(?,?,?,?,?,?)")
      .bind(id,v.platform,v.handle,v.url,v.notes,identity.name||identity.actor).run();
  }catch(error){if(String(error?.message||"").toLowerCase().includes("unique"))return json({ok:false,error:"competitor_exists"},409);throw error;}
  await recordActivity(env,{actor:identity.name||identity.actor,action:"competitor.created",entityType:"competitor",entityId:id,summary:"Добавлен профиль для ручного мониторинга",metadata:{platform:v.platform}});
  return json({ok:true,competitor:{id,...v}},201);
}
async function addCompetitorObservation(request,competitorId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const n=normalizeObservation(input);if(!n.ok)return json({ok:false,error:n.error},400);
  const exists=await env.DB.prepare("SELECT id FROM social_competitors WHERE id=?").bind(competitorId).first();
  if(!exists)return json({ok:false,error:"competitor_not_found"},404);
  const v=n.value,id=uuid(),identity=adminContext(request);
  await env.DB.prepare("INSERT INTO social_competitor_observations(id,competitor_id,content_url,note,public_likes,public_comments,public_views,created_by) VALUES(?,?,?,?,?,?,?,?)")
    .bind(id,competitorId,v.contentUrl,v.note,v.likes,v.comments,v.views,identity.name||identity.actor).run();
  return json({ok:true,observation:{id,...v}},201);
}
async function updateCompetitor(request,competitorId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const current=await env.DB.prepare("SELECT * FROM social_competitors WHERE id=?").bind(competitorId).first();
  if(!current)return json({ok:false,error:"competitor_not_found"},404);
  const normalized=normalizeCompetitor({
    platform:input.platform===undefined?current.platform:input.platform,
    handle:input.handle===undefined?current.handle:input.handle,
    url:input.url===undefined?current.profile_url:input.url,
    notes:input.notes===undefined?current.notes:input.notes
  });
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const v=normalized.value;
  try{
    await env.DB.prepare("UPDATE social_competitors SET platform=?,handle=?,profile_url=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(v.platform,v.handle,v.url,v.notes,competitorId).run();
  }catch(error){if(String(error?.message||error).toLowerCase().includes("unique"))return json({ok:false,error:"competitor_exists"},409);throw error;}
  const identity=adminContext(request);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"competitor.updated",entityType:"competitor",entityId:competitorId,summary:"Обновлён профиль конкурента"});
  return json({ok:true,competitor:{id:competitorId,...v}});
}
async function deleteCompetitor(competitorId,env){
  const result=await env.DB.prepare("DELETE FROM social_competitors WHERE id=?").bind(competitorId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"competitor_not_found"},404);
  return json({ok:true,deleted:true});
}

async function listHashtagSets(env){
  const result=await env.DB.prepare("SELECT id,name,category,tags_json,uses_count,created_at,updated_at FROM social_hashtag_sets ORDER BY category,name LIMIT 200").all();
  return json({ok:true,sets:(result.results||[]).map(row=>({...row,tags:JSON.parse(row.tags_json||"[]")}))});
}
async function createHashtagSet(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const n=normalizeHashtagSet(input);if(!n.ok)return json({ok:false,error:n.error},400);
  const v=n.value,id=uuid(),identity=adminContext(request);
  await env.DB.prepare("INSERT INTO social_hashtag_sets(id,name,category,tags_json,created_by) VALUES(?,?,?,?,?)")
    .bind(id,v.name,v.category,JSON.stringify(v.tags),identity.name||identity.actor).run();
  await recordActivity(env,{actor:identity.name||identity.actor,action:"hashtags.created",entityType:"hashtag_set",entityId:id,summary:"Создан набор хештегов",metadata:{tagCount:v.tags.length}});
  return json({ok:true,set:{id,...v,uses_count:0}},201);
}
async function updateHashtagSet(request,setId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const current=await env.DB.prepare("SELECT * FROM social_hashtag_sets WHERE id=?").bind(setId).first();
  if(!current)return json({ok:false,error:"hashtag_set_not_found"},404);
  let currentTags=[];try{currentTags=JSON.parse(current.tags_json||"[]")}catch{}
  const normalized=normalizeHashtagSet({
    name:input.name===undefined?current.name:input.name,
    category:input.category===undefined?current.category:input.category,
    tags:input.tags===undefined?currentTags:input.tags
  });
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const v=normalized.value;
  await env.DB.prepare("UPDATE social_hashtag_sets SET name=?,category=?,tags_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
    .bind(v.name,v.category,JSON.stringify(v.tags),setId).run();
  const identity=adminContext(request);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"hashtags.updated",entityType:"hashtag_set",entityId:setId,summary:"Обновлён набор хештегов"});
  return json({ok:true,set:{id:setId,...v}});
}
async function useHashtagSet(setId,env){
  const result=await env.DB.prepare("UPDATE social_hashtag_sets SET uses_count=uses_count+1,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(setId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"hashtag_set_not_found"},404);
  const row=await env.DB.prepare("SELECT tags_json FROM social_hashtag_sets WHERE id=?").bind(setId).first();
  return json({ok:true,tags:JSON.parse(row?.tags_json||"[]")});
}
async function deleteHashtagSet(setId,env){
  const result=await env.DB.prepare("DELETE FROM social_hashtag_sets WHERE id=?").bind(setId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"hashtag_set_not_found"},404);
  return json({ok:true,deleted:true});
}

async function scheduleInsights(env){
  const result=await env.DB.prepare(
    "SELECT CAST(strftime('%w',datetime(published_at,'+5 hours')) AS INTEGER) AS weekday,CAST(strftime('%H',datetime(published_at,'+5 hours')) AS INTEGER) AS hour,COUNT(*) AS posts FROM social_posts WHERE status='published' AND published_at IS NOT NULL GROUP BY weekday,hour ORDER BY posts DESC LIMIT 50"
  ).all();
  return json({ok:true,...rankScheduleSlots(result.results||[]),timezone:"Asia/Tashkent",
    note:"Оценка основана на количестве уже опубликованных постов по времени, а не на гарантии охвата или вовлечённости."});
}

async function recyclePost(request,sourcePostId,env){
  let input={};try{input=await request.json()}catch{}
  const source=await env.DB.prepare(
    "SELECT p.id,p.caption,p.post_type,p.status,t.channel_id,t.media_ids_json,json_extract(t.media_ids_json,'$[0]') AS media_id FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id WHERE p.id=? AND p.status='published' AND t.status='published' LIMIT 1"
  ).bind(sourcePostId).first();
  if(!source)return json({ok:false,error:"recycle_source_not_found"},404);
  const media=await env.DB.prepare("SELECT id FROM social_media WHERE id=? AND is_deleting=0").bind(source.media_id).first();
  if(!media)return json({ok:false,error:"recycle_media_unavailable",message:"Исходный медиафайл удалён или недоступен."},409);
  const schedule=validateSchedule(input.scheduledAt);if(!schedule.ok)return json({ok:false,error:schedule.error},400);
  const identity=adminContext(request),needsApproval=identity.role==="editor",postId=uuid(),targetId=uuid();
  const caption=typeof input.caption==="string"?input.caption.trim():source.caption;
  if(caption.length>2200)return json({ok:false,error:"caption_too_long"},400);
  const status=needsApproval?"draft":schedule.status,approvalStatus=needsApproval?"pending":"approved";
  const results=await env.DB.batch([
    env.DB.prepare("INSERT INTO social_posts(id,caption,post_type,status,scheduled_at,approval_status) VALUES(?,?,?,?,?,?)")
      .bind(postId,caption,source.post_type,status,schedule.scheduledAt,approvalStatus),
    env.DB.prepare("INSERT INTO social_post_targets(id,post_id,channel_id,media_ids_json,status) VALUES(?,?,?,?,'pending')")
      .bind(targetId,postId,source.channel_id,source.media_ids_json),
    env.DB.prepare("INSERT INTO social_post_recycling(id,source_post_id,recycled_post_id,requested_by) VALUES(?,?,?,?)")
      .bind(uuid(),sourcePostId,postId,identity.name||identity.actor),
    env.DB.prepare("INSERT INTO social_approval_requests(id,post_id,requested_by,status) SELECT ?,?,?,'pending' WHERE ?=1")
      .bind(uuid(),postId,identity.name||identity.actor,needsApproval?1:0)
  ]);
  if(Number(results?.[0]?.meta?.changes||0)!==1)return json({ok:false,error:"recycle_failed"},409);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"post.recycled",entityType:"post",entityId:postId,summary:"Создан новый материал из опубликованного",metadata:{sourcePostId,approvalStatus}});
  return json({ok:true,post:{id:postId,sourcePostId,status,approvalStatus,caption,scheduledAt:schedule.scheduledAt}},201);
}

async function generateContentIdeas(request,env){
  const body=await readAiJson(request);
  if(!body.ok)return aiRateLimitResponse(body);
  const input=body.value;
  if(!input||typeof input!=="object"||Array.isArray(input))return json({ok:false,error:"invalid_ai_input"},400);
  const language=["ru","uz","en"].includes(input.language)?input.language:"ru";
  let product=null;
  if(input.productId){
    try{
      product=await getGlowRushProduct(input.productId,language,request.signal);
    }catch(error){
      const timedOut=error?.name==="TimeoutError";
      return json({
        ok:false,
        error:timedOut?"catalog_timeout":"catalog_unavailable",
        message:timedOut?"Каталог GlowRush отвечает слишком долго. Попробуйте позже.":"Не удалось получить товар из каталога GlowRush. Попробуйте позже."
      },timedOut?504:502);
    }
    if(!product)return json({ok:false,error:"catalog_product_not_found"},404);
  }
  const productName=String(product?(product.brand?product.brand+" "+product.name:product.name):(input.productName||"")).trim().slice(0,160);
  const productFacts=String(product?.shortDescription||input.productFacts||"").trim().slice(0,1000);
  const audience=String(input.audience||"").trim().slice(0,200);
  const campaignGoal=String(input.campaignGoal||"").trim().slice(0,200);
  const seasonalContext=String(input.seasonalContext||"").trim().slice(0,200);
  if(!productName)return json({ok:false,error:"product_name_required"},400);
  if(!env.AI||typeof env.AI.run!=="function")return json({ok:false,error:"ai_binding_missing"},503);
  const rate=await consumeAiRequestLimit(request,env,"ideas");
  const rateResponse=aiRateLimitResponse(rate);if(rateResponse)return rateResponse;
  const brandContext=await loadBrandContext(env);
  try{
    const output=await env.AI.run("@cf/zai-org/glm-4.7-flash",{messages:buildContentIdeasMessages({productName,productFacts,audience,campaignGoal,seasonalContext,language,brandContext}),max_completion_tokens:1200,temperature:0.7,stream:false});
    const parsed=normalizeContentIdeas(output);if(!parsed.ok)return json({ok:false,error:parsed.error},502);
    const identity=adminContext(request);
    await recordActivity(env,{actor:identity.name||identity.actor,action:"ai.content_ideas.generated",entityType:"ai_ideas",summary:"Созданы идеи контента с AI",metadata:{language,productId:product?.id||null,count:parsed.value.length}});
    return json({ok:true,ideas:parsed.value,product:product?{id:product.id,name:product.name,brand:product.brand,productUrl:product.productUrl}:null,brandContext:{available:brandContext.available,profileVersion:brandContext.profileVersion,factCount:brandContext.factCount,warnings:brandContext.warnings},generatedAt:new Date().toISOString()});
  }catch(_error){return json({ok:false,error:"ai_generation_failed",message:"Не удалось создать идеи. Проверьте Workers AI и повторите попытку."},502);}
}


function parseBrandProfileRow(row){
  if(!row)return null;
  let profile=null;
  try{profile=JSON.parse(row.profile_json)}catch{}
  return {...row,profile:profile&&typeof profile==="object"&&!Array.isArray(profile)?profile:null};
}
async function listBrandIntelligenceData(env){
  const [active,draft,versions,facts,factHistory]=await Promise.all([
    env.DB.prepare("SELECT id,profile_key,version,revision,record_status,profile_json,created_by,updated_by,published_by,published_at,created_at,updated_at FROM social_ai_brand_profiles WHERE profile_key='glowrush' AND record_status='active' LIMIT 1").first(),
    env.DB.prepare("SELECT id,profile_key,version,revision,record_status,profile_json,created_by,updated_by,published_at,created_at,updated_at FROM social_ai_brand_profiles WHERE profile_key='glowrush' AND record_status='draft' LIMIT 1").first(),
    env.DB.prepare("SELECT id,version,revision,record_status,created_by,updated_by,published_by,published_at,created_at,updated_at FROM social_ai_brand_profiles WHERE profile_key='glowrush' ORDER BY version DESC LIMIT 12").all(),
    env.DB.prepare("SELECT id,fact_key,version,category,title,fact_value,evidence_status,claim_policy,source_type,source_ref,verified_at,expires_at,created_by,created_at,updated_at FROM social_ai_brand_facts WHERE record_status='active' ORDER BY category,title LIMIT 100").all(),
    env.DB.prepare("SELECT id,fact_key,version,category,title,fact_value,evidence_status,claim_policy,source_type,source_ref,verified_at,expires_at,record_status,created_by,created_at,updated_at FROM social_ai_brand_facts ORDER BY updated_at DESC LIMIT 100").all()
  ]);
  return {
    active:parseBrandProfileRow(active),
    draft:parseBrandProfileRow(draft),
    versions:versions.results||[],
    facts:facts.results||[],
    factHistory:factHistory.results||[]
  };
}
async function getBrandIntelligence(env){
  if(!env?.DB)return json({ok:false,error:"database_not_ready"},503);
  try{
    const data=await listBrandIntelligenceData(env);
    return json({ok:true,...data});
  }catch(_error){
    return json({ok:false,error:"brand_intelligence_not_initialized",message:"Схема Brand Intelligence ещё не применена в этой среде."},503);
  }
}
async function readBrandJson(request,maxBytes=24000){
  const declared=Number(request.headers.get("Content-Length")||0);
  if(Number.isFinite(declared)&&declared>maxBytes)return {ok:false,status:413,error:"brand_payload_too_large"};
  let raw;try{raw=await request.text()}catch{return {ok:false,status:400,error:"invalid_json"}}
  if(new TextEncoder().encode(raw).byteLength>maxBytes)return {ok:false,status:413,error:"brand_payload_too_large"};
  try{return {ok:true,value:JSON.parse(raw)}}catch{return {ok:false,status:400,error:"invalid_json"}}
}
async function saveBrandProfileDraft(request,env){
  const body=await readBrandJson(request);
  if(!body.ok)return json({ok:false,error:body.error},body.status);
  const normalized=normalizeBrandProfile(body.value);
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const identity=adminContext(request),profileJson=JSON.stringify(normalized.value);
  try{
    const draft=await env.DB.prepare("SELECT id,version,revision FROM social_ai_brand_profiles WHERE profile_key='glowrush' AND record_status='draft' LIMIT 1").first();
    let id,version,revision;
    if(draft){
      id=draft.id;version=Number(draft.version);revision=Number(draft.revision||1)+1;
      await env.DB.prepare("UPDATE social_ai_brand_profiles SET profile_json=?,revision=?,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND record_status='draft'")
        .bind(profileJson,revision,identity.name||identity.actor,id).run();
    }else{
      const next=await env.DB.prepare("SELECT COALESCE(MAX(version),0)+1 AS next_version FROM social_ai_brand_profiles WHERE profile_key='glowrush'").first();
      id=uuid();version=Number(next?.next_version)||1;revision=1;
      await env.DB.prepare("INSERT INTO social_ai_brand_profiles(id,profile_key,version,revision,record_status,profile_json,created_by,updated_by) VALUES(?,'glowrush',?,1,'draft',?,?,?)")
        .bind(id,version,profileJson,identity.name||identity.actor,identity.name||identity.actor).run();
    }
    await recordActivity(env,{actor:identity.name||identity.actor,action:"brand.profile.draft_saved",entityType:"brand_profile",entityId:id,summary:"Сохранён черновик профиля GlowRush",metadata:{version,revision}});
    const data=await listBrandIntelligenceData(env);
    return json({ok:true,...data});
  }catch(_error){
    return json({ok:false,error:"brand_profile_save_conflict",message:"Не удалось сохранить черновик. Обновите Brand Intelligence и повторите попытку."},409);
  }
}
async function publishBrandProfile(request,env){
  const identity=adminContext(request);
  try{
    const draft=await env.DB.prepare("SELECT id,version FROM social_ai_brand_profiles WHERE profile_key='glowrush' AND record_status='draft' LIMIT 1").first();
    if(!draft)return json({ok:false,error:"brand_profile_draft_missing",message:"Сначала сохраните черновик профиля."},409);
    const results=await env.DB.batch([
      env.DB.prepare("UPDATE social_ai_brand_profiles SET record_status='archived',updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE profile_key='glowrush' AND record_status='active' AND EXISTS (SELECT 1 FROM social_ai_brand_profiles draft WHERE draft.id=? AND draft.profile_key='glowrush' AND draft.record_status='draft')").bind(identity.name||identity.actor,draft.id),
      env.DB.prepare("UPDATE social_ai_brand_profiles SET record_status='active',published_by=?,published_at=CURRENT_TIMESTAMP,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND record_status='draft'").bind(identity.name||identity.actor,identity.name||identity.actor,draft.id)
    ]);
    if(Number(results?.[1]?.meta?.changes||0)!==1)return json({ok:false,error:"brand_profile_publish_conflict"},409);
    await recordActivity(env,{actor:identity.name||identity.actor,action:"brand.profile.published",entityType:"brand_profile",entityId:draft.id,summary:"Опубликована версия Brand Profile",metadata:{version:Number(draft.version)}});
    return await getBrandIntelligence(env);
  }catch(_error){
    return json({ok:false,error:"brand_profile_publish_failed"},500);
  }
}
async function createBrandFact(request,env){
  const body=await readBrandJson(request);
  if(!body.ok)return json({ok:false,error:body.error},body.status);
  const normalized=normalizeBrandFact(body.value);
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const identity=adminContext(request),id=uuid(),factKey=uuid(),v=normalized.value;
  try{
    await env.DB.prepare(
      "INSERT INTO social_ai_brand_facts(id,fact_key,version,category,title,fact_value,evidence_status,claim_policy,source_type,source_ref,verified_at,expires_at,record_status,created_by,updated_by) "+
      "VALUES(?,?,1,?,?,?,?,?,?,?,?,?,'active',?,?)"
    ).bind(id,factKey,v.category,v.title,v.factValue,v.evidenceStatus,v.claimPolicy,v.sourceType,v.sourceRef,v.verifiedAt,v.expiresAt,identity.name||identity.actor,identity.name||identity.actor).run();
    await recordActivity(env,{actor:identity.name||identity.actor,action:"brand.fact.created",entityType:"brand_fact",entityId:id,summary:"Добавлен факт в Brand Intelligence",metadata:{category:v.category,evidenceStatus:v.evidenceStatus,claimPolicy:v.claimPolicy}});
    return json({ok:true,fact:{id,factKey,version:1,...v,recordStatus:"active"}},201);
  }catch(_error){
    return json({ok:false,error:"brand_fact_create_conflict",message:"Не удалось сохранить факт. Проверьте данные и повторите попытку."},409);
  }
}
async function updateBrandFact(request,factId,env){
  const body=await readBrandJson(request);
  if(!body.ok)return json({ok:false,error:body.error},body.status);
  const normalized=normalizeBrandFact(body.value);
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const current=await env.DB.prepare("SELECT fact_key,version FROM social_ai_brand_facts WHERE id=? AND record_status='active'").bind(factId).first();
  if(!current)return json({ok:false,error:"brand_fact_not_found"},404);
  const identity=adminContext(request),id=uuid(),v=normalized.value,version=Number(current.version)+1;
  try{
    const results=await env.DB.batch([
      env.DB.prepare("UPDATE social_ai_brand_facts SET record_status='superseded',updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND record_status='active'").bind(identity.name||identity.actor,factId),
      env.DB.prepare(
        "INSERT INTO social_ai_brand_facts(id,fact_key,version,category,title,fact_value,evidence_status,claim_policy,source_type,source_ref,verified_at,expires_at,record_status,created_by,updated_by) "+
        "VALUES(?,?,?,?,?,?,?,?,?,?,?,?, 'active',?,?)"
      ).bind(id,current.fact_key,version,v.category,v.title,v.factValue,v.evidenceStatus,v.claimPolicy,v.sourceType,v.sourceRef,v.verifiedAt,v.expiresAt,identity.name||identity.actor,identity.name||identity.actor)
    ]);
    if(Number(results?.[0]?.meta?.changes||0)!==1)return json({ok:false,error:"brand_fact_update_conflict"},409);
    await recordActivity(env,{actor:identity.name||identity.actor,action:"brand.fact.updated",entityType:"brand_fact",entityId:id,summary:"Обновлена версия факта Brand Intelligence",metadata:{category:v.category,version,evidenceStatus:v.evidenceStatus}});
    return json({ok:true,fact:{id,factKey:current.fact_key,version,...v,recordStatus:"active"}});
  }catch(_error){
    return json({ok:false,error:"brand_fact_update_conflict"},409);
  }
}
async function archiveBrandFact(factId,request,env){
  const identity=adminContext(request);
  const result=await env.DB.prepare("UPDATE social_ai_brand_facts SET record_status='archived',updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND record_status='active'")
    .bind(identity.name||identity.actor,factId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"brand_fact_not_found"},404);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"brand.fact.archived",entityType:"brand_fact",entityId:factId,summary:"Факт архивирован в Brand Intelligence"});
  return json({ok:true,archived:true});
}
async function loadBrandContext(env){
  if(!env?.DB)return buildBrandContext(null,[]);
  try{
    const [profile,facts]=await Promise.all([
      env.DB.prepare("SELECT version,profile_json FROM social_ai_brand_profiles WHERE profile_key='glowrush' AND record_status='active' LIMIT 1").first(),
      env.DB.prepare("SELECT id,fact_key,version,category,title,fact_value,evidence_status,claim_policy,source_type,source_ref,verified_at,expires_at,record_status FROM social_ai_brand_facts WHERE record_status='active' ORDER BY category,title LIMIT 100").all()
    ]);
    return buildBrandContext(profile,facts.results||[]);
  }catch(_error){
    return {available:false,profileVersion:null,profile:null,facts:[],hypotheses:[],claims:{approved:[],prohibited:[],pendingReview:[]},sources:[],factCount:0,warnings:["brand_intelligence_not_initialized"]};
  }
}

async function integrationStatus(env){
  const result=await env.DB.prepare("SELECT id,platform,username,page_name,status,updated_at FROM social_channels ORDER BY platform,created_at").all();
  return json({ok:true,telegram:{configured:Boolean(env.TELEGRAM_BOT_TOKEN&&env.TELEGRAM_CHAT_ID)},
    catalog:{configured:true,origin:"https://glowrush.uz"},
    channels:(result.results||[]).map(channel=>({...channel,
      publishingSupported:channel.platform==="instagram"&&channel.status==="connected",
      note:channel.platform==="instagram"?"Публикация фото и Reels включена.":channel.platform==="facebook"?"Подключение есть в схеме, но публикация в Facebook ещё не включена.":"Подключение есть в схеме, но публикация в Threads ещё не включена."
    }))});
}
async function deleteInstagramMedia(request,mediaId,env) {
  const identity=adminContext(request);
  if(!["owner","admin"].includes(identity.role))return json({ok:false,error:"forbidden",message:"Удаление опубликованных материалов доступно только владельцу и администраторам."},403);
  if(!isValidInstagramMediaId(mediaId))return json({ok:false,error:"invalid_instagram_media_id"},400);
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  if(input?.confirmed!==true)return json({ok:false,error:"instagram_delete_confirmation_required",message:"Для удаления требуется явное подтверждение действия."},400);
  if(!env.DB)return json({ok:false,error:"database_not_ready"},503);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"instagram_account_not_configured"},503);
  const readToken=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!readToken)return json({
    ok:false,
    error:"instagram_grid_read_token_missing",
    phase:"ownership_check",
    message:"Для проверки принадлежности публикации не настроен META_SYSTEM_USER_ACCESS_TOKEN. Токен удаления не использовался."
  },503);
  const deleteToken=env.META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN;
  if(!deleteToken)return json({
    ok:false,
    error:"instagram_delete_user_token_missing",
    phase:"instagram_delete",
    message:"Для удаления нужен отдельный Facebook User Access Token с instagram_manage_contents. META_SYSTEM_USER_ACCESS_TOKEN используется только для чтения Grid и не заменяет токен удаления."
  },503);
  const channel=await env.DB.prepare(
    "SELECT id,external_account_id,username FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1"
  ).bind(accountId).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected",message:"Подключённый Instagram-аккаунт не найден."},409);
  const trialRecord=await env.DB.prepare(
    "SELECT media_id,shortcode,permalink FROM social_trial_reel_catalog "+
    "WHERE channel_id=? AND instagram_account_id=? AND media_id=? AND deleted_at IS NULL LIMIT 1"
  ).bind(channel.id,accountId,mediaId).first();
  let media;
  if(trialRecord){
    try{
      media=await graphGet("/"+encodeURIComponent(mediaId)+"?fields=id,media_type,media_product_type,timestamp,permalink",readToken);
    }catch(error){
      const metaError=error?.metaError||{};
      const failure=normalizeInstagramMediaReadError(metaError);
      return json({ok:false,error:failure.error,phase:"ownership_check",metaCode:metaError.code??null,metaSubcode:metaError.subcode??null,fbtraceId:metaError.fbtraceId??null,message:"Meta не подтвердила чтение найденного Trial Reel. "+failure.message},failure.status);
    }
    let graphShortcode=null;
    if(typeof media.permalink==="string"){
      try{
        const parsedPermalink=new URL(media.permalink);
        const segments=parsedPermalink.pathname.split("/").filter(Boolean);
        if(parsedPermalink.protocol==="https:"&&["instagram.com","www.instagram.com"].includes(parsedPermalink.hostname.toLowerCase())&&
           ["reel","reels"].includes(segments[0])&&/^[A-Za-z0-9_-]{5,32}$/.test(segments[1]||""))graphShortcode=segments[1];
      }catch{}
    }
    if(String(media.id||"")!==mediaId||!isSupportedInstagramMediaType(media.media_type)||
       String(media.media_type).toUpperCase()!=="VIDEO"||
       (graphShortcode&&graphShortcode!==trialRecord.shortcode)){
      return json({ok:false,error:"instagram_trial_reel_ownership_check_failed",message:"Meta не подтвердила, что найденный ролик соответствует выбранному Trial Reel. Удаление остановлено."},409);
    }
  }else{
    let mediaEdge;
    try{
      mediaEdge=await graphGet("/"+encodeURIComponent(accountId)+"/media?fields=id,media_type,media_product_type,timestamp,permalink&limit=100",readToken);
    }catch(error){
      const metaError=error?.metaError||{};
      const failure=normalizeInstagramMediaReadError(metaError);
      return json({ok:false,error:failure.error,phase:"ownership_check",metaCode:metaError.code??null,metaSubcode:metaError.subcode??null,fbtraceId:metaError.fbtraceId??null,message:failure.message},failure.status);
    }
    media=(Array.isArray(mediaEdge.data)?mediaEdge.data:[]).find(item=>String(item?.id||"")===mediaId);
    if(!media)return json({ok:false,error:"instagram_media_not_owned_or_not_in_recent_grid",message:"Материал не найден среди последних публикаций подключённого Instagram-аккаунта. Удаление остановлено: проверьте аккаунт и обновите сетку."},404);
    if(!isSupportedInstagramMediaType(media.media_type))return json({ok:false,error:"instagram_media_type_unsupported",message:"Этот тип материала нельзя удалить из текущей сетки. Для карусели выберите всю публикацию, а не отдельный элемент."},422);
  }
  let result;
  try{result=await graphDelete("/"+encodeURIComponent(mediaId),deleteToken)}
  catch(error){
    const metaError=error?.metaError||{};
    const failure=normalizeInstagramDeleteError(metaError);
    return json({ok:false,error:failure.error,phase:"instagram_delete",metaCode:metaError.code??null,metaSubcode:metaError.subcode??null,fbtraceId:metaError.fbtraceId??null,message:failure.message},failure.status);
  }
  if(result?.success!==true&&String(result?.deleted_id||"")!==mediaId)return json({ok:false,error:"instagram_delete_result_unconfirmed",message:"Meta вернула ответ без подтверждения удаления. Не повторяйте действие вслепую: обновите сетку и проверьте публикацию в Instagram."},502);
  if(trialRecord){
    await env.DB.prepare(
      "UPDATE social_trial_reel_catalog SET deleted_at=CURRENT_TIMESTAMP,is_current_trial=0 WHERE channel_id=? AND instagram_account_id=? AND media_id=?"
    ).bind(channel.id,accountId,mediaId).run();
  }
  await recordActivity(env,{
    actor:identity.name||identity.actor,action:"instagram.media.deleted",entityType:"instagram_media",entityId:mediaId,
    summary:trialRecord?"Удалён Trial Reel из Instagram":"Удалена опубликованная запись из Instagram",
    metadata:{mediaType:media.media_type,productType:media.media_product_type||null,permalink:typeof media.permalink==="string"?media.permalink:null,source:trialRecord?"trial_reel_catalog":"instagram_grid"}
  });
  return json({
    ok:true,deleted:true,mediaId,mediaType:media.media_type,isTrialReel:Boolean(trialRecord),
    message:trialRecord?"Trial Reel удалён непосредственно из Instagram.":"Публикация удалена из Instagram. Исходный файл в медиатеке GlowRush Social сохранён."
  });
}

async function testTelegram(request,env){
  const identity=adminContext(request);
  if(!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_CHAT_ID)return json({ok:false,error:"telegram_not_configured",message:"Добавьте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID как Worker Secrets."},503);
  const result=await sendTelegramMessage(env,"GlowRush Social · тестовое уведомление\nПроверка Telegram-интеграции: "+(identity.name||identity.actor)+".");
  if(!result.sent)return json({ok:false,error:"telegram_delivery_failed",message:"Telegram Bot API не подтвердил отправку."},502);
  return json({ok:true,sent:true});
}

async function requireAdmin(request, env) {
  if (!(env.SOCIAL_ADMIN_API_KEY || env.SOCIAL_ADMIN_TOKEN)) {
    return json({
      ok: false,
      error: "admin_secret_missing",
      message: "Add SOCIAL_ADMIN_API_KEY as a Worker Secret before using admin endpoints."
    }, 503);
  }
  if (!await isAuthorized(request, env)) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  return null;
}

function parseMediaByteRange(value,size){
  if(typeof value!=="string"||!value.trim())return {kind:"none"};
  const match=/^bytes=(\d*)-(\d*)$/i.exec(value.trim());
  if(!match)return {kind:"invalid"};
  if(!Number.isSafeInteger(size)||size<0)return {kind:"invalid"};
  if(!match[1]){
    const suffix=Number(match[2]);
    if(!Number.isSafeInteger(suffix)||suffix<=0||size===0)return {kind:"unsatisfiable"};
    const start=Math.max(0,size-suffix),end=size-1;
    return {kind:"range",start,end,length:end-start+1};
  }
  const start=Number(match[1]),requestedEnd=match[2]?Number(match[2]):size-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(requestedEnd)||start>=size||requestedEnd<start)return {kind:"unsatisfiable"};
  const end=Math.min(requestedEnd,size-1);
  return {kind:"range",start,end,length:end-start+1};
}
function matchesMediaIfNoneMatch(value,etag){
  if(!value||!etag)return false;
  const current=String(etag).trim().replace(/^W\//,"");
  return value.split(",").some(candidate=>{
    const tag=candidate.trim();
    return tag==="*"||tag.replace(/^W\//,"")===current;
  });
}
async function serveMedia(id, env, method, request) {
  const row = await env.DB.prepare(
    "SELECT r2_key, mime_type, byte_size FROM social_media WHERE id = ? AND is_deleting=0 LIMIT 1"
  ).bind(id).first();
  if (!row) return json({ ok: false, error: "media_not_found" }, 404);
  const totalSize=Number(row.byte_size);
  let range=parseMediaByteRange(request.headers.get("Range"),totalSize);
  if(range.kind==="unsatisfiable"){
    return new Response(null,{status:416,headers:{
      "Accept-Ranges":"bytes",
      "Content-Range":"bytes */"+totalSize,
      "Content-Length":"0",
      "Cache-Control":"no-store",
      "X-Content-Type-Options":"nosniff",
      "Access-Control-Allow-Origin":"*"
    }});
  }
  if(range.kind!=="range")range=null;
  const object=range
    ?await env.MEDIA.get(row.r2_key,{range:{offset:range.start,length:range.length}})
    :await env.MEDIA.get(row.r2_key);
  if (!object) return json({ ok: false, error: "media_object_missing" }, 404);
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Content-Type", row.mime_type);
  headers.set("Content-Length", String(range?range.length:totalSize));
  headers.set("Accept-Ranges","bytes");
  headers.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Access-Control-Allow-Origin", "*");
  if (object.httpEtag) headers.set("ETag", object.httpEtag);
  if(matchesMediaIfNoneMatch(request.headers.get("If-None-Match"),object.httpEtag)){
    headers.delete("Content-Length");
    return new Response(null,{status:304,headers});
  }
  const ifRange=request.headers.get("If-Range");
  if(range&&ifRange&&ifRange!==object.httpEtag){
    const fullObject=await env.MEDIA.get(row.r2_key);
    if(!fullObject)return json({ok:false,error:"media_object_missing"},404);
    const fullHeaders=new Headers();
    fullObject.writeHttpMetadata(fullHeaders);
    fullHeaders.set("Content-Type",row.mime_type);
    fullHeaders.set("Content-Length",String(totalSize));
    fullHeaders.set("Accept-Ranges","bytes");
    fullHeaders.set("Cache-Control","public, max-age=3600, s-maxage=3600");
    fullHeaders.set("X-Content-Type-Options","nosniff");
    fullHeaders.set("Access-Control-Allow-Origin","*");
    if(fullObject.httpEtag)fullHeaders.set("ETag",fullObject.httpEtag);
    return new Response(method==="HEAD"?null:fullObject.body,{status:200,headers:fullHeaders});
  }
  if(range)headers.set("Content-Range","bytes "+range.start+"-"+range.end+"/"+totalSize);
  return new Response(method === "HEAD" ? null : object.body, { status: range?206:200, headers });
}

function validateUploadParts(parts,session){
  const count=Number(session.expected_parts),size=Number(session.expected_size),chunk=Number(session.chunk_size);
  if(!Array.isArray(parts)||!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(size)||size<1||!Number.isSafeInteger(chunk)||chunk<1||parts.length!==count)return{ok:false};
  let total=0;const normalized=[];
  for(let i=0;i<parts.length;i++){
    const p=parts[i],number=Number(p.part_number),bytes=Number(p.byte_size),expected=i===count-1?size-chunk*(count-1):chunk;
    if(number!==i+1||bytes!==expected||typeof p.etag!=="string"||!p.etag.trim())return{ok:false};
    total+=bytes;normalized.push({partNumber:number,etag:p.etag});
  }
  return total===size?{ok:true,parts:normalized}:{ok:false};
}
function isMissingMultipartUploadError(error){
  return /NoSuchUpload|No Such Upload|10024/i.test(String(error?.message??error??""));
}
function isVerifiedCompletedUpload(object,session){
  return !!object&&Number(object.size)===Number(session.expected_size)&&object.customMetadata?.mediaId===session.id&&object.customMetadata?.uploadSessionId===session.id;
}
async function startVideoUpload(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const size=Number(input.size),filename=String(input.fileName||"glowrush-reel.mp4").replace(/[\r\n"]/g,"").slice(0,180);
  const ext=filename.split(".").pop().toLowerCase(),mime=ext==="mov"?"video/quicktime":(ext==="mp4"?"video/mp4":"");
  if(!mime)return json({ok:false,error:"mp4_or_mov_required"},415);
  if(!Number.isSafeInteger(size)||size<10000||size>MAX_REEL_BYTES)return json({ok:false,error:"reel_size_invalid",maxBytes:MAX_REEL_BYTES},413);
  const id=uuid(),key="instagram/reels/"+id+(ext==="mov"?".mov":".mp4"),chunkSize=VIDEO_CHUNK_SIZE,expectedParts=Math.ceil(size/chunkSize);
  const mpu=await env.MEDIA.createMultipartUpload(key,{
    httpMetadata:{contentType:mime,cacheControl:"public,max-age=3600"},
    customMetadata:{mediaId:id,mediaType:"reel",uploadSessionId:id}
  });
  try{
    await env.DB.prepare("INSERT INTO social_upload_sessions(id,upload_id,r2_key,mime_type,expected_size,original_filename,chunk_size,expected_parts,updated_at) VALUES(?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)")
      .bind(id,mpu.uploadId,key,mime,size,filename,chunkSize,expectedParts).run();
  }catch(error){try{await mpu.abort()}catch(_){}throw error}
  return json({ok:true,upload:{id,chunkSize,expectedParts}},201);
}
async function uploadVideoPart(request,env,id,n){
  const s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  if(!s)return json({ok:false,error:"upload_not_found"},404);
  if(s.upload_state!=="uploading")return json({ok:false,error:"upload_not_accepting_parts",status:s.upload_state},409);
  if(!Number.isInteger(n)||n<1||n>Number(s.expected_parts))return json({ok:false,error:"invalid_part_number"},400);
  const bytes=await request.arrayBuffer();
  const expected=n===Number(s.expected_parts)?Number(s.expected_size)-Number(s.chunk_size)*(Number(s.expected_parts)-1):Number(s.chunk_size);
  if(bytes.byteLength!==expected)return json({ok:false,error:"invalid_part_size",expected,received:bytes.byteLength},400);
  if(n===1&&!isSupportedVideoHeader(new Uint8Array(bytes),s.mime_type))return json({ok:false,error:"invalid_video_container",message:"File signature does not match MP4/MOV container."},415);

  const digest=await crypto.subtle.digest("SHA-256",bytes);
  const contentHash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("");
  await env.DB.prepare(
    "INSERT INTO social_upload_part_claims(session_id,part_number,content_sha256) "+
    "SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM social_upload_sessions WHERE id=? AND upload_state='uploading') "+
    "ON CONFLICT(session_id,part_number) DO NOTHING"
  ).bind(id,n,contentHash,id).run();

  const claim=await env.DB.prepare("SELECT content_sha256,active_token FROM social_upload_part_claims WHERE session_id=? AND part_number=?").bind(id,n).first();
  if(!claim)return json({ok:false,error:"upload_not_accepting_parts"},409);
  if(claim.content_sha256!==contentHash)return json({ok:false,error:"upload_part_payload_conflict",message:"This part number is already bound to different bytes. Start a new upload to replace it."},409);

  const operationToken=uuid();
  const acquired=await env.DB.prepare(
    "UPDATE social_upload_part_claims SET active_token=?,active_since=CURRENT_TIMESTAMP "+
    "WHERE session_id=? AND part_number=? AND active_token IS NULL "+
    "AND EXISTS(SELECT 1 FROM social_upload_sessions WHERE id=? AND upload_state='uploading')"
  ).bind(operationToken,id,n,id).run();
  if(Number(acquired?.meta?.changes||0)!==1){
    const latest=await env.DB.prepare("SELECT upload_state FROM social_upload_sessions WHERE id=?").bind(id).first();
    if(!latest)return json({ok:false,error:"upload_not_found"},404);
    if(latest.upload_state!=="uploading")return json({ok:false,error:"upload_not_accepting_parts",status:latest.upload_state},409);
    return json({ok:false,error:"upload_part_busy",message:"This part is already being uploaded. Retry shortly."},409);
  }

  let part;
  try{
    part=await env.MEDIA.resumeMultipartUpload(s.r2_key,s.upload_id).uploadPart(n,bytes);
  }catch(error){
    await env.DB.prepare(
      "UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='part',"+
      "updated_at=CURRENT_TIMESTAMP,last_error=? WHERE id=? AND upload_state='uploading'"
    ).bind(String(error?.message||error||"multipart_part_outcome_unknown").slice(0,500),id).run();
    await env.DB.prepare(
      "UPDATE social_upload_part_claims SET active_token=NULL,active_since=NULL WHERE session_id=? AND part_number=? AND active_token=?"
    ).bind(id,n,operationToken).run();
    return json({ok:false,error:"upload_part_recovery_required",status:"recovery_required"},503);
  }

  try{
    const results=await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO social_upload_parts(session_id,part_number,etag,byte_size) VALUES(?,?,?,?) "+
        "ON CONFLICT(session_id,part_number) DO UPDATE SET etag=excluded.etag,byte_size=excluded.byte_size"
      ).bind(id,n,part.etag,bytes.byteLength),
      env.DB.prepare(
        "UPDATE social_upload_part_claims SET active_token=NULL,active_since=NULL "+
        "WHERE session_id=? AND part_number=? AND active_token=?"
      ).bind(id,n,operationToken)
    ]);
    if(Number(results?.[1]?.meta?.changes||0)!==1){
      await env.DB.prepare(
        "UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='part',"+
        "updated_at=CURRENT_TIMESTAMP,last_error='part_lock_release_conflict' WHERE id=? AND upload_state='uploading'"
      ).bind(id).run();
      return json({ok:false,error:"upload_part_recovery_required",status:"recovery_required"},503);
    }
  }catch(error){
    await env.DB.prepare(
      "UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='part',"+
      "updated_at=CURRENT_TIMESTAMP,last_error=? WHERE id=? AND upload_state='uploading'"
    ).bind(String(error?.message||error||"part_metadata_write_failed").slice(0,500),id).run();
    await env.DB.prepare(
      "UPDATE social_upload_part_claims SET active_token=NULL,active_since=NULL WHERE session_id=? AND part_number=? AND active_token=?"
    ).bind(id,n,operationToken).run();
    return json({ok:false,error:"upload_part_recovery_required",status:"recovery_required"},503);
  }
  return json({ok:true,partNumber:n,etag:part.etag});
}
async function finalizeVideoUpload(env,s,etag,operationToken){
  const existing=await env.DB.prepare("SELECT id,r2_key,mime_type,byte_size FROM social_media WHERE id=?").bind(s.id).first();
  if(existing&&(existing.r2_key!==s.r2_key||existing.mime_type!==s.mime_type||Number(existing.byte_size)!==Number(s.expected_size)))return json({ok:false,error:"media_registration_conflict"},409);
  const results=await env.DB.batch([
    env.DB.prepare("INSERT INTO social_media(id,r2_key,mime_type,byte_size,original_filename) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING")
      .bind(s.id,s.r2_key,s.mime_type,s.expected_size,s.original_filename),
    env.DB.prepare("UPDATE social_upload_sessions SET upload_state='completed',completed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP,recovery_action=NULL,last_error=NULL,result_etag=?,operation_token=NULL,operation_since=NULL WHERE id=? AND upload_state IN ('completing','recovery_required') AND operation_token=? AND EXISTS(SELECT 1 FROM social_media WHERE id=? AND r2_key=? AND mime_type=? AND byte_size=?)")
      .bind(etag||null,s.id,operationToken,s.id,s.r2_key,s.mime_type,s.expected_size)
  ]);
  const transitioned=Number(results?.[1]?.meta?.changes||0)===1;
  const current=await env.DB.prepare("SELECT upload_state FROM social_upload_sessions WHERE id=?").bind(s.id).first();
  const media=await env.DB.prepare("SELECT id,r2_key,mime_type,byte_size,original_filename FROM social_media WHERE id=?").bind(s.id).first();
  if(!media||media.r2_key!==s.r2_key||media.mime_type!==s.mime_type||Number(media.byte_size)!==Number(s.expected_size))return json({ok:false,error:"media_registration_pending"},503);
  if(current?.upload_state!=="completed")return json({ok:false,error:"upload_state_finalize_conflict",status:current?.upload_state||"unknown"},409);
  if(transitioned){try{await recordActivity(env,{action:"media.uploaded",entityType:"media",entityId:s.id,summary:"Загружено видео в медиатеку",metadata:{mimeType:s.mime_type,sizeBytes:s.expected_size}})}catch(_){}}
  return json({ok:true,media:{id:s.id,type:s.mime_type,sizeBytes:s.expected_size,filename:s.original_filename,etag:etag||null}},transitioned?201:200);
}
async function acquireUploadSessionOperation(env,id,token,action){
  const state=action==="complete"?"completing":"aborting";
  const result=await env.DB.prepare(
    "UPDATE social_upload_sessions SET operation_token=?,operation_since=CURRENT_TIMESTAMP "+
    "WHERE id=? AND ((upload_state=? AND recovery_action=?) "+
    "OR (upload_state='recovery_required' AND recovery_action=?)) "+
    "AND (operation_token IS NULL OR operation_since < datetime('now','-5 minutes'))"
  ).bind(token,id,state,action,action).run();
  return Number(result?.meta?.changes||0)===1;
}
async function completeVideoUpload(env,id){
  let s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  if(!s)return json({ok:false,error:"upload_not_found"},404);
  if(s.upload_state==="completed"){
    const media=await env.DB.prepare("SELECT id,mime_type,byte_size,original_filename FROM social_media WHERE id=?").bind(id).first();
    if(!media)return json({ok:false,error:"media_registration_pending"},503);
    return json({ok:true,media:{id,type:media.mime_type,sizeBytes:media.byte_size,filename:media.original_filename,etag:s.result_etag||null}},200);
  }
  if(s.upload_state==="aborted"||s.upload_state==="aborting"||(s.upload_state==="recovery_required"&&s.recovery_action==="abort"))return json({ok:false,error:"upload_aborted_or_aborting",status:s.upload_state},409);
  if(s.upload_state==="recovery_required"&&s.recovery_action==="part")return json({ok:false,error:"upload_part_recovery_required",status:s.upload_state},409);

  const operationToken=uuid();
  if(s.upload_state==="uploading"){
    const q=await env.DB.prepare("SELECT part_number,etag,byte_size FROM social_upload_parts WHERE session_id=? ORDER BY part_number").bind(id).all();
    const checked=validateUploadParts(q.results||[],s);
    if(!checked.ok)return json({ok:false,error:"upload_incomplete",expectedParts:s.expected_parts,receivedParts:(q.results||[]).length},409);
    const transition=await env.DB.prepare(
      "UPDATE social_upload_sessions SET upload_state='completing',recovery_action='complete',updated_at=CURRENT_TIMESTAMP,last_error=NULL,operation_token=?,operation_since=CURRENT_TIMESTAMP "+
      "WHERE id=? AND upload_state='uploading' "+
      "AND NOT EXISTS(SELECT 1 FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL) "+
      "AND (SELECT COUNT(*) FROM social_upload_parts WHERE session_id=?)=? "+
      "AND (SELECT COALESCE(SUM(byte_size),0) FROM social_upload_parts WHERE session_id=?)=?"
    ).bind(operationToken,id,id,id,s.expected_parts,id,s.expected_size).run();
    if(Number(transition?.meta?.changes||0)!==1){
      const active=await env.DB.prepare("SELECT COUNT(*) AS count FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL").bind(id).first();
      if(Number(active?.count||0)>0)return json({ok:false,error:"upload_part_in_progress",message:"Wait for active part uploads before completing."},409);
    }
    s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
    if(s?.upload_state==="completed")return await completeVideoUpload(env,id);
  }
  if(!s||!(s.upload_state==="completing"||(s.upload_state==="recovery_required"&&s.recovery_action==="complete")))return json({ok:false,error:"upload_not_completable",status:s?.upload_state||"unknown"},409);
  if(s.operation_token!==operationToken){
    const acquired=await acquireUploadSessionOperation(env,id,operationToken,"complete");
    if(!acquired){
      const latest=await env.DB.prepare("SELECT upload_state FROM social_upload_sessions WHERE id=?").bind(id).first();
      if(latest?.upload_state==="completed")return await completeVideoUpload(env,id);
      return json({ok:false,error:"upload_operation_in_progress",status:latest?.upload_state||s.upload_state,message:"Another completion request is already active. Check upload status and retry."},409);
    }
    s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  }
  if(s?.operation_token!==operationToken)return json({ok:false,error:"upload_operation_lock_lost",status:s?.upload_state||"unknown"},409);
  const active=await env.DB.prepare("SELECT COUNT(*) AS count FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL").bind(id).first();
  if(Number(active?.count||0)>0){
    await env.DB.prepare("UPDATE social_upload_sessions SET operation_token=NULL,operation_since=NULL WHERE id=? AND operation_token=?").bind(id,operationToken).run();
    return json({ok:false,error:"upload_part_in_progress"},409);
  }

  const q=await env.DB.prepare("SELECT part_number,etag,byte_size FROM social_upload_parts WHERE session_id=? ORDER BY part_number").bind(id).all();
  const checked=validateUploadParts(q.results||[],s);
  if(!checked.ok){
    await env.DB.prepare("UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='complete',updated_at=CURRENT_TIMESTAMP,last_error='parts_manifest_inconsistent',operation_token=NULL,operation_since=NULL WHERE id=? AND operation_token=?").bind(id,operationToken).run();
    return json({ok:false,error:"upload_parts_manifest_inconsistent"},503);
  }
  let done=null,lastError=null;const multipart=env.MEDIA.resumeMultipartUpload(s.r2_key,s.upload_id);
  for(let attempt=0;attempt<2;attempt++){
    try{done=await multipart.complete(checked.parts);break}
    catch(error){
      lastError=error;
      if(isMissingMultipartUploadError(error)){
        let head=null;try{head=await env.MEDIA.head(s.r2_key)}catch(_){}
        if(isVerifiedCompletedUpload(head,s))return await finalizeVideoUpload(env,s,head.httpEtag||null,operationToken);
        await env.DB.prepare("UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='complete',updated_at=CURRENT_TIMESTAMP,last_error='multipart_missing_object_unverified',operation_token=NULL,operation_since=NULL WHERE id=? AND operation_token=?").bind(id,operationToken).run();
        return json({ok:false,error:"upload_completion_unverified",status:"recovery_required"},503);
      }
    }
  }
  if(!done){
    await env.DB.prepare("UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='complete',updated_at=CURRENT_TIMESTAMP,last_error=?,operation_token=NULL,operation_since=NULL WHERE id=? AND operation_token=?").bind(String(lastError?.message||lastError||"multipart_complete_unknown").slice(0,500),id,operationToken).run();
    const latest=await env.DB.prepare("SELECT upload_state FROM social_upload_sessions WHERE id=?").bind(id).first();
    if(latest?.upload_state==="completed")return await completeVideoUpload(env,id);
    return json({ok:false,error:"upload_completion_recovery_required",status:latest?.upload_state||"recovery_required"},503);
  }
  return await finalizeVideoUpload(env,s,done.httpEtag||null,operationToken);
}
async function getVideoUploadStatus(env,id){
  const s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  if(!s)return json({ok:false,error:"upload_not_found"},404);
  const media=s.upload_state==="completed"?await env.DB.prepare("SELECT id,mime_type,byte_size,original_filename FROM social_media WHERE id=?").bind(id).first():null;
  const active=await env.DB.prepare("SELECT COUNT(*) AS count FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL").bind(id).first();
  return json({
    ok:true,status:s.upload_state,
    upload:{id:s.id,expectedSize:Number(s.expected_size),expectedParts:Number(s.expected_parts),updatedAt:s.updated_at,recoveryAction:s.recovery_action||null,lastError:s.last_error||null,activePartOperations:Number(active?.count||0),activeOperation:Boolean(s.operation_token)},
    media:media?{id:media.id,type:media.mime_type,sizeBytes:Number(media.byte_size),filename:media.original_filename,etag:s.result_etag||null}:null
  });
}
async function abortVideoUpload(env,id){
  let s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  if(!s)return json({ok:true,aborted:false});
  if(s.upload_state==="completed")return json({ok:false,error:"upload_already_completed",mediaId:id},409);
  if(s.upload_state==="aborted")return json({ok:true,aborted:false,status:"aborted"});
  if(s.upload_state==="completing"||(s.upload_state==="recovery_required"&&s.recovery_action==="complete"))return json({ok:false,error:"upload_completion_in_progress",status:s.upload_state},409);
  if(s.upload_state==="recovery_required"&&s.recovery_action==="part")return json({ok:false,error:"upload_part_recovery_required",status:s.upload_state},409);

  const operationToken=uuid();
  if(s.upload_state==="uploading"){
    const claimed=await env.DB.prepare(
      "UPDATE social_upload_sessions SET upload_state='aborting',recovery_action='abort',updated_at=CURRENT_TIMESTAMP,last_error=NULL,operation_token=?,operation_since=CURRENT_TIMESTAMP "+
      "WHERE id=? AND upload_state='uploading' "+
      "AND NOT EXISTS(SELECT 1 FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL)"
    ).bind(operationToken,id,id).run();
    if(Number(claimed?.meta?.changes||0)!==1){
      const active=await env.DB.prepare("SELECT COUNT(*) AS count FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL").bind(id).first();
      if(Number(active?.count||0)>0)return json({ok:false,error:"upload_part_in_progress",message:"A part upload is still active; abort was not started."},409);
      s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
    }else s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  }
  if(s?.upload_state==="aborted")return json({ok:true,aborted:false,status:"aborted"});
  if(!s||!(s.upload_state==="aborting"||(s.upload_state==="recovery_required"&&s.recovery_action==="abort")))return json({ok:false,error:"upload_not_abortable",status:s?.upload_state||"unknown"},409);
  if(s.operation_token!==operationToken){
    const acquired=await acquireUploadSessionOperation(env,id,operationToken,"abort");
    if(!acquired){
      const latest=await env.DB.prepare("SELECT upload_state FROM social_upload_sessions WHERE id=?").bind(id).first();
      if(latest?.upload_state==="aborted")return json({ok:true,aborted:false,status:"aborted"});
      return json({ok:false,error:"upload_operation_in_progress",status:latest?.upload_state||s.upload_state,message:"Another abort request is already active. Check upload status and retry."},409);
    }
    s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  }
  if(s?.operation_token!==operationToken)return json({ok:false,error:"upload_operation_lock_lost",status:s?.upload_state||"unknown"},409);
  const active=await env.DB.prepare("SELECT COUNT(*) AS count FROM social_upload_part_claims WHERE session_id=? AND active_token IS NOT NULL").bind(id).first();
  if(Number(active?.count||0)>0){
    await env.DB.prepare("UPDATE social_upload_sessions SET operation_token=NULL,operation_since=NULL WHERE id=? AND operation_token=?").bind(id,operationToken).run();
    return json({ok:false,error:"upload_part_in_progress"},409);
  }

  try{await env.MEDIA.resumeMultipartUpload(s.r2_key,s.upload_id).abort()}
  catch(error){
    if(!isMissingMultipartUploadError(error)){
      await env.DB.prepare("UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='abort',updated_at=CURRENT_TIMESTAMP,last_error=?,operation_token=NULL,operation_since=NULL WHERE id=? AND operation_token=?").bind(String(error?.message||error||"multipart_abort_unknown").slice(0,500),id,operationToken).run();
      return json({ok:false,error:"upload_abort_recovery_required",status:"recovery_required"},503);
    }
  }
  const finalized=await env.DB.prepare("UPDATE social_upload_sessions SET upload_state='aborted',recovery_action=NULL,updated_at=CURRENT_TIMESTAMP,last_error=NULL,operation_token=NULL,operation_since=NULL WHERE id=? AND upload_state='aborting' AND operation_token=?").bind(id,operationToken).run();
  if(Number(finalized?.meta?.changes||0)!==1){
    const latest=await env.DB.prepare("SELECT upload_state FROM social_upload_sessions WHERE id=?").bind(id).first();
    if(latest?.upload_state!=="aborted")return json({ok:false,error:"upload_abort_finalize_conflict",status:latest?.upload_state||"unknown"},409);
  }
  return json({ok:true,aborted:true,status:"aborted"});
}
async function uploadMedia(request, env) {
  const contentType = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "image/jpeg") {
    return json({ ok: false, error: "jpeg_required", message: "The first publishing release accepts one JPEG image." }, 415);
  }
  const declaredLength = Number(request.headers.get("Content-Length") || 0);
  if (declaredLength > MAX_IMAGE_BYTES) {
    return json({ ok: false, error: "image_too_large", maxBytes: MAX_IMAGE_BYTES }, 413);
  }
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength < 4 || bytes.byteLength > MAX_IMAGE_BYTES) {
    return json({ ok: false, error: "invalid_image_size", maxBytes: MAX_IMAGE_BYTES }, 413);
  }
  const sig = new Uint8Array(bytes.slice(0, 3));
  if (sig[0] !== 0xff || sig[1] !== 0xd8 || sig[2] !== 0xff) {
    return json({ ok: false, error: "invalid_jpeg_signature" }, 415);
  }

  const id = uuid();
  const key = "instagram/" + id + ".jpg";
  const filename = (request.headers.get("X-Filename") || "glowrush-image.jpg").replace(/[\\r\\n"]/g, "").slice(0, 180);
  const altText = (request.headers.get("X-Alt-Text") || "").slice(0, 1000);

  await env.MEDIA.put(key, bytes, {
    httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=3600" },
    customMetadata: { mediaId: id }
  });

  try {
    await env.DB.prepare(
      "INSERT INTO social_media (id, r2_key, mime_type, byte_size, original_filename, alt_text) VALUES (?, ?, 'image/jpeg', ?, ?, ?)"
    ).bind(id, key, bytes.byteLength, filename, altText || null).run();
  } catch (error) {
    // Avoid leaving an R2 image with no corresponding media-library row.
    try { await env.MEDIA.delete(key); } catch (cleanupError) {
      console.error("Failed to clean up unregistered image upload", id, cleanupError instanceof Error ? cleanupError.name : "CleanupError");
    }
    throw error;
  }
  await recordActivity(env,{action:"media.uploaded",entityType:"media",entityId:id,summary:"Загружено фото в медиатеку",metadata:{mimeType:"image/jpeg",sizeBytes:bytes.byteLength}});

  const publicUrl = publicOrigin(env) + "/media/" + id;
  return json({
    ok: true,
    media: { id, type: "image/jpeg", sizeBytes: bytes.byteLength, filename, publicUrl }
  }, 201);
}

function normalizeMediaFolderName(value){
  const name=typeof value==="string"?value.replace(/\s+/g," ").trim():"";
  if(!name||name.length>60||/[\u0000-\u001f/\\]/.test(name))return {ok:false,error:"invalid_folder_name"};
  return {ok:true,name};
}
function normalizeMediaTags(value){
  if(!Array.isArray(value)||value.length>12)return {ok:false,error:"invalid_tags"};
  const tags=[],seen=new Set();
  for(const raw of value){
    if(typeof raw!=="string")return {ok:false,error:"invalid_tag"};
    const name=raw.replace(/\s+/g," ").trim();
    if(!name)continue;
    if(name.length>32)return {ok:false,error:"tag_too_long"};
    const key=name.toLocaleLowerCase("en-US");
    if(!seen.has(key)){seen.add(key);tags.push(name)}
  }
  if(tags.length>12)return {ok:false,error:"too_many_tags"};
  return {ok:true,tags};
}
function canDeleteMedia(usageCount,isDeleting){
  return !isDeleting&&Number(usageCount||0)===0;
}
function normalizePlannerRequest(input){
  if(!input||typeof input!=="object"||Array.isArray(input))return {ok:false,error:"invalid_planner_input"};
  const itemType=input.itemType==="story"?"story":input.itemType==="carousel"?"carousel":null;
  const title=typeof input.title==="string"?input.title.trim():"";
  const caption=typeof input.caption==="string"?input.caption.trim():"";
  const rawIds=Array.isArray(input.mediaIds)?input.mediaIds:[];
  const mediaIds=[],seen=new Set();
  for(const value of rawIds){
    if(typeof value!=="string"||!/^[0-9a-f-]{36}$/i.test(value))return {ok:false,error:"invalid_media_id"};
    if(!seen.has(value)){seen.add(value);mediaIds.push(value)}
  }
  if(!itemType)return {ok:false,error:"invalid_planner_type"};
  if(!title||title.length>120)return {ok:false,error:"invalid_planner_title"};
  if(caption.length>2200)return {ok:false,error:"planner_caption_too_long"};
  if(itemType==="carousel"&&(mediaIds.length<2||mediaIds.length>10))return {ok:false,error:"carousel_media_count_invalid"};
  if(itemType==="story"&&mediaIds.length!==1)return {ok:false,error:"story_media_count_invalid"};
  let plannedAt=null,status="draft";
  if(input.plannedAt!==undefined&&input.plannedAt!==null&&input.plannedAt!==""){
    const parsed=new Date(input.plannedAt);
    if(Number.isNaN(parsed.getTime()))return {ok:false,error:"invalid_planned_at"};
    if(parsed.getTime()<Date.now()+60_000)return {ok:false,error:"planned_at_must_be_at_least_1_minute_in_future"};
    plannedAt=parsed.toISOString();status="planned";
  }
  return {ok:true,value:{itemType,title,caption,mediaIds,plannedAt,status}};
}
function plannerMediaFilterSql(ids){
  return "SELECT COUNT(*) FROM social_media WHERE is_deleting=0 AND id IN ("+ids.map(()=>"?").join(",")+")";
}
async function validatePlannerMedia(env,itemType,mediaIds){
  const result=await env.DB.prepare(
    "SELECT id,mime_type,is_deleting FROM social_media WHERE id IN ("+mediaIds.map(()=>"?").join(",")+")"
  ).bind(...mediaIds).all();
  const rows=result.results||[];
  if(rows.length!==mediaIds.length)return {ok:false,error:"planner_media_not_found"};
  const byId=new Map(rows.map(row=>[row.id,row]));
  for(const id of mediaIds){
    const row=byId.get(id);
    if(!row||Number(row.is_deleting)===1)return {ok:false,error:"planner_media_unavailable"};
    if(itemType==="carousel"&&!["image/jpeg","video/mp4","video/quicktime"].includes(row.mime_type))return {ok:false,error:"carousel_media_type_unsupported"};
    if(itemType==="story"&&!["image/jpeg","video/mp4","video/quicktime"].includes(row.mime_type))return {ok:false,error:"story_media_type_unsupported"};
  }
  return {ok:true,rows};
}
function plannerMediaExistsClause(ids){
  return "("+plannerMediaFilterSql(ids)+") = "+ids.length;
}
async function listPlannerItems(env){
  const [itemsResult,mediaResult]=await Promise.all([
    env.DB.prepare("SELECT i.id,i.item_type,i.title,i.caption,i.planned_at,i.status,i.created_at,i.updated_at,l.post_id AS linked_post_id,p.status AS publication_status,p.approval_status AS publication_approval_status,p.scheduled_at AS publication_scheduled_at,t.status AS publication_target_status,t.external_post_id AS publication_external_post_id FROM social_planner_items i LEFT JOIN social_planner_post_links l ON l.planner_item_id=i.id LEFT JOIN social_posts p ON p.id=l.post_id LEFT JOIN social_post_targets t ON t.post_id=p.id ORDER BY CASE WHEN i.planned_at IS NULL THEN 1 ELSE 0 END,i.planned_at ASC,i.created_at DESC LIMIT 100").all(),
    env.DB.prepare("SELECT pm.item_id,pm.media_id,pm.position,m.mime_type,m.byte_size,m.original_filename,m.alt_text FROM social_planner_media pm JOIN social_media m ON m.id=pm.media_id ORDER BY pm.item_id,pm.position").all()
  ]);
  const byItem=new Map();
  for(const row of mediaResult.results||[]){
    if(!byItem.has(row.item_id))byItem.set(row.item_id,[]);
    byItem.get(row.item_id).push({
      id:row.media_id,position:Number(row.position),mimeType:row.mime_type,
      byteSize:Number(row.byte_size),filename:row.original_filename||"",altText:row.alt_text||""
    });
  }
  const items=(itemsResult.results||[]).map(row=>({...row,media:byItem.get(row.id)||[],publication:row.linked_post_id?{postId:row.linked_post_id,status:row.publication_status||"draft",targetStatus:row.publication_target_status||"pending",approvalStatus:row.publication_approval_status||null,scheduledAt:row.publication_scheduled_at||null,externalPostId:row.publication_external_post_id||null}:null}));
  return json({ok:true,items});
}
async function createPlannerItem(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizePlannerRequest(input);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Проверьте название, формат, дату и количество выбранных файлов."},400);
  const value=normalized.value;
  const valid=await validatePlannerMedia(env,value.itemType,value.mediaIds);
  if(!valid.ok)return json({ok:false,error:valid.error,message:"Один или несколько файлов недоступны или не подходят для выбранного формата."},409);
  const id=uuid(),ids=value.mediaIds,placeholders=ids.map(()=>"?").join(",");
  const allExists="(SELECT COUNT(*) FROM social_media WHERE is_deleting=0 AND id IN ("+placeholders+")) = "+ids.length;
  const statements=[
    env.DB.prepare(
      "INSERT INTO social_planner_items(id,item_type,title,caption,planned_at,status) SELECT ?,?,?,?,?,? WHERE "+allExists
    ).bind(id,value.itemType,value.title,value.caption,value.plannedAt,value.status,...ids)
  ];
  ids.forEach((mediaId,position)=>{
    statements.push(env.DB.prepare(
      "INSERT INTO social_planner_media(item_id,media_id,position) SELECT ?,id,? FROM social_media WHERE id=? AND is_deleting=0 AND "+allExists+" AND EXISTS(SELECT 1 FROM social_planner_items WHERE id=?)"
    ).bind(id,position,mediaId,...ids,id));
  });
  const result=await env.DB.batch(statements);
  const created=Number(result?.[0]?.meta?.changes||0)===1&&result.slice(1).every(item=>Number(item.meta?.changes||0)===1);
  if(!created){
    await env.DB.prepare("DELETE FROM social_planner_items WHERE id=?").bind(id).run();
    return json({ok:false,error:"planner_media_race",message:"Один из файлов изменил состояние. Обновите медиатеку и повторите сохранение."},409);
  }
  await recordActivity(env,{action:"planner.created",entityType:"planner_item",entityId:id,summary:"Создан план "+(value.itemType==="carousel"?"карусели":"Story"),metadata:{itemType:value.itemType,mediaCount:ids.length,status:value.status}});
  return json({ok:true,created:true,item:{id,...value,media:valid.rows.map((row,index)=>({
    id:row.id,position:index,mimeType:row.mime_type,byteSize:Number(row.byte_size),filename:row.original_filename||""
  }))}},201);
}
async function updatePlannerItem(request,itemId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizePlannerRequest(input);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Проверьте название, формат, дату и количество выбранных файлов."},400);
  const value=normalized.value;
  const current=await env.DB.prepare("SELECT id,(SELECT post_id FROM social_planner_post_links WHERE planner_item_id=social_planner_items.id) AS linked_post_id FROM social_planner_items WHERE id=? LIMIT 1").bind(itemId).first();
  if(!current)return json({ok:false,error:"planner_item_not_found"},404);
  if(current.linked_post_id)return json({ok:false,error:"planner_item_already_converted",message:"План уже связан с публикацией. Изменяйте её в контент-плане."},409);
  const valid=await validatePlannerMedia(env,value.itemType,value.mediaIds);
  if(!valid.ok)return json({ok:false,error:valid.error,message:"Один или несколько файлов недоступны или не подходят для выбранного формата."},409);
  const ids=value.mediaIds,placeholders=ids.map(()=>"?").join(",");
  const allExists="(SELECT COUNT(*) FROM social_media WHERE is_deleting=0 AND id IN ("+placeholders+")) = "+ids.length;
  const statements=[
    env.DB.prepare("DELETE FROM social_planner_media WHERE item_id=? AND "+allExists+" AND NOT EXISTS(SELECT 1 FROM social_planner_post_links WHERE planner_item_id=?)").bind(itemId,...ids,itemId),
    env.DB.prepare(
      "UPDATE social_planner_items SET item_type=?,title=?,caption=?,planned_at=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND "+allExists+" AND NOT EXISTS(SELECT 1 FROM social_planner_post_links WHERE planner_item_id=?)"
    ).bind(value.itemType,value.title,value.caption,value.plannedAt,value.status,itemId,...ids,itemId)
  ];
  ids.forEach((mediaId,position)=>{
    statements.push(env.DB.prepare(
      "INSERT INTO social_planner_media(item_id,media_id,position) SELECT ?,id,? FROM social_media WHERE id=? AND is_deleting=0 AND "+allExists+" AND NOT EXISTS(SELECT 1 FROM social_planner_post_links WHERE planner_item_id=?)"
    ).bind(itemId,position,mediaId,...ids,itemId));
  });
  const result=await env.DB.batch(statements);
  const updated=Number(result?.[1]?.meta?.changes||0)===1&&result.slice(2).every(item=>Number(item.meta?.changes||0)===1);
  if(!updated)return json({ok:false,error:"planner_media_race",message:"Один из файлов изменил состояние. Обновите медиатеку и повторите сохранение."},409);
  await recordActivity(env,{action:"planner.updated",entityType:"planner_item",entityId:itemId,summary:"Обновлён план "+(value.itemType==="carousel"?"карусели":"Story"),metadata:{itemType:value.itemType,mediaCount:ids.length,status:value.status}});
  return json({ok:true,updated:true,item:{id:itemId,...value,media:valid.rows.map((row,index)=>({
    id:row.id,position:index,mimeType:row.mime_type,byteSize:Number(row.byte_size),filename:row.original_filename||""
  }))}});
}
async function convertPlannerItem(request,itemId,env){
  let input={};try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const mode=["draft","schedule","publish_now"].includes(input.mode)?input.mode:"";
  if(!mode)return json({ok:false,error:"invalid_conversion_mode"},400);
  const identity=adminContext(request);
  if(mode==="publish_now"&&!["owner","admin"].includes(identity.role)){
    return json({ok:false,error:"publish_permission_required",message:"Немедленная публикация доступна только владельцу или администратору."},403);
  }
  if(mode==="publish_now"&&input.confirmed!==true){
    return json({ok:false,error:"publish_confirmation_required",message:"Для немедленной публикации требуется явное подтверждение."},400);
  }
  const item=await env.DB.prepare(
    "SELECT i.id,i.item_type,i.title,i.caption,i.planned_at,l.post_id AS linked_post_id "+
    "FROM social_planner_items i LEFT JOIN social_planner_post_links l ON l.planner_item_id=i.id "+
    "WHERE i.id=? LIMIT 1"
  ).bind(itemId).first();
  if(!item)return json({ok:false,error:"planner_item_not_found"},404);
  if(item.linked_post_id)return json({ok:false,error:"planner_item_already_converted",message:"Этот план уже перенесён в контент-план.",postId:item.linked_post_id},409);
  const mediaResult=await env.DB.prepare(
    "SELECT m.id,m.mime_type,m.r2_key,m.alt_text,m.is_deleting,pm.position "+
    "FROM social_planner_media pm JOIN social_media m ON m.id=pm.media_id "+
    "WHERE pm.item_id=? ORDER BY pm.position ASC"
  ).bind(itemId).all();
  const assets=mediaResult.results||[];
  const postType=item.item_type==="carousel"?"carousel":"story";
  const normalized=normalizePostMediaIds(postType,assets.map(asset=>asset.id));
  if(!normalized.ok)return json({ok:false,error:normalized.error},409);
  const valid=validatePostMediaAssets(postType,assets);
  if(!valid.ok)return json({ok:false,error:valid.error,message:"Один или несколько файлов не подходят для публикации."},415);
  if(assets.some(asset=>Number(asset.is_deleting)===1))return json({ok:false,error:"planner_media_unavailable"},409);
  if(!assets.length)return json({ok:false,error:"planner_media_not_found"},409);
  if(mode==="schedule"&&(!item.planned_at||Date.parse(item.planned_at)<Date.now()+60_000)){
    return json({ok:false,error:"planner_schedule_not_future",message:"Для расписания нужна плановая дата минимум на минуту позже текущего времени."},400);
  }
  if(mode==="publish_now"&&item.planned_at&&Date.parse(item.planned_at)>Date.now()+60_000){
    // Explicit publish-now ignores the planning date; the UI asks the user to confirm this.
  }
  const channel=await env.DB.prepare(
    "SELECT id,external_account_id,username FROM social_channels WHERE platform='instagram' AND status='connected' ORDER BY created_at ASC LIMIT 1"
  ).first();
  if(!channel?.id)return json({ok:false,error:"instagram_channel_not_connected"},409);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"staging_test_account_id_missing"},503);
  if(String(channel.external_account_id)!==accountId)return json({ok:false,error:"instagram_channel_account_mismatch"},409);
  const needsApproval=identity.role==="editor";
  const scheduledAt=mode==="schedule"?item.planned_at:null;
  const postStatus=needsApproval?"draft":mode==="schedule"?"scheduled":"draft";
  const approvalStatus=needsApproval?"pending":"approved";
  const postId=uuid(),targetId=uuid(),mediaIds=JSON.stringify(assets.map(asset=>asset.id));
  const snapshotSql="EXISTS(SELECT 1 FROM social_planner_items i WHERE i.id=? AND i.item_type=? AND i.title=? AND i.caption=? AND i.planned_at IS ? AND (SELECT json_group_array(media_id) FROM (SELECT media_id FROM social_planner_media WHERE item_id=? ORDER BY position))=?)";
  const snapshotParams=[itemId,item.item_type,item.title,item.caption,item.planned_at,itemId,mediaIds];
  let results;
  try{
    results=await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO social_posts(id,caption,post_type,status,scheduled_at,approval_status) SELECT ?,?,?,?,?,? WHERE "+snapshotSql
      ).bind(postId,item.caption||"",postType,postStatus,scheduledAt,approvalStatus,...snapshotParams),
      env.DB.prepare(
        "INSERT INTO social_post_targets(id,post_id,channel_id,media_ids_json,status) SELECT ?,?,?,?,'pending' WHERE EXISTS(SELECT 1 FROM social_posts WHERE id=?) AND "+snapshotSql
      ).bind(targetId,postId,channel.id,mediaIds,postId,...snapshotParams),
      env.DB.prepare(
        "INSERT INTO social_planner_post_links(planner_item_id,post_id) SELECT ?,? WHERE EXISTS(SELECT 1 FROM social_posts WHERE id=?) AND EXISTS(SELECT 1 FROM social_post_targets WHERE id=?) AND "+snapshotSql
      ).bind(itemId,postId,postId,targetId,...snapshotParams),
      env.DB.prepare(
        "INSERT INTO social_approval_requests(id,post_id,requested_by,status) SELECT ?,?,?,'pending' WHERE ?=1 AND EXISTS(SELECT 1 FROM social_planner_post_links WHERE planner_item_id=? AND post_id=?)"
      ).bind(uuid(),postId,identity.name||identity.actor,needsApproval?1:0,itemId,postId)
    ]);
  }catch(error){
    const existing=await env.DB.prepare("SELECT post_id FROM social_planner_post_links WHERE planner_item_id=? LIMIT 1").bind(itemId).first();
    if(existing)return json({ok:false,error:"planner_item_already_converted",message:"Этот план уже перенесён в контент-план.",postId:existing.post_id},409);
    throw error;
  }
  if(Number(results?.[0]?.meta?.changes||0)!==1||Number(results?.[1]?.meta?.changes||0)!==1||Number(results?.[2]?.meta?.changes||0)!==1){
    await env.DB.batch([
      env.DB.prepare("DELETE FROM social_planner_post_links WHERE planner_item_id=? AND post_id=?").bind(itemId,postId),
      env.DB.prepare("DELETE FROM social_post_targets WHERE id=? AND post_id=?").bind(targetId,postId),
      env.DB.prepare("DELETE FROM social_posts WHERE id=?").bind(postId)
    ]);
    return json({ok:false,error:"planner_conversion_conflict",message:"План или его файлы изменились во время переноса. Обновите список и повторите попытку."},409);
  }
  await recordActivity(env,{actor:identity.name||identity.actor,action:"planner.converted",entityType:"post",entityId:postId,summary:"План перенесён в контент-план",metadata:{plannerItemId:itemId,postType,status:postStatus,approvalStatus,mediaCount:assets.length}});
  if(needsApproval)await createAdminNotification(env,{type:"post.approval.pending",title:"Новая публикация ожидает согласования",message:"Материал из Carousel & Stories Planner отправлен на проверку.",entityType:"post",entityId:postId});
  if(mode==="publish_now"){
    const response=await publishDraft(postId,env);
    return new Response(response.body,{status:response.status,headers:response.headers});
  }
  return json({ok:true,converted:true,post:{id:postId,postType,status:postStatus,approvalStatus,scheduledAt,mediaIds:assets.map(asset=>asset.id)},message:needsApproval?"Материал перенесён и отправлен на согласование.":mode==="schedule"?"Материал добавлен в расписание.":"Создан черновик в контент-плане."},201);
}

async function deletePlannerItem(itemId,env){
  const linked=await env.DB.prepare("SELECT post_id FROM social_planner_post_links WHERE planner_item_id=? LIMIT 1").bind(itemId).first();
  if(linked)return json({ok:false,error:"planner_item_already_converted",message:"План связан с публикацией и не может быть удалён отдельно."},409);
  const result=await env.DB.prepare("DELETE FROM social_planner_items WHERE id=? AND NOT EXISTS(SELECT 1 FROM social_planner_post_links WHERE planner_item_id=?)").bind(itemId,itemId).run();
  if(Number(result.meta?.changes||0)!==1){
    const after=await env.DB.prepare("SELECT post_id FROM social_planner_post_links WHERE planner_item_id=? LIMIT 1").bind(itemId).first();
    if(after)return json({ok:false,error:"planner_item_already_converted",message:"План связан с публикацией и не может быть удалён отдельно."},409);
    return json({ok:false,error:"planner_item_not_found"},404);
  }
  await recordActivity(env,{action:"planner.deleted",entityType:"planner_item",entityId:itemId,summary:"Удалён план карусели или Story"});
  return json({ok:true,deleted:true,itemId});
}

function normalizeMediaListOptions(url){
  const fromDate=(url.searchParams.get("from")||"").trim();
  const toDate=(url.searchParams.get("to")||"").trim();
  const sort=(url.searchParams.get("sort")||"newest").trim();
  const validDate=value=>{
    if(!value)return true;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const parsed=new Date(value+"T00:00:00.000Z");
    return !Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
  };
  if(!validDate(fromDate)||!validDate(toDate))return {ok:false,error:"invalid_media_date"};
  if(fromDate&&toDate&&fromDate>toDate)return {ok:false,error:"invalid_media_date_range"};
  const orders={
    newest:"m.created_at DESC,m.id DESC",
    oldest:"m.created_at ASC,m.id ASC",
    name:"COALESCE(m.original_filename,'') COLLATE NOCASE ASC,m.created_at DESC",
    size:"m.byte_size DESC,m.created_at DESC"
  };
  if(!Object.hasOwn(orders,sort))return {ok:false,error:"invalid_media_sort"};
  return {ok:true,fromDate:fromDate||null,toDate:toDate||null,sort,orderBy:orders[sort]};
}

async function listMediaLibrary(url,env){
  const query=(url.searchParams.get("q")||"").trim().slice(0,100);
  const type=url.searchParams.get("type")||"all";
  const folderId=url.searchParams.get("folderId")||"all";
  const favoritesOnly=url.searchParams.get("favorite")==="1";
  const options=normalizeMediaListOptions(url);
  if(!options.ok)return json({ok:false,error:options.error},400);
  const limit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||60)||60));
  const offset=Math.min(5000,Math.max(0,Number(url.searchParams.get("offset")||0)||0));
  if(!["all","image","video"].includes(type))return json({ok:false,error:"invalid_media_type_filter"},400);
  if(folderId!=="all"&&folderId!=="unfiled"&&!/^[0-9a-f-]{36}$/i.test(folderId))return json({ok:false,error:"invalid_folder_id"},400);

  const where=["m.is_deleting=0"],params=[];
  if(query){where.push("(COALESCE(m.original_filename,'') LIKE ? COLLATE NOCASE OR EXISTS (SELECT 1 FROM social_media_tag_links search_link JOIN social_media_tags search_tag ON search_tag.id=search_link.tag_id WHERE search_link.media_id=m.id AND search_tag.name LIKE ? COLLATE NOCASE))");params.push("%"+query+"%","%"+query+"%")}
  if(type==="image")where.push("m.mime_type LIKE 'image/%'");
  if(type==="video")where.push("m.mime_type LIKE 'video/%'");
  if(folderId==="unfiled")where.push("m.folder_id IS NULL");
  else if(folderId!=="all"){where.push("m.folder_id=?");params.push(folderId)}
  if(favoritesOnly)where.push("m.is_favorite=1");
  if(options.fromDate){where.push("date(m.created_at,'+5 hours')>=date(?)");params.push(options.fromDate)}
  if(options.toDate){where.push("date(m.created_at,'+5 hours')<=date(?)");params.push(options.toDate)}

  const [mediaResult,folderResult]=await Promise.all([
    env.DB.prepare(
      "SELECT m.id,m.mime_type,m.byte_size,m.original_filename,m.alt_text,m.created_at,m.folder_id,m.is_favorite,f.name AS folder_name,"+
      "COALESCE((SELECT json_group_array(tag.name) FROM social_media_tag_links link JOIN social_media_tags tag ON tag.id=link.tag_id WHERE link.media_id=m.id),'[]') AS tags_json,"+
      "(SELECT COUNT(DISTINCT target.post_id) FROM social_post_targets target JOIN json_each(target.media_ids_json) media_ref ON 1=1 WHERE media_ref.value=m.id)+("+
      "SELECT COUNT(DISTINCT planner.item_id) FROM social_planner_media planner WHERE planner.media_id=m.id) AS usage_count "+
      "FROM social_media m LEFT JOIN social_media_folders f ON f.id=m.folder_id WHERE "+where.join(" AND ")+
      " ORDER BY "+options.orderBy+" LIMIT ? OFFSET ?"
    ).bind(...params,limit,offset).all(),
    env.DB.prepare(
      "SELECT f.id,f.name,f.created_at,COUNT(m.id) AS media_count FROM social_media_folders f "+
      "LEFT JOIN social_media m ON m.folder_id=f.id AND m.is_deleting=0 GROUP BY f.id ORDER BY f.name COLLATE NOCASE"
    ).all()
  ]);
  const media=(mediaResult.results||[]).map(row=>{
    let tags=[];try{tags=JSON.parse(row.tags_json||"[]")}catch{}
    return {...row,tags,is_favorite:Number(row.is_favorite)===1,usage_count:Number(row.usage_count||0)};
  });
  return json({
    ok:true,media,folders:folderResult.results||[],offset,limit,
    filters:{fromDate:options.fromDate,toDate:options.toDate,sort:options.sort},
    hasMore:media.length===limit
  });
}
async function createMediaFolder(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeMediaFolderName(input.name);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Название папки должно содержать от 1 до 60 символов."},400);
  const id=uuid();
  try{
    await env.DB.prepare("INSERT INTO social_media_folders(id,name) VALUES(?,?)").bind(id,normalized.name).run();
  }catch(error){
    if(String(error?.message||error).toLowerCase().includes("unique"))return json({ok:false,error:"folder_name_exists"},409);
    throw error;
  }
  await recordActivity(env,{action:"media.folder.created",entityType:"media_folder",entityId:id,summary:"Создана папка медиатеки"});
  return json({ok:true,folder:{id,name:normalized.name,media_count:0}},201);
}
async function updateMediaFolder(request,folderId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeMediaFolderName(input.name);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Название папки должно содержать от 1 до 60 символов."},400);
  try{
    const result=await env.DB.prepare("UPDATE social_media_folders SET name=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(normalized.name,folderId).run();
    if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"folder_not_found"},404);
  }catch(error){
    if(String(error?.message||error).toLowerCase().includes("unique"))return json({ok:false,error:"folder_name_exists"},409);
    throw error;
  }
  await recordActivity(env,{action:"media.folder.renamed",entityType:"media_folder",entityId:folderId,summary:"Переименована папка медиатеки"});
  return json({ok:true,folder:{id:folderId,name:normalized.name}});
}
async function deleteMediaFolder(folderId,env){
  const results=await env.DB.batch([
    env.DB.prepare("UPDATE social_media SET folder_id=NULL WHERE folder_id=?").bind(folderId),
    env.DB.prepare("DELETE FROM social_media_folders WHERE id=?").bind(folderId)
  ]);
  if(Number(results?.[1]?.meta?.changes||0)!==1)return json({ok:false,error:"folder_not_found"},404);
  await recordActivity(env,{action:"media.folder.deleted",entityType:"media_folder",entityId:folderId,summary:"Удалена папка медиатеки"});
  return json({ok:true,deleted:true,folderId,movedToUnfiled:Number(results?.[0]?.meta?.changes||0)});
}
async function updateMediaItem(request,mediaId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const current=await env.DB.prepare("SELECT id,folder_id,alt_text,is_favorite,is_deleting FROM social_media WHERE id=? LIMIT 1").bind(mediaId).first();
  if(!current||Number(current.is_deleting)===1)return json({ok:false,error:"media_not_found"},404);
  let folderId=current.folder_id;
  if(Object.prototype.hasOwnProperty.call(input,"folderId")){
    folderId=input.folderId===null||input.folderId===""?null:String(input.folderId);
    if(folderId){
      if(!/^[0-9a-f-]{36}$/i.test(folderId))return json({ok:false,error:"invalid_folder_id"},400);
      const folder=await env.DB.prepare("SELECT id FROM social_media_folders WHERE id=? LIMIT 1").bind(folderId).first();
      if(!folder)return json({ok:false,error:"folder_not_found"},404);
    }
  }
  const altText=Object.prototype.hasOwnProperty.call(input,"altText")?String(input.altText||"").trim():String(current.alt_text||"");
  if(altText.length>1000)return json({ok:false,error:"alt_text_too_long"},400);
  const favorite=Object.prototype.hasOwnProperty.call(input,"isFavorite")?(input.isFavorite===true||input.isFavorite===1?1:input.isFavorite===false||input.isFavorite===0?0:null):Number(current.is_favorite||0);
  if(favorite===null)return json({ok:false,error:"invalid_favorite_value"},400);
  const result=await env.DB.prepare(
    "UPDATE social_media SET folder_id=?,alt_text=?,is_favorite=? WHERE id=? AND is_deleting=0"
  ).bind(folderId,altText||null,favorite,mediaId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"media_not_found"},404);
  await recordActivity(env,{action:"media.updated",entityType:"media",entityId:mediaId,summary:"Обновлены настройки медиафайла",metadata:{favorite:Boolean(favorite),inFolder:Boolean(folderId)}});
  return json({ok:true,updated:true,mediaId,folderId,altText,isFavorite:Boolean(favorite)});
}
async function replaceMediaTags(request,mediaId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeMediaTags(input.tags);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Разрешено до 12 тегов длиной до 32 символов."},400);
  const media=await env.DB.prepare("SELECT id FROM social_media WHERE id=? AND is_deleting=0 LIMIT 1").bind(mediaId).first();
  if(!media)return json({ok:false,error:"media_not_found"},404);
  const statements=[env.DB.prepare("DELETE FROM social_media_tag_links WHERE media_id=?").bind(mediaId)];
  for(const name of normalized.tags){
    const tagId=uuid();
    statements.push(env.DB.prepare("INSERT INTO social_media_tags(id,name) VALUES(?,?) ON CONFLICT(name) DO NOTHING").bind(tagId,name));
    statements.push(env.DB.prepare(
      "INSERT INTO social_media_tag_links(media_id,tag_id) SELECT ?,id FROM social_media_tags WHERE name=? COLLATE NOCASE ON CONFLICT(media_id,tag_id) DO NOTHING"
    ).bind(mediaId,name));
  }
  await env.DB.batch(statements);
  await recordActivity(env,{action:"media.tags.updated",entityType:"media",entityId:mediaId,summary:"Обновлены теги медиафайла",metadata:{tagCount:normalized.tags.length}});
  return json({ok:true,mediaId,tags:normalized.tags});
}
async function deleteMediaItem(mediaId,env){
  const current=await env.DB.prepare("SELECT id,r2_key,is_deleting,delete_started_at FROM social_media WHERE id=? LIMIT 1").bind(mediaId).first();
  if(!current)return json({ok:false,error:"media_not_found"},404);
  const lock=await env.DB.prepare(
    "UPDATE social_media SET is_deleting=1,delete_started_at=CURRENT_TIMESTAMP WHERE id=? AND ("+
    "(is_deleting=0 AND NOT EXISTS (SELECT 1 FROM social_post_targets target JOIN json_each(target.media_ids_json) media_ref ON 1=1 WHERE media_ref.value=social_media.id) "+
    "AND NOT EXISTS(SELECT 1 FROM social_planner_media planner WHERE planner.media_id=social_media.id)) "+
    "OR (is_deleting=1 AND (delete_started_at IS NULL OR delete_started_at < datetime('now','-5 minutes'))))"
  ).bind(mediaId).run();
  if(Number(lock.meta?.changes||0)!==1){
    const usage=await env.DB.prepare(
      "SELECT (SELECT COUNT(DISTINCT target.post_id) FROM social_post_targets target JOIN json_each(target.media_ids_json) media_ref ON 1=1 WHERE media_ref.value=?)+ "+
      "(SELECT COUNT(DISTINCT planner.item_id) FROM social_planner_media planner WHERE planner.media_id=?) AS usage_count"
    ).bind(mediaId,mediaId).first();
    if(Number(usage?.usage_count||0)>0)return json({ok:false,error:"media_in_use",usageCount:Number(usage.usage_count)},409);
    return json({ok:false,error:"media_delete_in_progress",message:"A deletion is active. Retry after its recovery window."},409);
  }
  try{
    await env.MEDIA.delete(current.r2_key);
  }catch(error){
    await env.DB.prepare("UPDATE social_media SET is_deleting=0,delete_started_at=NULL WHERE id=? AND is_deleting=1").bind(mediaId).run();
    throw error;
  }
  const deleted=await env.DB.prepare("DELETE FROM social_media WHERE id=? AND is_deleting=1").bind(mediaId).run();
  if(Number(deleted.meta?.changes||0)!==1)return json({ok:false,error:"media_delete_finalize_failed"},500);
  await recordActivity(env,{action:"media.deleted",entityType:"media",entityId:mediaId,summary:"Удалён медиафайл"});
  return json({ok:true,deleted:true,mediaId});
}

function canEditPost(post){
  return !!post&&["draft","scheduled"].includes(post.status)&&
    ["pending","failed"].includes(post.target_status)&&
    !post.external_post_id&&!post.publish_lock_token&&!post.publish_lock_expires_at;
}
function validateSchedule(value){
  if(value===undefined||value===null||value==="")return {ok:true,status:"draft",scheduledAt:null};
  const scheduled=new Date(value);
  if(Number.isNaN(scheduled.getTime()))return {ok:false,error:"invalid_scheduled_at"};
  if(scheduled.getTime()<Date.now()+60_000)return {ok:false,error:"scheduled_at_must_be_at_least_1_minute_in_future"};
  return {ok:true,status:"scheduled",scheduledAt:scheduled.toISOString()};
}
function isSupportedPostMedia(postType,mimeType){
  if(postType==="reel")return mimeType==="video/mp4"||mimeType==="video/quicktime";
  if(postType==="image")return mimeType==="image/jpeg";
  return false;
}

async function createDraft(request, env) {
  let input;
  try { input = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
  const caption = typeof input.caption === "string" ? input.caption.trim() : "";
  const mediaId = typeof input.mediaId === "string" ? input.mediaId : "";
  if (!mediaId) return json({ ok: false, error: "media_id_required" }, 400);
  if (caption.length > 2200) return json({ ok: false, error: "caption_too_long", maxLength: 2200 }, 400);

  let scheduledAt = null;
  let postStatus = "draft";
  if (input.scheduledAt !== undefined && input.scheduledAt !== null && input.scheduledAt !== "") {
    const date = new Date(input.scheduledAt);
    if (Number.isNaN(date.getTime())) return json({ ok: false, error: "invalid_scheduled_at" }, 400);
    if (date.getTime() < Date.now() + 60_000) {
      return json({ ok: false, error: "scheduled_at_must_be_at_least_1_minute_in_future" }, 400);
    }
    scheduledAt = date.toISOString();
    postStatus = "scheduled";
  }

  const identity=adminContext(request),needsApproval=identity.role==="editor";
  if(needsApproval)postStatus="draft";
  const approvalStatus=needsApproval?"pending":"approved";

  const media = await env.DB.prepare(
    "SELECT id, mime_type, is_deleting FROM social_media WHERE id = ? AND is_deleting=0 LIMIT 1"
  ).bind(mediaId).first();
  if (!media) return json({ ok: false, error: "media_not_found" }, 404);
  const postType = input.postType === "reel" ? "reel" : "image";
  const isTrialReel=postType==="reel"&&input.isTrialReel===true;
  const trialGraduationStrategy=String(input.trialGraduationStrategy||"MANUAL").toUpperCase();
  if(isTrialReel&&!["MANUAL","SS_PERFORMANCE"].includes(trialGraduationStrategy))return json({ok:false,error:"trial_graduation_strategy_invalid"},400);
  if (postType === "reel" && media.mime_type !== "video/mp4" && media.mime_type !== "video/quicktime") return json({ok:false,error:"reel_video_required"},415);
  if (postType === "image" && media.mime_type !== "image/jpeg") return json({ok:false,error:"jpeg_required"},415);

  const channel = await env.DB.prepare(
    "SELECT id, external_account_id, username FROM social_channels WHERE platform = 'instagram' AND status = 'connected' ORDER BY created_at ASC LIMIT 1"
  ).first();
  if (!channel) return json({ ok: false, error: "instagram_channel_not_connected" }, 409);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"staging_test_account_id_missing"},503);
  if(String(channel.external_account_id)!==accountId)return json({ok:false,error:"instagram_channel_account_mismatch"},409);

  const postId = uuid();
  const targetId = uuid();
  const created=await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO social_posts (id,caption,post_type,status,scheduled_at,approval_status,trial_strategy) SELECT ?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM social_media WHERE id=? AND is_deleting=0)"
    ).bind(postId,caption,postType,postStatus,scheduledAt,approvalStatus,isTrialReel?trialGraduationStrategy:"none",mediaId),
    env.DB.prepare(
      "INSERT INTO social_post_targets (id,post_id,channel_id,media_ids_json,status) SELECT ?,?,?,?,'pending' WHERE EXISTS (SELECT 1 FROM social_media WHERE id=? AND is_deleting=0) AND EXISTS (SELECT 1 FROM social_posts WHERE id=?)"
    ).bind(targetId,postId,channel.id,JSON.stringify([mediaId]),mediaId,postId),
    env.DB.prepare("DELETE FROM social_posts WHERE id=? AND NOT EXISTS (SELECT 1 FROM social_post_targets WHERE post_id=?)").bind(postId,postId),
    env.DB.prepare("INSERT INTO social_approval_requests(id,post_id,requested_by,status) SELECT ?,?,?,'pending' WHERE ?=1 AND EXISTS (SELECT 1 FROM social_posts WHERE id=?)").bind(uuid(),postId,identity.name||identity.actor,needsApproval?1:0,postId)
  ]);
  if(Number(created?.[1]?.meta?.changes||0)!==1)return json({ok:false,error:"media_unavailable",message:"Файл уже удаляется или недоступен. Обновите медиатеку."},409);

  await recordActivity(env,{actor:identity.name||identity.actor,action:"post.created",entityType:"post",entityId:postId,summary:needsApproval?"Материал отправлен на согласование":postStatus==="scheduled"?"Создана запланированная публикация":"Создан черновик публикации",metadata:{postType,status:postStatus,approvalStatus}});
  if(needsApproval)await createAdminNotification(env,{type:"post.approval.pending",title:"Новая публикация ожидает согласования",message:"Контент-менеджер отправил материал на проверку.",entityType:"post",entityId:postId});
  return json({
    ok: true,
    post: { id: postId, type: postType, status: postStatus, approvalStatus, scheduledAt, caption },
    target: { id: targetId, platform: "instagram", username: channel.username }
  }, 201);
}

async function updatePost(request, postId, env) {
  let input;
  try { input = await request.json(); } catch { return json({ ok:false,error:"invalid_json" },400); }
  const current=await env.DB.prepare(
    "SELECT p.id,p.caption,p.post_type,p.status,p.approval_status,p.scheduled_at,p.trial_strategy,t.id AS target_id,t.status AS target_status,t.external_post_id,t.publish_lock_token,t.publish_lock_expires_at,t.media_ids_json FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id WHERE p.id=? LIMIT 1"
  ).bind(postId).first();
  if(!current)return json({ok:false,error:"post_not_found"},404);
  if(!canEditPost(current))return json({ok:false,error:"post_not_editable",message:"Only drafts and scheduled posts that have not started publishing can be edited."},409);
  const identity=adminContext(request),needsApproval=identity.role==="editor";
  if(needsApproval&&!["pending","rejected"].includes(current.approval_status)){
    return json({ok:false,error:"approval_required",message:"Editors can only revise material that is awaiting review or was returned for changes."},403);
  }
  const caption=typeof input.caption==="string"?input.caption.trim():String(current.caption||"");
  if(caption.length>2200)return json({ok:false,error:"caption_too_long",maxLength:2200},400);
  const postType=input.postType===undefined?current.post_type:input.postType;
  if(!["image","reel"].includes(postType))return json({ok:false,error:"invalid_post_type"},400);
  const isTrialReel=postType==="reel"&&(input.isTrialReel===undefined?String(current.trial_strategy||"none")!=="none":input.isTrialReel===true);
  const trialGraduationStrategy=String(input.trialGraduationStrategy||current.trial_graduation_strategy||"MANUAL").toUpperCase();
  if(isTrialReel&&!["MANUAL","SS_PERFORMANCE"].includes(trialGraduationStrategy))return json({ok:false,error:"trial_graduation_strategy_invalid"},400);
  const schedule=validateSchedule(input.scheduledAt===undefined?current.scheduled_at:input.scheduledAt);
  if(!schedule.ok)return json({ok:false,error:schedule.error,message:schedule.error==="invalid_scheduled_at"?"Указана некорректная дата.":"Время публикации должно быть минимум на минуту позже текущего."},400);
  const nextStatus=needsApproval?"draft":schedule.status;
  const nextApprovalStatus=needsApproval?"pending":(current.approval_status||"approved");
  let originalMediaIds=[];
  try{originalMediaIds=JSON.parse(current.media_ids_json||"[]")}catch{return json({ok:false,error:"post_media_reference_invalid"},409)}
  const existingMediaId=Array.isArray(originalMediaIds)?String(originalMediaIds[0]||""):"";
  const mediaId=typeof input.mediaId==="string"&&input.mediaId.trim()?input.mediaId.trim():existingMediaId;
  if(!mediaId)return json({ok:false,error:"media_id_required"},400);
  const media=await env.DB.prepare("SELECT id,mime_type,is_deleting FROM social_media WHERE id=? AND is_deleting=0 LIMIT 1").bind(mediaId).first();
  if(!media)return json({ok:false,error:"media_not_found"},404);
  if(!isSupportedPostMedia(postType,media.mime_type))return json({ok:false,error:postType==="reel"?"reel_video_required":"jpeg_required"},415);
  const nextMediaIds=JSON.stringify([mediaId]);
  const results=await env.DB.batch([
    env.DB.prepare("UPDATE social_posts SET caption=?,post_type=?,status=?,scheduled_at=?,approval_status=?,trial_strategy=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('draft','scheduled') AND EXISTS (SELECT 1 FROM social_post_targets t WHERE t.id=? AND t.post_id=social_posts.id AND t.status IN ('pending','failed') AND t.external_post_id IS NULL AND t.publish_lock_token IS NULL AND t.publish_lock_expires_at IS NULL) AND EXISTS (SELECT 1 FROM social_media m WHERE m.id=? AND m.is_deleting=0)")
      .bind(caption,postType,nextStatus,schedule.scheduledAt,nextApprovalStatus,isTrialReel?trialGraduationStrategy:"none",postId,current.target_id,mediaId),
    env.DB.prepare("UPDATE social_post_targets SET media_ids_json=?,container_id=NULL,status='pending',error_message=NULL WHERE id=? AND post_id=? AND status IN ('pending','failed') AND external_post_id IS NULL AND publish_lock_token IS NULL AND publish_lock_expires_at IS NULL AND EXISTS (SELECT 1 FROM social_posts p WHERE p.id=? AND p.status IN ('draft','scheduled')) AND EXISTS (SELECT 1 FROM social_media m WHERE m.id=? AND m.is_deleting=0)")
      .bind(nextMediaIds,current.target_id,postId,postId,mediaId),
    env.DB.prepare("INSERT INTO social_approval_requests(id,post_id,requested_by,status) SELECT ?,?,?,'pending' WHERE ?=1 AND NOT EXISTS (SELECT 1 FROM social_approval_requests WHERE post_id=? AND status='pending')")
      .bind(uuid(),postId,identity.name||identity.actor,needsApproval?1:0,postId)
  ]);
  const parentChanges=Number(results?.[0]?.meta?.changes||0),targetChanges=Number(results?.[1]?.meta?.changes||0);
  if(parentChanges!==1||targetChanges!==1)return json({ok:false,error:"post_edit_conflict",message:"Публикация уже изменила статус или начала отправляться. Обновите контент-план и проверьте её состояние."},409);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"post.updated",entityType:"post",entityId:postId,summary:needsApproval?"Материал исправлен и повторно отправлен на согласование":"Обновлена публикация",metadata:{postType,status:nextStatus,approvalStatus:nextApprovalStatus}});
  if(needsApproval&&current.approval_status==="rejected")await createAdminNotification(env,{type:"post.approval.pending",title:"Материал повторно отправлен на согласование",message:"Контент-менеджер исправил публикацию.",entityType:"post",entityId:postId});
  return json({ok:true,updated:true,post:{id:postId,caption,postType,status:nextStatus,approvalStatus:nextApprovalStatus,scheduledAt:schedule.scheduledAt,mediaId}});
}

async function deletePost(postId, env) {
  const current=await env.DB.prepare(
    "SELECT p.id,p.status,t.id AS target_id,t.status AS target_status,t.external_post_id,t.publish_lock_token,t.publish_lock_expires_at FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id WHERE p.id=? LIMIT 1"
  ).bind(postId).first();
  if(!current)return json({ok:false,error:"post_not_found"},404);
  if(!canEditPost(current))return json({ok:false,error:"post_not_deletable",message:"Only drafts and scheduled posts that have not started publishing can be deleted."},409);
  const results=await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM social_post_targets WHERE id=? AND post_id=? AND status IN ('pending','failed') AND external_post_id IS NULL AND publish_lock_token IS NULL AND publish_lock_expires_at IS NULL AND EXISTS (SELECT 1 FROM social_posts p WHERE p.id=? AND p.status IN ('draft','scheduled'))"
    ).bind(current.target_id,postId,postId),
    env.DB.prepare(
      "DELETE FROM social_posts WHERE id=? AND status IN ('draft','scheduled') AND NOT EXISTS (SELECT 1 FROM social_post_targets t WHERE t.post_id=social_posts.id)"
    ).bind(postId)
  ]);
  if(Number(results?.[0]?.meta?.changes||0)!==1||Number(results?.[1]?.meta?.changes||0)!==1){
    return json({ok:false,error:"post_delete_conflict",message:"Публикация изменила состояние и не была удалена. Обновите список."},409);
  }
  await recordActivity(env,{action:"post.deleted",entityType:"post",entityId:postId,summary:"Удалена публикация"});
  return json({ok:true,deleted:true,postId});
}

async function getReconcileCandidates(postId, env) {
  const post=await env.DB.prepare(
    "SELECT p.id,p.caption,p.post_type,p.created_at,t.publish_unknown_at,t.status AS target_status,c.external_account_id,m.mime_type "+
    "FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id "+
    "JOIN social_channels c ON c.id=t.channel_id "+
    "LEFT JOIN social_media m ON m.id=json_extract(t.media_ids_json,'$[0]') "+
    "WHERE p.id=? AND c.platform='instagram' LIMIT 1"
  ).bind(postId).first();
  if(!post)return json({ok:false,error:"post_not_found"},404);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"staging_test_account_id_missing"},503);
  if(String(post.external_account_id)!==accountId)return json({ok:false,error:"instagram_channel_account_mismatch"},409);
  if(post.target_status !== "publish_unknown"){
    return json({ok:false,error:"reconciliation_not_required",message:"Only posts with an ambiguous publish result can be reconciled."},409);
  }
  if(!env.META_SYSTEM_USER_ACCESS_TOKEN)return json({ok:false,error:"meta_token_missing"},503);
  const isStory=post.post_type==="story";
  const edge=isStory
    ?await graphGet("/"+encodeURIComponent(post.external_account_id)+"/stories?fields=id,caption,media_type,timestamp,permalink&limit=50",env.META_SYSTEM_USER_ACCESS_TOKEN)
    :await graphGet("/"+encodeURIComponent(post.external_account_id)+"/media?fields=id,caption,media_type,timestamp,permalink&limit=50",env.META_SYSTEM_USER_ACCESS_TOKEN);
  const expectedType=expectedInstagramMediaType(post.post_type,post.mime_type);
  const sourceTime=post.publish_unknown_at||post.created_at;
  const createdAt=Date.parse(sourceTime+((sourceTime||"").endsWith("Z")?"":"Z"));
  const candidates=(Array.isArray(edge.data)?edge.data:[]).map(item=>{
    const timestamp=Date.parse(item.timestamp||"");
    const timeMatches=Number.isFinite(timestamp)&&Number.isFinite(createdAt)&&timestamp>=createdAt-10*60*1000&&timestamp<=Date.now()+5*60*1000;
    const captionMatches=isStory?(item.caption==null||String(item.caption)===String(post.caption||"")):String(item.caption||"")===String(post.caption||"");
    const typeMatches=item.media_type===expectedType;
    return {
      id:String(item.id||""),caption:item.caption||"",mediaType:item.media_type||null,
      timestamp:item.timestamp||null,permalink:item.permalink||null,
      matches:captionMatches&&typeMatches&&timeMatches
    };
  });
  return json({
    ok:true,postId,
    message:isStory
      ?"Instagram Stories are time-limited. Open the Story permalink and verify it manually; suggestions never change publication state."
      :"Candidates are suggestions only. Open the Instagram permalink and verify the exact media before confirming; no candidate is marked published automatically.",
    candidates
  });
}

async function confirmReconcile(request,postId,env){
  let input;
  try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const mediaId=String(input.mediaId||"").trim();
  if(!isValidInstagramMediaId(mediaId))return json({ok:false,error:"invalid_media_id"},400);
  const post=await env.DB.prepare(
    "SELECT p.id,p.caption,p.post_type,p.created_at,t.publish_unknown_at,t.id AS target_id,t.status AS target_status,"+
    "t.publish_lock_token,t.publish_lock_expires_at,c.external_account_id,m.mime_type "+
    "FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id "+
    "JOIN social_channels c ON c.id=t.channel_id "+
    "LEFT JOIN social_media m ON m.id=json_extract(t.media_ids_json,'$[0]') "+
    "WHERE p.id=? AND c.platform='instagram' LIMIT 1"
  ).bind(postId).first();
  if(!post)return json({ok:false,error:"post_not_found"},404);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"staging_test_account_id_missing"},503);
  if(String(post.external_account_id)!==accountId)return json({ok:false,error:"instagram_channel_account_mismatch"},409);
  const publishLockActive = post.publish_lock_expires_at && Date.parse(String(post.publish_lock_expires_at).replace(" ","T")+"Z")>Date.now();
  if(post.target_status!=="publish_unknown"||(post.publish_lock_token&&publishLockActive)){
    return json({ok:false,error:"post_not_reconcilable",message:"The target is not in a stable manual-review state."},409);
  }
  if(!env.META_SYSTEM_USER_ACCESS_TOKEN)return json({ok:false,error:"meta_token_missing"},503);
  const isStory=post.post_type==="story";
  const edge=isStory
    ?await graphGet("/"+encodeURIComponent(post.external_account_id)+"/stories?fields=id,media_type,timestamp,permalink&limit=50",env.META_SYSTEM_USER_ACCESS_TOKEN)
    :await graphGet("/"+encodeURIComponent(post.external_account_id)+"/media?fields=id,caption,media_type,timestamp,permalink&limit=50",env.META_SYSTEM_USER_ACCESS_TOKEN);
  const item=(Array.isArray(edge.data)?edge.data:[]).find(candidate=>String(candidate.id)===mediaId);
  if(!item)return json({
    ok:false,error:"media_not_found_in_account",
    message:isStory
      ?"The selected Story was not found in the account's currently available Stories. An expired Story is not proof that publishing failed; leave the target in manual review."
      :"The selected media was not found in the connected account's latest 50 posts."
  },422);
  const expectedType=expectedInstagramMediaType(post.post_type,post.mime_type);
  const sourceTime=post.publish_unknown_at||post.created_at;
  const createdAt=Date.parse(sourceTime+((sourceTime||"").endsWith("Z")?"":"Z"));
  const timestamp=Date.parse(item.timestamp||"");
  const captionMatches=isStory||String(item.caption||"")===String(post.caption||"");
  const valid=captionMatches&&item.media_type===expectedType&&Number.isFinite(timestamp)&&Number.isFinite(createdAt)&&
    timestamp>=createdAt-10*60*1000&&timestamp<=Date.now()+5*60*1000;
  if(!valid)return json({ok:false,error:"media_does_not_match_post",message:"Caption (where available), media type, or publication time does not match this post."},422);
  const update=await env.DB.prepare(
    "UPDATE social_post_targets SET external_post_id=?,status='published',published_at=?,error_message=NULL,publish_lock_token=NULL,publish_lock_expires_at=NULL "+
    "WHERE id=? AND status='publish_unknown' AND external_post_id IS NULL AND (publish_lock_token IS NULL OR datetime(publish_lock_expires_at) <= datetime('now'))"
  ).bind(mediaId,item.timestamp,post.target_id).run();
  if(Number(update.meta?.changes||0)!==1)return json({ok:false,error:"reconciliation_race",message:"The target changed while reconciliation was in progress. Refresh and retry."},409);
  await env.DB.prepare(
    "UPDATE social_posts SET status='published',published_at=?,updated_at=CURRENT_TIMESTAMP WHERE id=?"
  ).bind(item.timestamp,postId).run();
  return json({ok:true,reconciled:true,postId,instagramMediaId:mediaId,permalink:item.permalink||null});
}

async function publishDraft(postId, env) {
  const post = await env.DB.prepare(
    "SELECT p.id AS post_id, p.caption, p.post_type, p.status AS post_status, p.approval_status, p.scheduled_at, p.trial_strategy, "+
    "t.id AS target_id, t.status AS target_status, t.container_id, t.external_post_id, t.published_at AS target_published_at, t.media_ids_json, "+
    "t.publish_media_state_json, t.publish_lock_expires_at, c.external_account_id, c.username, "+
    "m.id AS media_id, m.r2_key, m.mime_type, m.alt_text "+
    "FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id "+
    "JOIN social_channels c ON c.id=t.channel_id "+
    "JOIN social_media m ON m.id=json_extract(t.media_ids_json,'$[0]') "+
    "WHERE p.id=? AND c.platform='instagram' LIMIT 1"
  ).bind(postId).first();

  if (!post) return json({ ok:false,error:"post_not_found_or_missing_media" },404);
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return json({ok:false,error:"staging_test_account_id_missing",message:"Укажите тестовый Instagram Account ID в Staging."},503);
  if(String(post.external_account_id)!==accountId)return json({ok:false,error:"instagram_channel_account_mismatch"},409);
  if (post.approval_status && post.approval_status !== "approved") return json({ok:false,error:"approval_required",message:"Публикация ожидает согласования."},409);
  if (post.target_status === "published" || post.external_post_id) {
    await env.DB.prepare(
      "UPDATE social_posts SET status='published',published_at=COALESCE(published_at,?),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status!='published'"
    ).bind(post.target_published_at||null,postId).run();
    return json({ ok:true,alreadyPublished:true,postId,instagramMediaId:post.external_post_id||null });
  }
  if (post.target_status === "publish_unknown") {
    return json({ ok:false,error:"publish_result_unknown",message:"Meta may have accepted this publication. Reconcile the Instagram account before retrying; automatic republish is blocked.",postId },409);
  }
  if (!env.META_SYSTEM_USER_ACCESS_TOKEN) return json({ ok:false,error:"meta_token_missing" },503);

  let mediaIds=[];
  try { mediaIds=JSON.parse(post.media_ids_json||"[]"); } catch { return json({ok:false,error:"post_media_reference_invalid"},409); }
  const normalizedMedia=normalizePostMediaIds(post.post_type,mediaIds);
  if(!normalizedMedia.ok)return json({ok:false,error:normalizedMedia.error},409);
  const mediaRows=await env.DB.prepare(
    "SELECT id,r2_key,mime_type,alt_text,is_deleting FROM social_media WHERE id IN ("+mediaIds.map(()=>"?").join(",")+")"
  ).bind(...mediaIds).all();
  const rows=mediaRows.results||[];
  if(rows.length!==mediaIds.length)return json({ok:false,error:"post_media_reference_invalid",message:"Один или несколько файлов публикации недоступны."},409);
  const byId=new Map(rows.map(row=>[row.id,row]));
  const assets=mediaIds.map(id=>byId.get(id));
  if(assets.some(asset=>!asset||Number(asset.is_deleting)===1))return json({ok:false,error:"post_media_unavailable"},409);
  const validation=validatePostMediaAssets(post.post_type,assets);
  if(!validation.ok)return json({ok:false,error:validation.error},415);

  const isReel=post.post_type==="reel";
  const isCarousel=post.post_type==="carousel";
  const isStory=post.post_type==="story";
  const savedCarouselState=isCarousel?normalizeCarouselContainerState(post.publish_media_state_json,mediaIds):null;
  if(isCarousel&&!savedCarouselState.ok)return json({ok:false,error:savedCarouselState.error,message:"Последовательность файлов изменилась. Необходимо проверить публикацию перед повтором."},409);
  const lockToken=uuid();
  const claim=await env.DB.prepare(
    "UPDATE social_post_targets SET status='publishing', publish_lock_token=?, publish_lock_expires_at=datetime('now','+5 minutes'), publish_attempt_count=publish_attempt_count+1, error_message=NULL "+
    "WHERE id=? AND external_post_id IS NULL AND media_ids_json=? AND status IN ('pending','failed','publishing') "+
    "AND (publish_lock_expires_at IS NULL OR datetime(publish_lock_expires_at) <= datetime('now')) "+
    "AND EXISTS(SELECT 1 FROM social_posts p WHERE p.id=social_post_targets.post_id AND p.status=? AND p.caption=? AND p.post_type=? AND p.scheduled_at IS ?)"
  ).bind(lockToken,post.target_id,post.media_ids_json,post.post_status,post.caption,post.post_type,post.scheduled_at).run();
  if(Number(claim.meta?.changes||0)!==1){
    return json({ok:false,error:"publish_already_in_progress",message:"Another publishing attempt owns this post, or the post requires manual reconciliation.",postId},409);
  }

  const token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  const mediaUrl=asset=>publicOrigin(env)+"/media/"+asset.id;
  let publishRequestStarted=false;
  let outcome="failed";
  let responseSummary=null;
  let containerId=post.container_id;

  const saveParentContainer=async id=>{
    const result=await env.DB.prepare(
      "UPDATE social_post_targets SET container_id=? WHERE id=? AND publish_lock_token=? AND status='publishing'"
    ).bind(id,post.target_id,lockToken).run();
    if(Number(result.meta?.changes||0)!==1)throw new Error("Could not persist the Meta media container ID.");
  };
  const clearMultiContainers=async()=>{
    await env.DB.prepare(
      "UPDATE social_post_targets SET container_id=NULL,publish_media_state_json=NULL WHERE id=? AND publish_lock_token=? AND status='publishing'"
    ).bind(post.target_id,lockToken).run();
    containerId=null;
  };
  const saveCarouselState=async state=>{
    const result=await env.DB.prepare(
      "UPDATE social_post_targets SET publish_media_state_json=? WHERE id=? AND publish_lock_token=? AND status='publishing'"
    ).bind(JSON.stringify(state),post.target_id,lockToken).run();
    if(Number(result.meta?.changes||0)!==1)throw new Error("Could not persist the Carousel child container state.");
  };

  try {
    if(isCarousel){
      const state=savedCarouselState.state;
      for(const asset of assets){
        let childId=state.childContainers[asset.id];
        if(!childId){
          const child=await graphPost(
            "/"+encodeURIComponent(post.external_account_id)+"/media",
            token,
            buildCarouselChildPayload(asset,mediaUrl(asset))
          );
          if(!child.id)throw new Error("Meta did not return a Carousel child container ID.");
          childId=String(child.id);
          state.childContainers[asset.id]=childId;
          await saveCarouselState(state);
        }
        const childStatus=await graphGet("/"+encodeURIComponent(childId)+"?fields=status_code,status",token);
        if(childStatus.status_code==="ERROR"||childStatus.status_code==="EXPIRED"){
          await clearMultiContainers();
          throw new Error("Meta Carousel child container status: "+childStatus.status_code+(childStatus.status?" — "+childStatus.status:""));
        }
        if(childStatus.status_code!=="FINISHED"){
          outcome="processing";
          responseSummary="carousel_child:"+asset.id+":"+String(childStatus.status_code||"IN_PROGRESS");
          return json({
            ok:true,processing:true,postId,containerId:null,
            status:childStatus.status_code||"IN_PROGRESS",
            pendingMediaId:asset.id,
            retryAfterMs:15000,
            message:"Instagram is still processing a Carousel slide. Check again in about 15 seconds; completed child containers are saved and will not be recreated."
          },202);
        }
      }
      if(!containerId){
        const parent=await graphPost(
          "/"+encodeURIComponent(post.external_account_id)+"/media",
          token,
          buildCarouselParentPayload(post.caption,mediaIds.map(id=>state.childContainers[id]))
        );
        if(!parent.id)throw new Error("Meta did not return the Carousel parent container ID.");
        containerId=String(parent.id);
        await saveParentContainer(containerId);
      }
    }else if(isStory){
      if(!containerId){
        const story=await graphPost(
          "/"+encodeURIComponent(post.external_account_id)+"/media",
          token,
          buildStoryContainerPayload(assets[0],mediaUrl(assets[0]),post.caption)
        );
        if(!story.id)throw new Error("Meta did not return a Story media container ID.");
        containerId=String(story.id);
        await saveParentContainer(containerId);
      }
    }else if(!containerId){
      const container=await graphPost(
        "/"+encodeURIComponent(post.external_account_id)+"/media",
        token,
        {
          ...(isReel?{media_type:"REELS",video_url:mediaUrl(assets[0]),...(post.trial_strategy&&post.trial_strategy!=="none"?{}:{share_to_feed:true})}:{image_url:mediaUrl(assets[0])}),
          ...(isReel&&post.trial_strategy&&post.trial_strategy!=="none"?{trial_params:JSON.stringify({graduation_strategy:post.trial_strategy==="SS_PERFORMANCE"?"SS_PERFORMANCE":"MANUAL"})}:{}),
          caption:post.caption||"",
          ...(!isReel&&assets[0].alt_text?{alt_text:assets[0].alt_text}:{})
        }
      );
      if(!container.id)throw new Error("Meta did not return a media container ID.");
      containerId=String(container.id);
      await saveParentContainer(containerId);
    }

    const status=await graphGet("/"+encodeURIComponent(containerId)+"?fields=status_code,status",token);
    if(status?.status_code==="ERROR"||status?.status_code==="EXPIRED"){
      await clearMultiContainers();
      throw new Error("Meta media container status: "+status.status_code+(status.status?" — "+status.status:""));
    }
    if(!status||status.status_code!=="FINISHED"){
      outcome="processing";
      responseSummary=status?.status_code||"IN_PROGRESS";
      return json({
        ok:true,processing:true,postId,containerId,
        status:status?.status_code||"IN_PROGRESS",
        retryAfterMs:15000,
        message:"Instagram is still processing the media. Check again in about 15 seconds; the existing container will be reused."
      },202);
    }

    // Persist the ambiguous state BEFORE calling media_publish. Cron must never
    // reclaim a request whose remote outcome may already have succeeded.
    const markSubmitting=await env.DB.prepare(
      "UPDATE social_post_targets SET status='publish_unknown', publish_unknown_at=CURRENT_TIMESTAMP, error_message='Publish request started; awaiting Instagram confirmation' "+
      "WHERE id=? AND publish_lock_token=? AND status='publishing'"
    ).bind(post.target_id,lockToken).run();
    if(Number(markSubmitting.meta?.changes||0)!==1)throw new Error("Could not persist the safe pre-publish state; Instagram publish was not started.");
    publishRequestStarted=true;
    const published=await graphPost(
      "/" + encodeURIComponent(post.external_account_id) + "/media_publish",
      token,
      {creation_id:containerId}
    );
    if(!published.id)throw new Error("Meta did not return the published media ID.");
    outcome="published";
    responseSummary="instagram_media_id:"+String(published.id)+(published.config_issue?":config_issue:"+String(published.config_issue):"");
    const markPublished=await env.DB.prepare(
      "UPDATE social_post_targets SET external_post_id=?,status='published',published_at=CURRENT_TIMESTAMP,error_message=NULL,publish_lock_token=NULL,publish_lock_expires_at=NULL WHERE id=? AND status='publish_unknown' AND external_post_id IS NULL AND publish_lock_token=?"
    ).bind(String(published.id),post.target_id,lockToken).run();
    if(Number(markPublished.meta?.changes||0)!==1){
      throw new Error("Instagram accepted the media, but the publishing lock was no longer owned. Manual reconciliation is required.");
    }
    await env.DB.prepare(
      "UPDATE social_posts SET status='published',published_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=?"
    ).bind(postId).run();
    await recordActivity(env,{action:"post.published",entityType:"post",entityId:postId,summary:"Публикация успешно отправлена в Instagram",metadata:{postType:post.post_type,mediaCount:assets.length}});
    await createAdminNotification(env,{type:"post.published",title:"Публикация опубликована",message:"Материал GlowRush успешно опубликован в Instagram.",entityType:"post",entityId:postId});
    const successMessage=isCarousel?"The Instagram Carousel was published successfully.":isStory?"The Instagram Story was published successfully.":isReel?"The Instagram Reel was published successfully.":"The Instagram photo was published successfully.";
    return json({ok:true,published:true,postId,instagramMediaId:String(published.id),username:post.username,configIssue:published.config_issue||null,message:successMessage});
  }catch(error){
    const message=error instanceof Error?error.message:"Instagram publishing failed";
    outcome=publishRequestStarted?"publish_unknown":"failed";
    responseSummary=error?.metaError
      ?JSON.stringify({message,metaError:error.metaError}).slice(0,1000)
      :message.slice(0,1000);
    if(publishRequestStarted){
      await recordActivity(env,{action:"post.publish_unknown",entityType:"post",entityId:postId,summary:"Результат публикации неоднозначен; требуется ручная сверка"});
      await createAdminNotification(env,{type:"post.publish_unknown",title:"Проверьте результат публикации",message:"Instagram мог принять публикацию. Автоматический повтор заблокирован; выполните ручную сверку.",entityType:"post",entityId:postId});
      await env.DB.prepare(
        "UPDATE social_post_targets SET status='publish_unknown',publish_unknown_at=CURRENT_TIMESTAMP,error_message=?,publish_lock_token=NULL,publish_lock_expires_at=NULL WHERE id=? AND publish_lock_token=?"
      ).bind(message.slice(0,1500),post.target_id,lockToken).run();
      return json({ok:false,error:"publish_result_unknown",message:"Meta's publish result is ambiguous. Automatic retry has been blocked to prevent a duplicate.",postId},409);
    }
    const markFailed=await env.DB.prepare(
      "UPDATE social_post_targets SET status='failed',error_message=?,publish_lock_token=NULL,publish_lock_expires_at=NULL WHERE id=? AND publish_lock_token=? AND status='publishing'"
    ).bind(message.slice(0,1500),post.target_id,lockToken).run();
    if(Number(markFailed.meta?.changes||0)!==1){
      return json({ok:false,error:"publish_lock_lost",message:"This publishing attempt no longer owns the target. The newer attempt's state was preserved.",postId},409);
    }
    await env.DB.prepare(
      "UPDATE social_posts SET status='failed',updated_at=CURRENT_TIMESTAMP WHERE id=? "+
      "AND EXISTS(SELECT 1 FROM social_post_targets WHERE post_id=? AND status='failed') "+
      "AND NOT EXISTS(SELECT 1 FROM social_post_targets WHERE post_id=? AND status IN ('publishing','published','publish_unknown'))"
    ).bind(postId,postId,postId).run();
    await recordActivity(env,{action:"post.publish_failed",entityType:"post",entityId:postId,summary:"Не удалось опубликовать материал в Instagram"});
    await createAdminNotification(env,{type:"post.publish_failed",title:"Не удалось опубликовать пост",message:"Проверьте статус и сообщение об ошибке в контент-плане.",entityType:"post",entityId:postId});
    return json({ok:false,error:"instagram_publish_failed",message,postId},502);
  }finally{
    await env.DB.prepare(
      "INSERT INTO social_publish_attempts(id,target_id,attempt_number,outcome,http_status,response_summary) SELECT ?,id,publish_attempt_count,?,NULL,? FROM social_post_targets WHERE id=?"
    ).bind(uuid(),outcome,responseSummary,post.target_id).run();
    await env.DB.prepare(
      "UPDATE social_post_targets SET publish_lock_token=NULL,publish_lock_expires_at=NULL WHERE id=? AND publish_lock_token=?"
    ).bind(post.target_id,lockToken).run();
  }
}

async function cleanupStaleUploads(env){
  const stale=await env.DB.prepare(
    "SELECT id,r2_key,upload_id,upload_state,recovery_action FROM social_upload_sessions "+
    "WHERE (upload_state='uploading' AND created_at < datetime('now','-24 hours') "+
    "AND NOT EXISTS(SELECT 1 FROM social_upload_part_claims c WHERE c.session_id=social_upload_sessions.id AND c.active_token IS NOT NULL AND c.active_since >= datetime('now','-24 hours'))) "+
    "OR (upload_state='aborting' AND updated_at < datetime('now','-5 minutes')) "+
    "OR (upload_state='recovery_required' AND recovery_action IN ('abort','part') AND updated_at < datetime('now','-24 hours')) "+
    "ORDER BY created_at LIMIT 100"
  ).all();
  for(const session of (stale.results||[])){
    const operationToken=uuid();
    const claim=await env.DB.prepare(
      "UPDATE social_upload_sessions SET upload_state='aborting',recovery_action='abort',updated_at=CURRENT_TIMESTAMP,operation_token=?,operation_since=CURRENT_TIMESTAMP "+
      "WHERE id=? AND (operation_token IS NULL OR operation_since < datetime('now','-5 minutes')) AND ("+
      "(upload_state='uploading' AND created_at < datetime('now','-24 hours') AND NOT EXISTS("+
      "SELECT 1 FROM social_upload_part_claims c WHERE c.session_id=social_upload_sessions.id AND c.active_token IS NOT NULL AND c.active_since >= datetime('now','-24 hours'))) "+
      "OR (upload_state='aborting' AND updated_at < datetime('now','-5 minutes')) "+
      "OR (upload_state='recovery_required' AND recovery_action IN ('abort','part') AND updated_at < datetime('now','-24 hours')))"
    ).bind(operationToken,session.id).run();
    if(Number(claim?.meta?.changes||0)!==1)continue;
    await env.DB.prepare(
      "UPDATE social_upload_part_claims SET active_token=NULL,active_since=NULL WHERE session_id=? AND active_token IS NOT NULL AND active_since < datetime('now','-24 hours')"
    ).bind(session.id).run();
    try{await env.MEDIA.resumeMultipartUpload(session.r2_key,session.upload_id).abort()}
    catch(error){
      if(!isMissingMultipartUploadError(error)){
        await env.DB.prepare("UPDATE social_upload_sessions SET upload_state='recovery_required',recovery_action='abort',updated_at=CURRENT_TIMESTAMP,last_error=?,operation_token=NULL,operation_since=NULL WHERE id=? AND upload_state='aborting' AND operation_token=?").bind(String(error?.message||error||"stale_upload_abort_unknown").slice(0,500),session.id,operationToken).run();
        continue;
      }
    }
    await env.DB.prepare("UPDATE social_upload_sessions SET upload_state='aborted',recovery_action=NULL,updated_at=CURRENT_TIMESTAMP,last_error=NULL,operation_token=NULL,operation_since=NULL WHERE id=? AND upload_state='aborting' AND operation_token=?").bind(session.id,operationToken).run();
  }
  await env.DB.prepare("DELETE FROM social_upload_sessions WHERE upload_state IN ('completed','aborted') AND updated_at < datetime('now','-14 days')").run();
}

async function runScheduled(env) {
  if (!env.DB) return;
  await cleanupStaleUploads(env);
  if (!env.META_SYSTEM_USER_ACCESS_TOKEN) return;
  const accountId=resolveInstagramAccountId(env);
  if(!accountId)return;
  const due = await env.DB.prepare(
    "SELECT p.id FROM social_posts p WHERE p.status IN ('scheduled','publishing') AND p.scheduled_at IS NOT NULL AND datetime(p.scheduled_at) <= datetime('now') AND COALESCE(p.approval_status,'approved')='approved' AND EXISTS (SELECT 1 FROM social_post_targets t JOIN social_channels c ON c.id=t.channel_id WHERE t.post_id=p.id AND t.external_post_id IS NULL AND t.status IN ('pending','failed','publishing') AND (t.publish_lock_expires_at IS NULL OR datetime(t.publish_lock_expires_at) <= datetime('now')) AND c.platform='instagram' AND c.status='connected' AND c.external_account_id=?) ORDER BY p.scheduled_at ASC LIMIT 1"
  ).bind(accountId).all();
  for (const row of (due.results || [])) {
    const result = await publishDraft(row.id, env);
    // One post per Cron invocation keeps each run bounded and avoids concurrent publishing.
    return result;
  }
}

// Schedule non-critical telemetry after the response path. Cloudflare keeps waitUntil work alive.
function deferTelemetry(ctx, task){
  const work=Promise.resolve().then(task).catch(()=>{});
  // Analytics is strictly best-effort: a broken/missing execution context must not
  // turn a successful application operation into a failed HTTP response.
  try{
    if(typeof ctx?.waitUntil==="function") ctx.waitUntil(work);
  }catch{}
}

// Captures events derived from a handler response without making the user wait for analytics.
async function captureOutcome(ctx,env,distinctId,handled,describe){
  const response=await handled;
  // Clone before returning the response: the caller may start consuming its body immediately.
  // A non-cloneable/consumed response must still be returned unchanged.
  let telemetryResponse;
  try{ telemetryResponse=response.clone(); }catch{return response;}
  deferTelemetry(ctx,async()=>{
    try{
      const data=await telemetryResponse.json();
      const events=describe(data,response);
      await Promise.all(events.flatMap(([event,properties])=>[
        captureEvent(env,distinctId,event,properties),
        logPublishOutcome(env,distinctId,event,properties)
      ]));
    }catch{}
  });
  return response;
}
function logPublishOutcome(env,distinctId,event,{post_id,trigger}){
  if(event!=="post_published"&&event!=="post_publish_failed")return;
  const failed=event==="post_publish_failed";
  return emitLog(env,failed?"warn":"info",failed?"Instagram publish failed":"Instagram publish succeeded",{post_id,trigger});
}
function publishEvents(data,response,trigger){
  if(data.published)return [["post_published",{post_id:data.postId,trigger}]];
  if(data.error==="instagram_publish_failed")return [["post_publish_failed",{post_id:data.postId,trigger}]];
  return [];
}

function safeInternalErrorResponse() {
  return json({
    ok: false,
    error: "internal_error",
    message: "Внутренняя ошибка сервера. Повторите попытку позже."
  }, 500);
}

export default {
  async scheduled(controller, env, ctx) {
    // A cron run has no user, so its publish events are personless.
    const run=runScheduled(env).then(result=>result&&captureOutcome(ctx,env,undefined,result,(data,response)=>publishEvents(data,response,"scheduled")));
    ctx.waitUntil(run.catch(async (error) => {
      await Promise.all([
        reportException(env, error),
        emitLog(env, "error", "Scheduled run failed", { error_type: error?.name })
      ]);
      throw error;
    }));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,HEAD,OPTIONS",
        "Access-Control-Allow-Headers": "Authorization,Content-Type,X-Filename,X-Alt-Text",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Max-Age": "86400"
      }});
    }

    try {
      if ((request.method === "GET" || request.method === "HEAD") && url.pathname.startsWith("/media/")) {
        const id = url.pathname.slice("/media/".length);
        if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, error: "invalid_media_id" }, 400);
        return await serveMedia(id, env, request.method, request);
      }

      if (request.method === "GET" && url.pathname === "/manifest.webmanifest") return new Response(PWA_MANIFEST, {headers:{"content-type":"application/manifest+json; charset=utf-8","cache-control":"public,max-age=3600"}});
      if (request.method === "GET" && url.pathname === "/sw.js") return new Response(PWA_SERVICE_WORKER, {headers:{"content-type":"application/javascript; charset=utf-8","cache-control":"no-cache","service-worker-allowed":"/"}});
      if (request.method === "GET" && url.pathname === "/icon.svg") return new Response(PWA_ICON, {headers:{"content-type":"image/svg+xml","cache-control":"public,max-age=86400"}});
      if (request.method === "GET" && url.pathname === "/") { const html = DASHBOARD_HTML.replace("</head>", '<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#d94387"><link rel="icon" href="/icon.svg" type="image/svg+xml"></head>').replace("</body>", '<script>(function(){if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js",{scope:"/"}).catch(function(){});}var promptEvent=null;var slot=document.querySelector(".install-slot");window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();promptEvent=e;if(!slot)return;var b=document.createElement("button");b.type="button";b.className="btn secondary";b.textContent="Установить";b.setAttribute("aria-label","Установить GlowRush Social");b.onclick=async function(){if(!promptEvent)return;var pending=promptEvent;promptEvent=null;try{await pending.prompt();await pending.userChoice;}catch(error){}finally{b.remove();}};slot.appendChild(b);});})();</script></body>'); return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}}); }

      if (request.method === "GET" && url.pathname === "/health") {
        return json({
          ok: true,
          service: "glowrush-social",
          stage: env.DEPLOYMENT_ENV || "production"
        });
      }

      if (url.pathname.startsWith("/admin/")) {
        const denied = await requireAdmin(request, env);
        if (denied) return denied;
        const permissionDenied=authorizeAdminRoute(request,url);
        if(permissionDenied)return permissionDenied;

        if(request.method==="GET"&&url.pathname==="/admin/health") {
          const accountId=resolveInstagramAccountId(env);
          const deleteToken=env.META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN||"";
          const base = {
            service:"glowrush-social",
            stage:env.DEPLOYMENT_ENV||"production",
            database:Boolean(env.DB),
            mediaStorage:Boolean(env.MEDIA),
            instagramAccountConfigured:Boolean(accountId),
            instagramAccountId:accountId||null,
            metaSystemUserTokenConfigured:Boolean(env.META_SYSTEM_USER_ACCESS_TOKEN),
            metaInstagramDeleteUserTokenConfigured:Boolean(deleteToken),
            metaApiVersion:META_API_VERSION
          };
          if(!accountId)return json({ok:false,...base,instagram:{verified:false,error:"staging_test_account_id_missing"}},503);
          if(!env.META_SYSTEM_USER_ACCESS_TOKEN)return json({ok:false,...base,instagram:{verified:false,error:"meta_token_missing"}},503);

          const token=env.META_SYSTEM_USER_ACCESS_TOKEN;
          const pageId=typeof env.META_FACEBOOK_PAGE_ID==="string"&&/^\d{5,30}$/.test(env.META_FACEBOOK_PAGE_ID.trim())
            ?env.META_FACEBOOK_PAGE_ID.trim()
            :VERIFIED_FACEBOOK_PAGE_ID;
          const [profileResult,limitResult,mediaResult,channelResult,systemUserResult,systemPermissionsResult,pageAssetResult]=await Promise.allSettled([
            graphGet("/"+accountId+"?fields=id,username",token),
            graphGet("/"+accountId+"/content_publishing_limit",token),
            fetchInstagramMediaFeed(accountId,token,1),
            env.DB
              ?env.DB.prepare("SELECT id,external_account_id,username FROM social_channels WHERE platform='instagram' AND status='connected' AND external_account_id=? LIMIT 1").bind(accountId).first()
              :Promise.reject(new Error("database_binding_missing")),
            graphGet("/me?fields=id,name",token),
            graphGet("/me/permissions",token),
            graphGet("/"+encodeURIComponent(pageId)+"?fields=id,name,instagram_business_account",token)
          ]);
          const profile=profileResult.status==="fulfilled"?(profileResult.value||{}):null;
          const identityVerified=Boolean(profile&&String(profile.id)===accountId);
          const identityError=identityVerified?null:
            profileResult.status==="rejected"
              ?(profileResult.reason instanceof Error?profileResult.reason.message:"Instagram identity verification failed")
              :"instagram_account_identity_mismatch";
          const mediaRead=mediaResult.status==="fulfilled"
            ?{
              verified:true,
              itemCount:Array.isArray(mediaResult.value?.response?.data)?mediaResult.value.response.data.length:0,
              requestMode:mediaResult.value?.mode||"unknown",
              partial:mediaResult.value?.mode==="fallback",
              nestedMediaError:mediaResult.value?.nestedMediaError||null
            }
            :{
              verified:false,
              itemCount:0,
              error:mediaResult.reason instanceof Error?mediaResult.reason.message:"Instagram media read failed",
              metaError:mediaResult.reason?.metaError||null,
              attempts:mediaResult.reason?.instagramMediaRead||null
            };
          const systemUserProfile=systemUserResult.status==="fulfilled"?(systemUserResult.value||{}):null;
          const systemUser={
            verified:Boolean(systemUserProfile?.id),
            id:systemUserProfile?.id?String(systemUserProfile.id):null,
            name:systemUserProfile?.name||null,
            error:systemUserResult.status==="rejected"
              ?(systemUserResult.reason instanceof Error?systemUserResult.reason.message:"System User token identity could not be read")
              :(!systemUserProfile?.id?"meta_system_user_identity_missing":null),
            metaError:systemUserResult.status==="rejected"?systemUserResult.reason?.metaError||null:null
          };
          const permissionRows=systemPermissionsResult.status==="fulfilled"&&Array.isArray(systemPermissionsResult.value?.data)
            ?systemPermissionsResult.value.data:[];
          const grantedScopes=[...new Set(permissionRows
            .filter(item=>item?.status==="granted"&&typeof item.permission==="string")
            .map(item=>item.permission))].sort();
          const scopeChecks=Object.fromEntries(Object.entries(META_SYSTEM_USER_REQUIRED_SCOPES).map(([capability,required])=>[
            capability,{
              required,
              granted:required.filter(scope=>grantedScopes.includes(scope)),
              missing:required.filter(scope=>!grantedScopes.includes(scope)),
              ready:required.every(scope=>grantedScopes.includes(scope))
            }
          ]));
          const tokenPermissions={
            verified:systemPermissionsResult.status==="fulfilled"&&Array.isArray(systemPermissionsResult.value?.data),
            granted:grantedScopes,
            capabilities:scopeChecks,
            error:systemPermissionsResult.status==="rejected"
              ?(systemPermissionsResult.reason instanceof Error?systemPermissionsResult.reason.message:"System User token permissions could not be read")
              :(!Array.isArray(systemPermissionsResult.value?.data)?"meta_permissions_response_invalid":null),
            metaError:systemPermissionsResult.status==="rejected"?systemPermissionsResult.reason?.metaError||null:null
          };
          const pageObject=pageAssetResult.status==="fulfilled"?(pageAssetResult.value||{}):null;
          const linkedInstagramId=pageObject?.instagram_business_account?.id
            ?String(pageObject.instagram_business_account.id):null;
          const facebookPage={
            accessible:Boolean(pageObject?.id&&String(pageObject.id)===pageId),
            verified:Boolean(pageObject?.id&&String(pageObject.id)===pageId&&linkedInstagramId===accountId),
            id:pageObject?.id?String(pageObject.id):null,
            name:pageObject?.name||null,
            linkedInstagramAccountId:linkedInstagramId,
            instagramLinkMatches:linkedInstagramId===accountId,
            error:pageAssetResult.status==="rejected"
              ?(pageAssetResult.reason instanceof Error?pageAssetResult.reason.message:"Facebook Page access could not be checked")
              :(!pageObject?.id?"facebook_page_not_accessible":
                (!linkedInstagramId?"facebook_page_has_no_linked_instagram":
                  (linkedInstagramId!==accountId?"facebook_page_linked_instagram_mismatch":null))),
            metaError:pageAssetResult.status==="rejected"?pageAssetResult.reason?.metaError||null:null
          };
          const diagnosticMetaErrors=[
            mediaRead.metaError,
            profileResult.status==="rejected"?profileResult.reason?.metaError||null:null,
            systemUser.metaError,
            tokenPermissions.metaError,
            facebookPage.metaError
          ].filter(Boolean);
          const accessBlockError=diagnosticMetaErrors.find(error=>Number(error.code)===200&&(
            Number(error.subcode)===5258005||
            /api access blocked/i.test(String(error.message||""))
          ))||null;
          const metaAccessGuidance=accessBlockError
            ?"Meta блокирует API-доступ на уровне приложения, разработчика или бизнес-безопасности. Проверьте Meta for Developers → Требуются действия, подтверждение аккаунта разработчика и ограничения Business Portfolio. Не перевыпускайте токены до снятия ограничения."
            :(!tokenPermissions.capabilities.grid.ready
              ?"В System User Token отсутствуют или не подтверждены права для чтения Instagram/Page. Для Grid нужны: "+META_SYSTEM_USER_REQUIRED_SCOPES.grid.join(", ")+"."
              :(!tokenPermissions.capabilities.comments.ready
                ?"Для ответов и модерации комментариев не хватает разрешений: "+META_SYSTEM_USER_REQUIRED_SCOPES.comments.filter(scope=>!grantedScopes.includes(scope)).join(", ")+"."
                :(!facebookPage.verified
                  ?"System User Token не подтвердил доступ к Facebook Page и её связь с ожидаемым Instagram Business Account. Проверьте назначение Page и Instagram как активов этому System User."
                  :null)));
          const connectedChannel=channelResult.status==="fulfilled"?channelResult.value:null;
          const channelRead=connectedChannel?.id&&String(connectedChannel.external_account_id)===accountId
            ?{verified:true,username:connectedChannel.username||null,error:null}
            :{
              verified:false,
              username:null,
              error:channelResult.status==="rejected"
                ?(channelResult.reason instanceof Error?channelResult.reason.message:"Instagram channel lookup failed")
                :"instagram_channel_not_connected"
            };
          const publishing=limitResult.status==="fulfilled"
            ?{endpointAccessible:true,data:Array.isArray(limitResult.value?.data)?limitResult.value.data:[],error:null}
            :{
              endpointAccessible:false,
              data:[],
              error:limitResult.reason instanceof Error?limitResult.reason.message:"Instagram publishing-limit check failed",
              metaError:limitResult.reason?.metaError||null
            };

          let deletion={
            tokenConfigured:Boolean(deleteToken),
            verified:false,
            apiSupported:false,
            verificationMethod:"user_identity_and_permissions_edge",
            error:deleteToken?null:"instagram_delete_user_token_missing",
            permissions:{instagram_basic:null,instagram_manage_contents:null},
            linkedFacebookPage:null,
            note:"The Instagram DELETE /{ig-media-id} endpoint is supported with Facebook Login and instagram_manage_contents. Ads and individual carousel children cannot be deleted."
          };
          if(deleteToken){
            try{
              const tokenIdentity=await graphGet("/me?fields=id,name",deleteToken);
              const userId=typeof tokenIdentity?.id==="string"?tokenIdentity.id:null;
              if(!userId)throw new Error("instagram_token_identity_unavailable");
              const permissionResult=await graphGet("/"+encodeURIComponent(userId)+"/permissions",deleteToken);
              const granted=new Set((Array.isArray(permissionResult?.data)?permissionResult.data:[])
                .filter(item=>item?.status==="granted")
                .map(item=>String(item.permission||"")));
              const instagramBasic=granted.has("instagram_basic");
              const instagramManageContents=granted.has("instagram_manage_contents");
              const verified=instagramBasic&&instagramManageContents;
              deletion={
                tokenConfigured:true,
                verified,
                apiSupported:verified,
                loginMethod:"facebook_login_user_token",
                verificationMethod:"user_identity_and_permissions_edge",
                permissions:{instagram_basic:instagramBasic,instagram_manage_contents:instagramManageContents},
                tokenIdentity:{id:userId,name:tokenIdentity.name||null},
                grantedPermissions:[...granted].filter(scope=>scope==="instagram_basic"||scope==="instagram_manage_contents"),
                linkedFacebookPage:null,
                error:!instagramBasic?"instagram_basic_not_granted":
                  !instagramManageContents?"instagram_manage_contents_not_granted":null,
                note:"Meta confirmed the granted scopes. Media deletion is supported through Facebook Login; ads and individual carousel children are excluded."
              };
            }catch(deleteError){
              deletion={
                tokenConfigured:true,
                verified:false,
                apiSupported:false,
                verificationMethod:"user_identity_and_permissions_edge",
                permissions:{instagram_basic:false,instagram_manage_contents:false},
                linkedFacebookPage:null,
                error:deleteError instanceof Error?deleteError.message:"Instagram token permission verification failed",
                ...(deleteError&&typeof deleteError==="object"&&deleteError.metaError?{metaError:deleteError.metaError}:{})
              };
            }
          }
          return json({
            ok:true,
            ...base,
            instagram:{
              verified:identityVerified,
              identity:{
                verified:identityVerified,
                account:profile?{id:String(profile.id||""),username:profile.username||null}:null,
                error:identityError,
                metaError:profileResult.status==="rejected"?profileResult.reason?.metaError||null:null
              },
              gridReady:identityVerified&&mediaRead.verified&&channelRead.verified,
              gridRead:mediaRead,
              channel:channelRead,
              publishing,
              deletion,
              tokenDiagnostics:{
                systemUser,
                permissions:tokenPermissions,
                facebookPage,
                expectedPageId:pageId,
                metaAccessGuidance
              }
            }
          });
        }
        if(request.method==="GET"&&url.pathname==="/admin/brand-intelligence")return await getBrandIntelligence(env);
        if(request.method==="PUT"&&url.pathname==="/admin/brand-intelligence/profile")return await saveBrandProfileDraft(request,env);
        if(request.method==="POST"&&url.pathname==="/admin/brand-intelligence/profile/publish")return await publishBrandProfile(request,env);
        if(request.method==="POST"&&url.pathname==="/admin/brand-intelligence/facts")return await createBrandFact(request,env);
        const brandFactMatch=url.pathname.match(/^\/admin\/brand-intelligence\/facts\/([0-9a-f-]{36})$/i);
        if(brandFactMatch&&request.method==="PUT")return await updateBrandFact(request,brandFactMatch[1],env);
        if(brandFactMatch&&request.method==="DELETE")return await archiveBrandFact(brandFactMatch[1],request,env);
        if(request.method==="GET"&&url.pathname==="/admin/session"){
          // The dashboard calls this on sign-in, so the person profile is set here.
          const user=adminContext(request);
          deferTelemetry(ctx,()=>Promise.all([
            identifyUser(env,user.id,{role:user.role}),
            emitLog(env,"info","Admin session started",{role:user.role})
          ]));
          return json({ok:true,user});
        }
        if(request.method==="GET"&&url.pathname==="/admin/team")return await listTeamMembers(env);
        if(request.method==="POST"&&url.pathname==="/admin/team")return await captureOutcome(ctx,env,adminContext(request).id,createTeamMember(request,env),(data,response)=>
          response.ok?[["team_member_invited",{member_id:data.member.id,role:data.member.role}]]:[]);
        const teamMatch=url.pathname.match(/^\/admin\/team\/([0-9a-f-]{36})$/i);
        if(teamMatch&&request.method==="PUT")return await updateTeamMember(request,teamMatch[1],env);
        if(teamMatch&&request.method==="DELETE")return await captureOutcome(ctx,env,adminContext(request).id,revokeTeamMember(teamMatch[1],request,env),(data,response)=>
          response.ok?[["team_member_revoked",{member_id:teamMatch[1]}]]:[]);

        if(request.method==="GET"&&url.pathname==="/admin/approvals")return await listApprovals(env);
        const approvalMatch=url.pathname.match(/^\/admin\/approvals\/([0-9a-f-]{36})$/i);
        if(approvalMatch&&request.method==="POST")return await captureOutcome(ctx,env,adminContext(request).id,reviewApproval(request,approvalMatch[1],env),(data,response)=>
          response.ok?[["post_approval_reviewed",{post_id:data.postId,decision:data.decision}]]:[]);

        if(request.method==="GET"&&url.pathname==="/admin/campaigns/performance")return await getCampaignPerformance(env);
        if(request.method==="GET"&&url.pathname==="/admin/campaigns")return await listCampaigns(env);
        if(request.method==="POST"&&url.pathname==="/admin/campaigns")return await captureOutcome(ctx,env,adminContext(request).id,createCampaign(request,env),(data,response)=>
          response.ok?[["campaign_created",{campaign_id:data.campaign.id,status:data.campaign.status}]]:[]);
        const campaignMatch=url.pathname.match(/^\/admin\/campaigns\/([0-9a-f-]{36})$/i);
        if(campaignMatch&&request.method==="PUT")return await updateCampaign(request,campaignMatch[1],env);
        if(campaignMatch&&request.method==="DELETE")return await archiveCampaign(campaignMatch[1],request,env);
        const campaignPostsMatch=url.pathname.match(/^\/admin\/campaigns\/([0-9a-f-]{36})\/posts$/i);
        if(campaignPostsMatch&&request.method==="POST")return await linkCampaignPost(request,campaignPostsMatch[1],env);
        const campaignPostMatch=url.pathname.match(/^\/admin\/campaigns\/([0-9a-f-]{36})\/posts\/([0-9a-f-]{36})$/i);
        if(campaignPostMatch&&request.method==="DELETE")return await unlinkCampaignPost(campaignPostMatch[1],campaignPostMatch[2],env);

        if(request.method==="GET"&&url.pathname==="/admin/competitors")return await listCompetitors(env);
        if(request.method==="POST"&&url.pathname==="/admin/competitors")return await createCompetitor(request,env);
        const competitorObservationMatch=url.pathname.match(/^\/admin\/competitors\/([0-9a-f-]{36})\/observations$/i);
        if(competitorObservationMatch&&request.method==="POST")return await addCompetitorObservation(request,competitorObservationMatch[1],env);
        const competitorMatch=url.pathname.match(/^\/admin\/competitors\/([0-9a-f-]{36})$/i);
        if(competitorMatch&&request.method==="PUT")return await updateCompetitor(request,competitorMatch[1],env);
        if(competitorMatch&&request.method==="DELETE")return await deleteCompetitor(competitorMatch[1],env);

        if(request.method==="GET"&&url.pathname==="/admin/hashtags")return await listHashtagSets(env);
        if(request.method==="POST"&&url.pathname==="/admin/hashtags")return await createHashtagSet(request,env);
        const hashtagUseMatch=url.pathname.match(/^\/admin\/hashtags\/([0-9a-f-]{36})\/use$/i);
        if(hashtagUseMatch&&request.method==="POST")return await useHashtagSet(hashtagUseMatch[1],env);
        const hashtagMatch=url.pathname.match(/^\/admin\/hashtags\/([0-9a-f-]{36})$/i);
        if(hashtagMatch&&request.method==="PUT")return await updateHashtagSet(request,hashtagMatch[1],env);
        if(hashtagMatch&&request.method==="DELETE")return await deleteHashtagSet(hashtagMatch[1],env);

        if(request.method==="GET"&&url.pathname==="/admin/schedule-insights")return await scheduleInsights(env);
        const recycleMatch=url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})\/recycle$/i);
        if(recycleMatch&&request.method==="POST")return await recyclePost(request,recycleMatch[1],env);
        if(request.method==="GET"&&url.pathname==="/admin/catalog/search")return await searchGlowRushCatalog(url,request.signal);
        if(request.method==="POST"&&url.pathname==="/admin/ai/ideas")return await captureOutcome(ctx,env,adminContext(request).id,generateContentIdeas(request,observeAI(env,adminContext(request).id,"content_ideas",ctx)),(data,response)=>
          response.ok?[["ai_content_ideas_generated",{idea_count:data.ideas.length,product_id:data.product?.id||null}]]:[]);
        if(request.method==="GET"&&url.pathname==="/admin/integrations")return await integrationStatus(env);
        if(request.method==="POST"&&url.pathname==="/admin/integrations/telegram/test")return await testTelegram(request,env);

        if (request.method === "POST" && url.pathname === "/admin/video/start") return await startVideoUpload(request, env);
        const vs = url.pathname.match(/^\/admin\/video\/([0-9a-f-]{36})\/status$/i);
        if (request.method === "GET" && vs) return await getVideoUploadStatus(env, vs[1]);
        const vp = url.pathname.match(/^\/admin\/video\/([0-9a-f-]{36})\/part\/(\d+)$/i);
        if (request.method === "PUT" && vp) return await uploadVideoPart(request, env, vp[1], Number(vp[2]));
        const vc = url.pathname.match(/^\/admin\/video\/([0-9a-f-]{36})\/complete$/i);
        // 201 only on the first completion; replays answer 200.
        if (request.method === "POST" && vc) return await captureOutcome(ctx,env,adminContext(request).id,completeVideoUpload(env, vc[1]),(data,response)=>
          response.status===201?[["media_uploaded",{media_id:data.media.id,mime_type:data.media.type,size_bytes:Number(data.media.sizeBytes)}]]:[]);
        const va = url.pathname.match(/^\/admin\/video\/([0-9a-f-]{36})\/abort$/i);
        if (request.method === "POST" && va) return await abortVideoUpload(env, va[1]);
        if (request.method === "POST" && url.pathname === "/admin/media") {
          return await captureOutcome(ctx,env,adminContext(request).id,uploadMedia(request, env),(data,response)=>
            response.ok?[["media_uploaded",{media_id:data.media.id,mime_type:data.media.type,size_bytes:data.media.sizeBytes}]]:[]);
        }
        if (request.method === "GET" && url.pathname === "/admin/media") return await listMediaLibrary(url,env);
        if (request.method === "POST" && url.pathname === "/admin/media/folders") return await createMediaFolder(request,env);
        const mediaFolderMatch=url.pathname.match(/^\/admin\/media\/folders\/([0-9a-f-]{36})$/i);
        if(mediaFolderMatch&&request.method==="PUT")return await updateMediaFolder(request,mediaFolderMatch[1],env);
        if(mediaFolderMatch&&request.method==="DELETE")return await deleteMediaFolder(mediaFolderMatch[1],env);
        const mediaTagsMatch=url.pathname.match(/^\/admin\/media\/([0-9a-f-]{36})\/tags$/i);
        if(mediaTagsMatch&&request.method==="POST")return await replaceMediaTags(request,mediaTagsMatch[1],env);
        const mediaItemMatch=url.pathname.match(/^\/admin\/media\/([0-9a-f-]{36})$/i);
        if(mediaItemMatch&&request.method==="PUT")return await updateMediaItem(request,mediaItemMatch[1],env);
        if(mediaItemMatch&&request.method==="DELETE")return await deleteMediaItem(mediaItemMatch[1],env);

        if (request.method === "POST" && url.pathname === "/admin/posts") {
          return await captureOutcome(ctx,env,adminContext(request).id,createDraft(request, env),(data,response)=>
            response.ok?[["post_created",{post_id:data.post.id,post_type:data.post.type,status:data.post.status,approval_status:data.post.approvalStatus}]]:[]);
        }

        const postMatch = url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})$/i);
        if (request.method === "PUT" && postMatch) return await updatePost(request, postMatch[1], env);
        if (request.method === "DELETE" && postMatch) return await deletePost(postMatch[1], env);

        const reconcileMatch = url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})\/reconcile$/i);
        if (reconcileMatch && request.method === "GET") {
          return await getReconcileCandidates(reconcileMatch[1], env);
        }
        if (reconcileMatch && request.method === "POST") {
          return await confirmReconcile(request, reconcileMatch[1], env);
        }

        const publishMatch = url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})\/publish$/i);
        if (request.method === "POST" && publishMatch) {
          return await captureOutcome(ctx,env,adminContext(request).id,publishDraft(publishMatch[1], env),(data,response)=>publishEvents(data,response,"manual"));
        }

        if (request.method === "POST" && url.pathname === "/admin/ai/caption") {
          return await captureOutcome(ctx,env,adminContext(request).id,generateCaption(request,observeAI(env,adminContext(request).id,"caption",ctx)),(data,response)=>
            response.ok?[["ai_caption_generated",{language:data.language,format:data.format,style:data.style,length:data.length,product_id:data.catalogProduct?.id||null}]]:[]);
        }
        if(request.method==="POST"&&url.pathname==="/admin/ai/translate")return await captureOutcome(ctx,env,adminContext(request).id,translateCaption(request,observeAI(env,adminContext(request).id,"caption_translation",ctx)),(data,response)=>
          response.ok?[["ai_caption_translated",{source_language:data.sourceLanguage,target_language:data.language}]]:[]);
        if(request.method==="GET"&&url.pathname==="/admin/ai/captions")return await listAiCaptionVariants(url,request,env);
        if(request.method==="POST"&&url.pathname==="/admin/ai/captions")return await captureOutcome(ctx,env,adminContext(request).id,saveAiCaptionVariant(request,env),(data,response)=>
          response.ok?[["ai_caption_saved",{variant_id:data.item.id,language:data.item.language,style:data.item.style,variant_type:data.item.variantType,is_favorite:data.item.isFavorite}]]:[]);
        const aiCaptionVariantMatch=url.pathname.match(/^\/admin\/ai\/captions\/([0-9a-f-]{36})$/i);
        if(aiCaptionVariantMatch&&request.method==="PUT")return await updateAiCaptionVariant(request,aiCaptionVariantMatch[1],env);
        if(aiCaptionVariantMatch&&request.method==="DELETE")return await deleteAiCaptionVariant(aiCaptionVariantMatch[1],request,env);
        if(request.method==="GET"&&url.pathname==="/admin/activity")return await listActivity(url,env);
        if(request.method==="GET"&&url.pathname==="/admin/notifications")return await listAdminNotifications(url,env);
        if(request.method==="POST"&&url.pathname==="/admin/notifications/read-all")return await markAllNotificationsRead(env);
        const notificationMatch=url.pathname.match(/^\/admin\/notifications\/([0-9a-f-]{36})\/read$/i);
        if(notificationMatch&&request.method==="PUT")return await markNotificationRead(notificationMatch[1],env);
        if (request.method === "GET" && url.pathname === "/admin/analytics") {
          return await getInstagramAnalytics(url, env);
        }
        if (request.method === "GET" && url.pathname === "/admin/grid/insights") {
          return await getInstagramGridInsights(url,env);
        }
        if(request.method==="GET"&&url.pathname==="/admin/grid/comments")return await getInstagramGridComments(request,url,env);
        if(request.method==="GET"&&url.pathname==="/admin/grid/comment-replies")return await getInstagramGridCommentReplies(request,url,env);
        if(request.method==="POST"&&url.pathname==="/admin/grid/comment-action")return await captureOutcome(ctx,env,adminContext(request).id,postInstagramGridCommentAction(request,env),(data,response)=>
          response.ok&&!data.unchanged?[["instagram_comment_moderated",{action:data.action}]]:[]);
        const instagramMediaPreviewMatch=url.pathname.match(/^\/admin\/instagram\/media\/(\d{5,30})\/preview$/);
        if(request.method==="GET"&&instagramMediaPreviewMatch)return await getInstagramGridMediaPreview(request,instagramMediaPreviewMatch[1],env);
        const instagramMediaDownloadMatch=url.pathname.match(/^\/admin\/instagram\/media\/(\d{5,30})\/download$/);
        if(request.method==="GET"&&instagramMediaDownloadMatch)return await downloadInstagramGridVideo(request,instagramMediaDownloadMatch[1],env);
        if(request.method==="POST"&&url.pathname==="/admin/grid/trial-reels/sync")return await syncInstagramTrialReels(request,env);
        if (request.method === "GET" && url.pathname === "/admin/grid") {
          return await getInstagramGrid(env);
        }
        if(request.method==="POST"&&url.pathname==="/admin/grid/trial-reels/import")return await importInstagramTrialReels(request,env);
        const importedTrialReelMatch=url.pathname.match(/^\/admin\/grid\/trial-reels\/([0-9a-f-]{36})$/i);
        if(importedTrialReelMatch&&request.method==="DELETE")return await removeImportedInstagramTrialReel(request,importedTrialReelMatch[1],env);
        const instagramMediaDeleteMatch=url.pathname.match(/^\/admin\/instagram\/media\/(\d{5,30})$/);
        if(request.method==="DELETE"&&instagramMediaDeleteMatch)return await deleteInstagramMedia(request,instagramMediaDeleteMatch[1],env);
        if (request.method === "POST" && url.pathname === "/admin/grid/reorder") {
          return await reorderInstagramGrid(request,env);
        }
        if (request.method === "GET" && url.pathname === "/admin/planner") return await listPlannerItems(env);
        if (request.method === "POST" && url.pathname === "/admin/planner") return await createPlannerItem(request,env);
        const plannerItemMatch=url.pathname.match(/^\/admin\/planner\/([0-9a-f-]{36})$/i);
        const plannerConvertMatch=url.pathname.startsWith("/admin/planner/")&&url.pathname.endsWith("/convert")?url.pathname.split("/")[3]:null;
        if(plannerConvertMatch&&/^[0-9a-f-]{36}$/i.test(plannerConvertMatch)&&request.method==="POST")return await captureOutcome(ctx,env,adminContext(request).id,convertPlannerItem(request,plannerConvertMatch,env),(data,response)=>[
          // A "publish now" conversion answers with the publish result instead of the converted post.
          ...(data.converted||data.published||data.processing?[["planner_item_converted",{planner_item_id:plannerConvertMatch,post_id:data.post?.id||data.postId}]]:[]),
          ...publishEvents(data,response,"manual")
        ]);
        if(plannerItemMatch&&request.method==="PUT")return await updatePlannerItem(request,plannerItemMatch[1],env);
        if(plannerItemMatch&&request.method==="DELETE")return await deletePlannerItem(plannerItemMatch[1],env);

        if (request.method === "GET" && url.pathname === "/admin/posts") {
          const result = await env.DB.prepare(
            "SELECT p.id, p.caption, p.post_type, p.status, p.approval_status, p.scheduled_at, p.published_at, p.created_at, p.trial_strategy, t.status AS target_status, t.external_post_id, t.error_message, t.publish_lock_expires_at, t.media_ids_json, json_extract(t.media_ids_json, '$[0]') AS media_id, m.mime_type, m.original_filename, c.username FROM social_posts p LEFT JOIN social_post_targets t ON t.post_id = p.id LEFT JOIN social_media m ON m.id = json_extract(t.media_ids_json, '$[0]') LEFT JOIN social_channels c ON c.id = t.channel_id ORDER BY p.created_at DESC LIMIT 50"
          ).all();
          return json({ ok: true, posts: (result.results || []).map(post=>({...post,error_message:visiblePostTargetError(post.error_message,adminContext(request).role),is_trial_reel:post.trial_strategy!=="none"?1:0,trial_graduation_strategy:post.trial_strategy==="SS_PERFORMANCE"?"SS_PERFORMANCE":"MANUAL"})) });
        }

        return json({ ok: false, error: "admin_route_not_found" }, 404);
      }

      return json({ ok: false, error: "not_found" }, 404);
    } catch (error) {
      const distinctId = ADMIN_CONTEXT.get(request)?.id;
      deferTelemetry(ctx,()=>Promise.all([
        reportException(env, error, distinctId),
        emitLog(env, "error", "Request failed with an unhandled error", { method: request.method, error_type: error?.name })
      ]));
      return safeInternalErrorResponse();
    }
  }
};
