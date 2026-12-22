const INSTAGRAM_USERNAME_RE=/^[a-z0-9._]{1,30}$/i;
const INSTAGRAM_MEDIA_ID_RE=/^\d{8,30}$/;
const SHORTCODE_RE=/^[A-Za-z0-9_-]{5,32}$/;

export function normalizeInstagramUsername(value){
  return String(value||"").trim().replace(/^@/,"").toLowerCase();
}

function canonicalTrialPermalink(shortcode){
  return "https://www.instagram.com/reel/"+shortcode+"/";
}

function normalizeCount(value){
  return Number.isSafeInteger(value)&&value>=0?value:null;
}

function normalizeDate(value){
  if(typeof value!=="string"||!Number.isFinite(Date.parse(value)))return null;
  return new Date(value).toISOString();
}

export function normalizeFetchLayerTrialReels(payload,expectedUsername,expectedUserId){
  if(!payload||typeof payload!=="object"||Array.isArray(payload))return {ok:false,error:"fetchlayer_invalid_response"};
  if(payload.transport!=="instagram")return {ok:false,error:"fetchlayer_transport_mismatch"};
  const expected=normalizeInstagramUsername(expectedUsername);
  const actual=normalizeInstagramUsername(payload.username);
  const expectedId=String(expectedUserId||"").trim();
  const actualId=typeof payload.userId==="string"?payload.userId.trim():"";
  if(!expected||!INSTAGRAM_USERNAME_RE.test(expected)||!actual||actual!==expected){
    return {ok:false,error:"fetchlayer_account_mismatch"};
  }
  if(expectedId&&/^\d+$/.test(expectedId)&&actualId&&actualId!==expectedId){
    return {ok:false,error:"fetchlayer_account_mismatch"};
  }
  const status=String(payload.status||"");
  if(status==="private")return {ok:false,error:"fetchlayer_account_private",status};
  if(status==="restricted"||payload.restricted===true)return {ok:false,error:"fetchlayer_account_restricted",status:"restricted"};
  if(!["ok","partial","empty"].includes(status))return {ok:false,error:"fetchlayer_scan_incomplete",status:status||"unknown"};
  if(!Array.isArray(payload.trialReels))return {ok:false,error:"fetchlayer_trial_reels_missing"};
  const items=[];
  const seen=new Set();
  for(const reel of payload.trialReels){
    if(!reel||typeof reel!=="object"||reel.trial!==true)continue;
    const id=typeof reel.id==="string"?reel.id:"";
    const shortcode=typeof reel.shortcode==="string"?reel.shortcode.trim():"";
    if(!INSTAGRAM_MEDIA_ID_RE.test(id)||!SHORTCODE_RE.test(shortcode)||seen.has(id))continue;
    if(reel.kind!=="video")continue;
    const authorName=normalizeInstagramUsername(reel.author?.username);
    if(authorName&&authorName!==expected)continue;
    const sourceUrl=typeof reel.url==="string"?reel.url:"";
    let sourceHostValid=false;
    try{
      const parsed=new URL(sourceUrl);
      sourceHostValid=parsed.protocol==="https:"&&["instagram.com","www.instagram.com"].includes(parsed.hostname.toLowerCase())&&
        /^\/reel\/[A-Za-z0-9_-]{5,32}\/?$/.test(parsed.pathname);
      if(sourceHostValid){
        const urlCode=parsed.pathname.split("/").filter(Boolean).at(-1);
        if(urlCode!==shortcode)sourceHostValid=false;
      }
    }catch{}
    if(!sourceHostValid)continue;
    seen.add(id);
    items.push({
      id,
      shortcode,
      permalink:canonicalTrialPermalink(shortcode),
      caption:typeof reel.caption==="string"?reel.caption.slice(0,2200):"",
      mediaType:"VIDEO",
      productType:"REELS",
      timestamp:normalizeDate(reel.createdAt),
      thumbnailUrl:typeof reel.thumbnailUrl==="string"&&reel.thumbnailUrl.startsWith("https://")?reel.thumbnailUrl:null,
      likeCount:normalizeCount(reel.likeCount),
      commentCount:normalizeCount(reel.commentCount),
      playCount:normalizeCount(reel.playCount),
      durationSeconds:Number.isFinite(reel.videoDuration)&&reel.videoDuration>=0?reel.videoDuration:null,
      isTrialReel:true,
      trial:true,
      authorUsername:expected,
      origin:"fetchlayer_trial_reels",
      deleteAllowed:true
    });
  }
  return {
    ok:true,
    username:actual,
    userId:/^\d+$/.test(actualId)?actualId:null,
    status,
    complete:payload.complete===true||status==="empty"||status==="ok",
    checkedThrough:normalizeDate(payload.checkedThrough),
    since:normalizeDate(payload.since),
    pagesFetched:normalizeCount(payload.pagesFetched)||0,
    notes:Array.isArray(payload.notes)?payload.notes.filter(value=>typeof value==="string").slice(0,20):[],
    items
  };
}
