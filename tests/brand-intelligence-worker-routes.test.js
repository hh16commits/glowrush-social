import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";
import { webcrypto } from "node:crypto";

if (!globalThis.crypto) globalThis.crypto = webcrypto;

async function sha256(value) {
  const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function createDatabase({ member = null } = {}) {
  const profile = {
    id: "profile-v1",
    profile_key: "glowrush",
    version: 1,
    revision: 1,
    record_status: "active",
    profile_json: JSON.stringify({
      brandName: "GlowRush",
      positioning: "Owner-confirmed brand positioning.",
      brandPromise: "",
      values: ["Trust"],
      toneOfVoice: ["Warm"],
      visualGuidelines: [],
      languageGuidelines: { ru: "", uz: "", en: "" }
    }),
    created_by: "owner",
    updated_by: "owner",
    published_by: "owner",
    published_at: "2026-12-12T00:00:00.000Z",
    created_at: "2026-12-12T00:00:00.000Z",
    updated_at: "2026-12-12T00:00:00.000Z"
  };
  const fact = {
    id: "fact-v1",
    fact_key: "glowrush-fact",
    version: 1,
    category: "brand",
    title: "Brand value",
    fact_value: "Trust and transparent product information.",
    evidence_status: "owner_provided",
    claim_policy: null,
    source_type: "owner_input",
    source_ref: null,
    verified_at: null,
    expires_at: null,
    record_status: "active",
    created_by: "owner",
    updated_by: "owner",
    created_at: "2026-12-12T00:00:00.000Z",
    updated_at: "2026-12-12T00:00:00.000Z"
  };

  return {
    prepare(sql) {
      let values = [];
      return {
        bind(...args) {
          values = args;
          return this;
        },
        async first() {
          if (sql.includes("FROM social_admin_users")) {
            return member && member.key_hash === values[0] ? member : null;
          }
          if (sql.includes("FROM social_ai_brand_profiles") && sql.includes("record_status='active'")) return profile;
          if (sql.includes("FROM social_ai_brand_profiles") && sql.includes("record_status='draft'")) return null;
          if (sql.includes("COALESCE(MAX(version)")) return { next_version: 2 };
          return null;
        },
        async all() {
          if (sql.includes("FROM social_ai_brand_profiles") && sql.includes("ORDER BY version DESC")) {
            return { results: [{
              id: profile.id, version: profile.version, revision: profile.revision,
              record_status: profile.record_status, created_by: profile.created_by,
              updated_by: profile.updated_by, published_by: profile.published_by,
              published_at: profile.published_at, created_at: profile.created_at,
              updated_at: profile.updated_at
            }] };
          }
          if (sql.includes("FROM social_ai_brand_facts") && sql.includes("ORDER BY updated_at DESC")) {
            return { results: [fact] };
          }
          if (sql.includes("FROM social_ai_brand_facts") && sql.includes("record_status='active'")) {
            return { results: [fact] };
          }
          return { results: [] };
        },
        async run() {
          return { meta: { changes: 1 } };
        }
      };
    }
  };
}

test("Brand Intelligence GET traverses Worker auth, RBAC and D1-backed read route", async () => {
  const response = await worker.fetch(
    new Request("https://staging.example/admin/brand-intelligence", {
      headers: { Authorization: "Bearer owner-test-key" }
    }),
    {
      DEPLOYMENT_ENV: "staging",
      SOCIAL_ADMIN_API_KEY: "owner-test-key",
      DB: createDatabase()
    }
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.active.version, 1);
  assert.equal(body.active.profile.brandName, "GlowRush");
  assert.equal(body.facts.length, 1);
  assert.equal(body.facts[0].title, "Brand value");
  assert.equal(body.factHistory.length, 1);
});

test("Brand Intelligence fails closed when the Staging admin secret is absent", async () => {
  const response = await worker.fetch(
    new Request("https://staging.example/admin/brand-intelligence"),
    { DEPLOYMENT_ENV: "staging", DB: createDatabase() }
  );
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.error, "admin_secret_missing");
});

test("A team editor can read Brand Intelligence but cannot save a Brand Profile", async () => {
  const editorKey = "editor-test-key";
  const member = {
    id: "editor-1",
    name: "Content Editor",
    email: "editor@example.invalid",
    role: "editor",
    key_hash: await sha256(editorKey)
  };
  const env = {
    DEPLOYMENT_ENV: "staging",
    SOCIAL_ADMIN_API_KEY: "owner-master-test-key",
    DB: createDatabase({ member })
  };

  const read = await worker.fetch(
    new Request("https://staging.example/admin/brand-intelligence", {
      headers: { Authorization: "Bearer " + editorKey }
    }),
    env
  );
  const readBody = await read.json();
  assert.equal(read.status, 200);
  assert.equal(readBody.ok, true);

  const write = await worker.fetch(
    new Request("https://staging.example/admin/brand-intelligence/profile", {
      method: "PUT",
      headers: {
        Authorization: "Bearer " + editorKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        brandName: "GlowRush",
        positioning: "Attempted editor write"
      })
    }),
    env
  );
  const writeBody = await write.json();
  assert.equal(write.status, 403);
  assert.equal(writeBody.error, "forbidden");
});
