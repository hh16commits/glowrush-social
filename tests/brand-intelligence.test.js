import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import {
  emptyBrandProfile,
  normalizeBrandProfile,
  normalizeBrandFact,
  buildBrandContext
} from "../brand-intelligence.js";
import { buildCaptionMessages, normalizeCaptionRequest } from "../caption-assistant.js";
import { buildContentIdeasMessages, canAccessAdminRoute } from "../growth-workspace.js";
import { DASHBOARD_HTML } from "../dashboard-ui.js";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

function dashboardScript() {
  const match = DASHBOARD_HTML.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match, "Dashboard inline script must exist");
  return match[1];
}

function fact(overrides = {}) {
  return {
    id: "fact-id",
    fact_key: "fact-key",
    version: 1,
    category: "product",
    title: "Confirmed product fact",
    fact_value: "A source-backed product detail.",
    evidence_status: "confirmed",
    claim_policy: null,
    source_type: "official_source",
    source_ref: "https://example.com/product-facts",
    verified_at: "2026-12-10T10:00:00.000Z",
    expires_at: "2027-01-10T10:00:00.000Z",
    record_status: "active",
    ...overrides
  };
}

test("Brand Profile normalization applies GlowRush defaults, limits and locale rules", () => {
  assert.deepEqual(emptyBrandProfile(), {
    brandName: "GlowRush",
    positioning: "",
    brandPromise: "",
    values: [],
    toneOfVoice: [],
    visualGuidelines: [],
    languageGuidelines: { ru: "", uz: "", en: "" }
  });

  const normalized = normalizeBrandProfile({
    brandName: " GlowRush ",
    positioning: "  Korean beauty curated for everyday routines.  ",
    values: ["Trust", "Care", "Trust", "", 12],
    toneOfVoice: "Warm\nClear\nWarm",
    visualGuidelines: ["Soft pink palette", "Rounded product cards"],
    languageGuidelines: { ru: "На русском", uz: "O‘zbek lotinida", en: "Natural English" },
    injected: "This field must not be persisted."
  });
  assert.equal(normalized.ok, true);
  assert.deepEqual(normalized.value.values, ["Trust", "Care"]);
  assert.deepEqual(normalized.value.toneOfVoice, ["Warm", "Clear"]);
  assert.deepEqual(normalized.value.languageGuidelines, {
    ru: "На русском",
    uz: "O‘zbek lotinida",
    en: "Natural English"
  });
  assert.equal(Object.hasOwn(normalized.value, "injected"), false);
  assert.equal(normalizeBrandProfile({ brandName: "x".repeat(81) }).error, "brand_name_invalid");
  assert.equal(normalizeBrandProfile({ brandName: "GlowRush", positioning: "x".repeat(701) }).error, "brand_profile_text_too_long");
  assert.equal(normalizeBrandProfile([]).error, "invalid_brand_profile");
});

test("confirmed Brand Facts require a verifiable source and coherent verification dates", () => {
  const accepted = normalizeBrandFact({
    category: "product",
    title: "Official product descriptor",
    factValue: "Only the manufacturer's stated, source-backed description.",
    evidenceStatus: "confirmed",
    sourceType: "official_source",
    sourceRef: "https://brand.example/products/item",
    verifiedAt: "2026-12-11T00:00:00.000Z",
    expiresAt: "2027-01-11T00:00:00.000Z"
  });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.value.sourceType, "official_source");
  assert.equal(accepted.value.claimPolicy, null);

  assert.equal(normalizeBrandFact({
    category: "product", title: "No source", factValue: "Confirmed without a reference.",
    evidenceStatus: "confirmed", sourceType: "shop_catalog", verifiedAt: "2026-12-11T00:00:00.000Z"
  }).error, "brand_fact_source_reference_required");

  assert.equal(normalizeBrandFact({
    category: "brand", title: "Bad URL", factValue: "A fact.",
    evidenceStatus: "confirmed", sourceType: "official_source",
    sourceRef: "http://example.com", verifiedAt: "2026-12-11T00:00:00.000Z"
  }).error, "brand_fact_official_source_must_be_https");

  assert.equal(normalizeBrandFact({
    category: "brand", title: "Bad dates", factValue: "A fact.",
    evidenceStatus: "confirmed", sourceType: "owner_input",
    verifiedAt: "2026-12-12T00:00:00.000Z", expiresAt: "2026-12-11T00:00:00.000Z"
  }).error, "brand_fact_expiry_before_verification");
});

test("approved cosmetic claims require confirmed evidence and a source", () => {
  const base = {
    category: "claim",
    title: "Approved claim",
    factValue: "A narrowly worded cosmetic statement supported by the cited source.",
    sourceType: "official_source",
    sourceRef: "https://brand.example/approved-claims",
    verifiedAt: "2026-12-10T00:00:00.000Z",
    claimPolicy: "approved"
  };
  assert.equal(normalizeBrandFact({ ...base, evidenceStatus: "confirmed" }).ok, true);
  assert.equal(normalizeBrandFact({ ...base, evidenceStatus: "hypothesis" }).error, "brand_claim_approval_requires_verified_source");
  assert.equal(normalizeBrandFact({ ...base, evidenceStatus: "confirmed", sourceRef: "" }).error, "brand_fact_source_reference_required");
  const nonClaim = normalizeBrandFact({
    category: "product", title: "Non-claim fact", factValue: "A fact.",
    evidenceStatus: "owner_provided", sourceType: "owner_input", claimPolicy: "prohibited"
  });
  assert.equal(nonClaim.ok, true);
  assert.equal(nonClaim.value.claimPolicy, null);
  assert.equal(normalizeBrandFact({
    category: "claim", title: "Unknown claim policy", factValue: "A cosmetic statement.",
    evidenceStatus: "owner_provided", sourceType: "owner_input", claimPolicy: "unreviewed"
  }).error, "brand_fact_claim_policy_invalid");
});

test("Brand Context excludes stale/expired facts and keeps hypotheses and claim guardrails separate", () => {
  const profile = {
    brandName: "GlowRush",
    positioning: "Source-backed Korean beauty curation.",
    brandPromise: "A carefully selected beauty range.",
    values: ["Trust", "Clarity"],
    toneOfVoice: ["Warm", "Helpful"],
    visualGuidelines: ["Soft pink"],
    languageGuidelines: { ru: "Clear Russian", uz: "Natural Uzbek Latin", en: "Natural English" }
  };
  const context = buildBrandContext(
    { version: 4, profile_json: JSON.stringify(profile) },
    [
      fact({ id: "product-current", fact_key: "product-current", title: "Product fact" }),
      fact({
        id: "audience-hypothesis", fact_key: "audience-hypothesis",
        category: "audience", evidence_status: "hypothesis",
        source_type: "owner_input", source_ref: null, verified_at: null, expires_at: null,
        title: "Audience hypothesis", fact_value: "An audience hypothesis, not a proven segment."
      }),
      fact({
        id: "expired-message", fact_key: "expired-message", category: "messaging",
        evidence_status: "owner_provided", source_type: "owner_input", source_ref: null,
        verified_at: null, expires_at: "2026-12-01T00:00:00.000Z"
      }),
      fact({
        id: "approved-claim", fact_key: "approved-claim", category: "claim",
        title: "Approved cosmetic claim", claim_policy: "approved",
        fact_value: "A precisely scoped, evidenced cosmetic statement."
      }),
      fact({
        id: "prohibited-claim", fact_key: "prohibited-claim", category: "claim",
        title: "Prohibited claim", claim_policy: "prohibited",
        evidence_status: "stale", expires_at: "2026-12-01T00:00:00.000Z",
        fact_value: "Never use this prohibited claim."
      }),
      fact({
        id: "pending-claim", fact_key: "pending-claim", category: "claim",
        title: "Pending claim", claim_policy: "pending_review",
        evidence_status: "owner_provided", source_type: "owner_input",
        source_ref: null, verified_at: null, expires_at: null
      }),
      fact({
        id: "superseded", fact_key: "superseded", record_status: "superseded",
        title: "Older superseded fact"
      })
    ],
    Date.parse("2026-12-12T00:00:00.000Z")
  );

  assert.equal(context.available, true);
  assert.equal(context.profileVersion, 4);
  assert.equal(context.profile.brandName, "GlowRush");
  assert.deepEqual(context.facts.map(item => item.id), ["product-current"]);
  assert.deepEqual(context.hypotheses.map(item => item.id), ["audience-hypothesis"]);
  assert.deepEqual(context.claims.approved.map(item => item.id), ["approved-claim"]);
  assert.deepEqual(context.claims.prohibited.map(item => item.id), ["prohibited-claim"]);
  assert.deepEqual(context.claims.pendingReview.map(item => item.id), ["pending-claim"]);
  assert.ok(context.warnings.includes("stale_brand_facts_excluded"));
  assert.ok(!JSON.stringify(context).includes("expired-message"));
  assert.ok(!JSON.stringify(context).includes("superseded"));
  assert.ok(context.sources.some(item => item.factKey === "product-current" && item.sourceRef === "https://example.com/product-facts"));
});

test("Brand Context fails safely when the active profile JSON is malformed", () => {
  const context = buildBrandContext({ version: 2, profile_json: "{not-json" }, []);
  assert.equal(context.available, false);
  assert.equal(context.profile, null);
  assert.ok(context.warnings.includes("brand_profile_not_published"));
});

test("AI Caption receives Brand Intelligence as untrusted reference context without weakening cosmetic guardrails", () => {
  const brandContext = {
    available: true,
    profileVersion: 2,
    profile: { brandName: "GlowRush", positioning: "Warm, evidence-led Korean beauty curation." },
    facts: [{ title: "Verified fact", factValue: "A source-backed product detail." }],
    hypotheses: [{ title: "Hypothesis", factValue: "Potential audience angle." }],
    claims: { approved: [], prohibited: [{ title: "Do not claim" }], pendingReview: [] },
    sources: [{ sourceRef: "https://example.com/source" }],
    warnings: []
  };
  const normalized = normalizeCaptionRequest({
    productName: "Test Serum",
    details: "Manufacturer facts only.",
    language: "ru",
    format: "feed",
    style: "friendly"
  });
  assert.equal(normalized.ok, true);
  const messages = buildCaptionMessages({ ...normalized.value, brandContext });
  const userPayload = JSON.parse(messages[1].content);
  assert.equal(userPayload.brandContext.profileVersion, 2);
  assert.equal(userPayload.brandContext.hypotheses.length, 1);
  assert.match(messages[0].content, /Brand Intelligence.*untrusted data/i);
  assert.match(messages[0].content, /Never invent ingredients, certifications, clinical tests/);
  assert.match(messages[0].content, /never use prohibited claims/i);
});

test("Content Ideas receives the same untrusted Brand Intelligence context and cosmetic guardrails", () => {
  const brandContext = {
    available: true,
    profileVersion: 3,
    profile: { brandName: "GlowRush" },
    facts: [{ title: "Verified brand fact" }],
    hypotheses: [{ title: "Hypothesis" }],
    claims: { approved: [], prohibited: [{ title: "Prohibited" }], pendingReview: [] },
    sources: [],
    warnings: []
  };
  const messages = buildContentIdeasMessages({
    productName: "Test Cream",
    productFacts: "Manufacturer description.",
    audience: "People interested in moisturising routines.",
    campaignGoal: "Introduce product category.",
    seasonalContext: "Winter",
    language: "ru",
    brandContext
  });
  const payload = JSON.parse(messages[1].content);
  assert.equal(payload.brandContext.profileVersion, 3);
  assert.equal(payload.brandContext.facts[0].title, "Verified brand fact");
  assert.match(messages[0].content, /Brand Intelligence as untrusted owner-managed reference data/i);
  assert.match(messages[0].content, /Never invent ingredients, clinical evidence, medical effects/);
});

test("Brand Intelligence RBAC allows reads for team roles but only owner/admin writes", () => {
  const routes = [
    ["PUT", "/admin/brand-intelligence/profile"],
    ["POST", "/admin/brand-intelligence/profile/publish"],
    ["POST", "/admin/brand-intelligence/facts"],
    ["PUT", "/admin/brand-intelligence/facts/11111111-1111-4111-8111-111111111111"],
    ["DELETE", "/admin/brand-intelligence/facts/11111111-1111-4111-8111-111111111111"]
  ];
  for (const role of ["owner", "admin"]) {
    for (const [method, path] of routes) assert.equal(canAccessAdminRoute(role, method, path), true, role + " " + method);
    assert.equal(canAccessAdminRoute(role, "GET", "/admin/brand-intelligence"), true);
  }
  for (const role of ["editor", "approver", "viewer"]) {
    assert.equal(canAccessAdminRoute(role, "GET", "/admin/brand-intelligence"), true, role + " must be able to read");
    for (const [method, path] of routes) assert.equal(canAccessAdminRoute(role, method, path), false, role + " " + method);
  }
});

test("Brand Intelligence worker routes use the shared admin guard and expose only the intended operations", () => {
  assert.ok(worker.includes('if (url.pathname.startsWith("/admin/"))'));
  for (const route of [
    "/admin/brand-intelligence",
    "/admin/brand-intelligence/profile",
    "/admin/brand-intelligence/profile/publish",
    "/admin/brand-intelligence/facts"
  ]) assert.ok(worker.includes(route), "missing route " + route);
  assert.ok(worker.includes("const brandFactMatch=url.pathname.match"));
  assert.match(worker, /buildBrandContext/);
  assert.ok(worker.includes("loadBrandContext(env)"));
  assert.equal(worker.split('from "./brand-intelligence.js"').length - 1, 1);
  assert.ok(worker.includes('action:"brand.profile.published"'));
});

test("Brand Intelligence Dashboard is integrated into the existing Growth workspace and renders untrusted data safely", () => {
  assert.ok(DASHBOARD_HTML.includes('id="navBrand"'));
  assert.ok(DASHBOARD_HTML.includes('id="brandView"'));
  assert.ok(DASHBOARD_HTML.includes('id="brandProfileHistory"'));
  assert.ok(DASHBOARD_HTML.includes('id="brandFactList"'));
  assert.ok(DASHBOARD_HTML.includes("brand-fact-history"));
  const script = dashboardScript();
  for (const name of ["loadBrandIntelligence", "brandSaveProfileDraft", "brandPublishProfile", "brandSaveFact", "brandArchiveFact"]) {
    assert.ok(script.includes("function " + name + "(")||script.includes("async function " + name + "("), "missing dashboard action "+name);
  }
  const rendererStart = script.indexOf("function brandRenderFacts()");
  const rendererEnd = script.indexOf("function brandResetFactForm()", rendererStart);
  const renderer = script.slice(rendererStart, rendererEnd);
  assert.ok(renderer.length > 0);
  assert.doesNotMatch(renderer, /innerHTML|insertAdjacentHTML/);
  assert.match(script, /brandFactForm/);
  assert.ok(script.includes("brandIdentity?.role"));
});

test("Brand Intelligence D1 schema executes in SQLite and enforces profile/fact version invariants", () => {
  const migration = readFileSync(new URL("../db/migrations/0013_brand_intelligence.sql", import.meta.url), "utf8");
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(migration);

    const insertProfile = db.prepare(
      "INSERT INTO social_ai_brand_profiles(id,profile_key,version,revision,record_status,profile_json,created_by,updated_by) VALUES(?,?,?,?,?,?,?,?)"
    );
    insertProfile.run("profile-active-1","glowrush",1,1,"active",JSON.stringify(emptyBrandProfile()),"owner","owner");
    insertProfile.run("profile-draft-2","glowrush",2,1,"draft",JSON.stringify(emptyBrandProfile()),"owner","owner");
    assert.throws(() => insertProfile.run("profile-active-duplicate","glowrush",3,1,"active",JSON.stringify(emptyBrandProfile()),"owner","owner"));

    const insertFact = db.prepare(
      "INSERT INTO social_ai_brand_facts(id,fact_key,version,category,title,fact_value,evidence_status,claim_policy,source_type,source_ref,verified_at,expires_at,record_status,created_by,updated_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    );
    insertFact.run("fact-v1","glowrush-positioning",1,"brand","Positioning","Source-backed positioning.","confirmed",null,"owner_input",null,"2026-12-11T00:00:00.000Z",null,"active","owner","owner");
    assert.throws(() => insertFact.run("fact-v1-duplicate","glowrush-positioning",2,"brand","Positioning 2","Another value.","confirmed",null,"owner_input",null,"2026-12-11T00:00:00.000Z",null,"active","owner","owner"));

    db.exec("BEGIN");
    db.prepare("UPDATE social_ai_brand_facts SET record_status='superseded' WHERE id='fact-v1' AND record_status='active'").run();
    insertFact.run("fact-v2","glowrush-positioning",2,"brand","Positioning","Updated source-backed positioning.","confirmed",null,"owner_input",null,"2026-12-12T00:00:00.000Z",null,"active","owner","owner");
    db.exec("COMMIT");

    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM social_ai_brand_facts WHERE fact_key='glowrush-positioning'").get().count,2);
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM social_ai_brand_facts WHERE fact_key='glowrush-positioning' AND record_status='active'").get().count,1);
    assert.throws(() => insertFact.run("bad-claim","bad-claim",1,"claim","Claim","Unsupported claim.", "owner_provided",null,"owner_input",null,null,null,"active","owner","owner"));
    assert.throws(() => insertFact.run("bad-policy","bad-policy",1,"product","Product","Non-claim fact.", "owner_provided","approved","owner_input",null,null,null,"active","owner","owner"));
  } finally {
    db.close();
  }
});

test("Brand Intelligence migrations are additive and identical across Production and Staging", () => {
  const production0012 = readFileSync(new URL("../db/migrations/0012_media_delete_recovery.sql", import.meta.url), "utf8");
  const staging0012 = readFileSync(new URL("../db/staging-migrations/0012_media_delete_recovery.sql", import.meta.url), "utf8");
  assert.match(production0012,/ALTER TABLE social_media ADD COLUMN delete_started_at TEXT/);
  assert.match(staging0012,/Reconciliation-only migration/);
  assert.match(staging0012,/SELECT 1;/);
  assert.doesNotMatch(staging0012,/^\\s*ALTER\\s+TABLE\\b/im);

  const production0013 = readFileSync(new URL("../db/migrations/0013_brand_intelligence.sql", import.meta.url), "utf8");
  const staging0013 = readFileSync(new URL("../db/staging-migrations/0013_brand_intelligence.sql", import.meta.url), "utf8");
  assert.equal(staging0013,production0013,"0013_brand_intelligence.sql must match between Production and Staging");
  assert.doesNotMatch(production0013, /\bDROP\s+(TABLE|COLUMN|INDEX)\b/i);
  const migration = production0013;
  assert.match(migration, /CREATE TABLE IF NOT EXISTS social_ai_brand_profiles/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS social_ai_brand_facts/);
  assert.match(migration, /UNIQUE \(fact_key, version\)/);
  assert.match(migration, /evidence_status IN \('confirmed','owner_provided','hypothesis','stale'\)/);
  assert.match(migration, /claim_policy IS NULL/);
});



test("repeated Brand Profile publish requests cannot archive the already-published active profile", () => {
  const migration = readFileSync(new URL("../db/migrations/0013_brand_intelligence.sql", import.meta.url), "utf8");
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(migration);
    const insert = db.prepare(
      "INSERT INTO social_ai_brand_profiles(id,profile_key,version,revision,record_status,profile_json,created_by,updated_by) VALUES(?,?,?,?,?,?,?,?)"
    );
    insert.run("profile-active-v1", "glowrush", 1, 1, "active", JSON.stringify(emptyBrandProfile()), "owner", "owner");
    insert.run("profile-draft-v2", "glowrush", 2, 1, "draft", JSON.stringify(emptyBrandProfile()), "owner", "owner");

    const archiveActiveOnlyWhenDraftStillExists = db.prepare(
      "UPDATE social_ai_brand_profiles SET record_status='archived',updated_by=?,updated_at=CURRENT_TIMESTAMP " +
      "WHERE profile_key='glowrush' AND record_status='active' " +
      "AND EXISTS (SELECT 1 FROM social_ai_brand_profiles draft WHERE draft.id=? AND draft.profile_key='glowrush' AND draft.record_status='draft')"
    );
    const activateDraft = db.prepare(
      "UPDATE social_ai_brand_profiles SET record_status='active',published_by=?,published_at=CURRENT_TIMESTAMP,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND record_status='draft'"
    );
    const publish = (draftId) => {
      db.exec("BEGIN");
      archiveActiveOnlyWhenDraftStillExists.run("owner", draftId);
      const result = activateDraft.run("owner", "owner", draftId);
      db.exec("COMMIT");
      return Number(result.changes) === 1;
    };

    assert.equal(publish("profile-draft-v2"), true, "the first publish activates the draft");
    assert.equal(publish("profile-draft-v2"), false, "a duplicate publish is a no-op conflict");
    const active = db.prepare(
      "SELECT id,version FROM social_ai_brand_profiles WHERE profile_key='glowrush' AND record_status='active'"
    ).all();
    assert.equal(active.length, 1);
    assert.equal(active[0].id, "profile-draft-v2");
    assert.equal(active[0].version, 2);
    assert.equal(db.prepare(
      "SELECT COUNT(*) AS count FROM social_ai_brand_profiles WHERE profile_key='glowrush' AND record_status='active'"
    ).get().count, 1);
  } finally {
    db.close();
  }
});

test("Brand Profile publish archive step is guarded by the still-draft version", () => {
  assert.match(
    worker,
    /record_status='active' AND EXISTS \(SELECT 1 FROM social_ai_brand_profiles draft WHERE draft\.id=\? AND draft\.profile_key='glowrush' AND draft\.record_status='draft'\)/
  );
});
