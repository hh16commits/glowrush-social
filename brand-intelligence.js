const PROFILE_TEXT_LIMITS = {
  brandName:80,
  positioning:700,
  brandPromise:500,
  language:500
};
const FACT_CATEGORIES = new Set(["brand","product","audience","messaging","claim","experiment"]);
const EVIDENCE_STATUSES = new Set(["confirmed","owner_provided","hypothesis","stale"]);
const SOURCE_TYPES = new Set(["owner_input","shop_catalog","official_source","internal_document","experiment"]);
const CLAIM_POLICIES = new Set(["approved","prohibited","pending_review"]);

function plainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function cleanText(value,maxLength,required=false) {
  const text=typeof value==="string"?value.trim():"";
  if(required&&!text)return null;
  if(text.length>maxLength)return null;
  return text;
}
function cleanList(value,maxItems,maxLength) {
  const raw=Array.isArray(value)?value:typeof value==="string"?value.split(/\r?\n/):[];
  const seen=new Set(),items=[];
  for(const entry of raw){
    if(typeof entry!=="string")continue;
    const item=entry.trim().replace(/\s+/g," ");
    const key=item.toLocaleLowerCase();
    if(!item||item.length>maxLength||seen.has(key))continue;
    seen.add(key);items.push(item);
    if(items.length>=maxItems)break;
  }
  return items;
}
function isoDate(value) {
  if(value===undefined||value===null||value==="")return null;
  if(typeof value!=="string"||value.length>40)return undefined;
  const time=Date.parse(value);
  return Number.isFinite(time)?new Date(time).toISOString():undefined;
}

export function emptyBrandProfile() {
  return {
    brandName:"GlowRush",
    positioning:"",
    brandPromise:"",
    values:[],
    toneOfVoice:[],
    visualGuidelines:[],
    languageGuidelines:{ru:"",uz:"",en:""}
  };
}

export function normalizeBrandProfile(input) {
  if(!plainObject(input))return {ok:false,error:"invalid_brand_profile"};
  const brandName=cleanText(input.brandName??"GlowRush",PROFILE_TEXT_LIMITS.brandName,true);
  const positioning=cleanText(input.positioning??"",PROFILE_TEXT_LIMITS.positioning);
  const brandPromise=cleanText(input.brandPromise??"",PROFILE_TEXT_LIMITS.brandPromise);
  if(!brandName)return {ok:false,error:"brand_name_invalid"};
  if(positioning===null||brandPromise===null)return {ok:false,error:"brand_profile_text_too_long"};
  const languageInput=plainObject(input.languageGuidelines)?input.languageGuidelines:{};
  const languageGuidelines={};
  for(const language of ["ru","uz","en"]){
    const value=cleanText(languageInput[language]??"",PROFILE_TEXT_LIMITS.language);
    if(value===null)return {ok:false,error:"brand_language_guideline_too_long"};
    languageGuidelines[language]=value;
  }
  const value={
    brandName,positioning,brandPromise,
    values:cleanList(input.values,10,140),
    toneOfVoice:cleanList(input.toneOfVoice,10,140),
    visualGuidelines:cleanList(input.visualGuidelines,10,180),
    languageGuidelines
  };
  if(JSON.stringify(value).length>12000)return {ok:false,error:"brand_profile_too_large"};
  return {ok:true,value};
}

export function normalizeBrandFact(input) {
  if(!plainObject(input))return {ok:false,error:"invalid_brand_fact"};
  const category=typeof input.category==="string"?input.category:"";
  const title=cleanText(input.title,120,true);
  const factValue=cleanText(input.factValue,2000,true);
  const evidenceStatus=typeof input.evidenceStatus==="string"?input.evidenceStatus:"owner_provided";
  const sourceType=typeof input.sourceType==="string"?input.sourceType:"owner_input";
  const sourceRef=cleanText(input.sourceRef??"",500);
  const verifiedAt=isoDate(input.verifiedAt);
  const expiresAt=isoDate(input.expiresAt);
  const claimPolicy=category==="claim"?(typeof input.claimPolicy==="string"?input.claimPolicy:"pending_review"):null;

  if(!FACT_CATEGORIES.has(category))return {ok:false,error:"brand_fact_category_invalid"};
  if(!title||title.length<2)return {ok:false,error:"brand_fact_title_invalid"};
  if(!factValue||factValue.length<2)return {ok:false,error:"brand_fact_value_invalid"};
  if(!EVIDENCE_STATUSES.has(evidenceStatus))return {ok:false,error:"brand_fact_evidence_status_invalid"};
  if(!SOURCE_TYPES.has(sourceType))return {ok:false,error:"brand_fact_source_type_invalid"};
  if(sourceRef===null)return {ok:false,error:"brand_fact_source_reference_too_long"};
  if(verifiedAt===undefined||expiresAt===undefined)return {ok:false,error:"brand_fact_date_invalid"};
  if(verifiedAt&&expiresAt&&Date.parse(expiresAt)<Date.parse(verifiedAt))return {ok:false,error:"brand_fact_expiry_before_verification"};
  if(evidenceStatus==="confirmed"&&!verifiedAt)return {ok:false,error:"brand_fact_verification_date_required"};
  if(evidenceStatus==="confirmed"&&sourceType!=="owner_input"&&!sourceRef)return {ok:false,error:"brand_fact_source_reference_required"};
  if(sourceType==="official_source"){
    if(!sourceRef)return {ok:false,error:"brand_fact_official_source_required"};
    try{const url=new URL(sourceRef);if(url.protocol!=="https:"||url.username||url.password)return {ok:false,error:"brand_fact_official_source_must_be_https"};}
    catch{return {ok:false,error:"brand_fact_official_source_must_be_https"};}
  }
  if(category==="claim"&&!CLAIM_POLICIES.has(claimPolicy))return {ok:false,error:"brand_fact_claim_policy_invalid"};
  if(category==="claim"&&claimPolicy==="approved"&&(evidenceStatus!=="confirmed"||!sourceRef))return {ok:false,error:"brand_claim_approval_requires_verified_source"};
  return {
    ok:true,
    value:{category,title,factValue,evidenceStatus,sourceType,sourceRef:sourceRef||null,verifiedAt,expiresAt,claimPolicy}
  };
}

function parseProfile(profileRow) {
  if(!profileRow)return null;
  if(plainObject(profileRow.profile))return profileRow.profile;
  if(typeof profileRow.profile_json==="string"){
    try{
      const parsed=JSON.parse(profileRow.profile_json);
      return plainObject(parsed)?parsed:null;
    }catch{return null;}
  }
  return null;
}
function factView(fact) {
  return {
    id:fact.id||null,
    factKey:fact.fact_key||null,
    version:Number(fact.version)||1,
    category:fact.category,
    title:String(fact.title||"").slice(0,120),
    factValue:String(fact.fact_value||"").slice(0,1200),
    evidenceStatus:fact.evidence_status||"owner_provided",
    claimPolicy:fact.claim_policy||null,
    sourceType:fact.source_type||"owner_input",
    sourceRef:fact.source_ref||null,
    verifiedAt:fact.verified_at||null,
    expiresAt:fact.expires_at||null
  };
}

export function buildBrandContext(profileRow,factRows=[],now=Date.now()) {
  const profile=parseProfile(profileRow);
  const current=Array.isArray(factRows)?factRows.filter(f=>f&&(!f.record_status||f.record_status==="active")):[];
  const nowMs=now instanceof Date?now.getTime():Number(now);
  const safeNow=Number.isFinite(nowMs)?nowMs:Date.now();
  const mapped=current.map(fact=>{
    const value=factView(fact);
    const expiry=value.expiresAt?Date.parse(value.expiresAt):NaN;
    return {...value,expired:Number.isFinite(expiry)&&expiry<safeNow};
  });
  const expired=mapped.filter(f=>f.expired||f.evidenceStatus==="stale");
  const live=mapped.filter(f=>!f.expired&&f.evidenceStatus!=="stale");
  const prohibitedClaims=mapped.filter(f=>f.category==="claim"&&f.claimPolicy==="prohibited");
  const approvedClaims=live.filter(f=>f.category==="claim"&&f.claimPolicy==="approved"&&f.evidenceStatus==="confirmed");
  const pendingClaims=live.filter(f=>f.category==="claim"&&f.claimPolicy==="pending_review");
  const hypotheses=live.filter(f=>f.evidenceStatus==="hypothesis");
  const usableFacts=live.filter(f=>f.category!=="claim"&&["confirmed","owner_provided"].includes(f.evidenceStatus));
  const orderedFacts=[...usableFacts].sort((a,b)=>a.category.localeCompare(b.category)||a.title.localeCompare(b.title)).slice(0,24);
  const limitedHypotheses=hypotheses.slice(0,8);
  const limitedApproved=approvedClaims.slice(0,12);
  const limitedProhibited=prohibitedClaims.slice(0,20);
  const limitedPending=pendingClaims.slice(0,8);
  const factsIncluded=[...orderedFacts,...limitedHypotheses,...limitedApproved,...limitedProhibited,...limitedPending];
  const sources=factsIncluded.filter(f=>f.sourceRef).map(f=>({
    factKey:f.factKey,sourceType:f.sourceType,sourceRef:f.sourceRef,verifiedAt:f.verifiedAt
  }));
  const warnings=[];
  if(!profile)warnings.push("brand_profile_not_published");
  if(expired.length)warnings.push("stale_brand_facts_excluded");
  if(mapped.length>factsIncluded.length)warnings.push("brand_fact_context_capped");
  return {
    available:Boolean(profile||factsIncluded.length),
    profileVersion:profileRow?Number(profileRow.version)||null:null,
    profile:profile?{
      brandName:String(profile.brandName||"GlowRush").slice(0,80),
      positioning:String(profile.positioning||"").slice(0,700),
      brandPromise:String(profile.brandPromise||"").slice(0,500),
      values:cleanList(profile.values,10,140),
      toneOfVoice:cleanList(profile.toneOfVoice,10,140),
      visualGuidelines:cleanList(profile.visualGuidelines,10,180),
      languageGuidelines:{
        ru:String(profile.languageGuidelines?.ru||"").slice(0,500),
        uz:String(profile.languageGuidelines?.uz||"").slice(0,500),
        en:String(profile.languageGuidelines?.en||"").slice(0,500)
      }
    }:null,
    facts:orderedFacts.map(({expired,...fact})=>fact),
    hypotheses:limitedHypotheses.map(({expired,...fact})=>fact),
    claims:{
      approved:limitedApproved.map(({expired,...fact})=>fact),
      prohibited:limitedProhibited.map(({expired,...fact})=>fact),
      pendingReview:limitedPending.map(({expired,...fact})=>fact)
    },
    sources,
    factCount:factsIncluded.length,
    warnings
  };
}
