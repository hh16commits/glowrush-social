CREATE TABLE IF NOT EXISTS social_ai_brand_profiles (
  id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
  record_status TEXT NOT NULL CHECK (record_status IN ('draft','active','archived')),
  profile_json TEXT NOT NULL CHECK (json_valid(profile_json)),
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  published_by TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (profile_key, version)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_social_ai_brand_profiles_one_active
  ON social_ai_brand_profiles(profile_key) WHERE record_status = 'active';
CREATE UNIQUE INDEX IF NOT EXISTS idx_social_ai_brand_profiles_one_draft
  ON social_ai_brand_profiles(profile_key) WHERE record_status = 'draft';
CREATE INDEX IF NOT EXISTS idx_social_ai_brand_profiles_history
  ON social_ai_brand_profiles(profile_key, version DESC);

CREATE TABLE IF NOT EXISTS social_ai_brand_facts (
  id TEXT PRIMARY KEY,
  fact_key TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  category TEXT NOT NULL CHECK (category IN ('brand','product','audience','messaging','claim','experiment')),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
  fact_value TEXT NOT NULL CHECK (length(fact_value) BETWEEN 2 AND 2000),
  evidence_status TEXT NOT NULL CHECK (evidence_status IN ('confirmed','owner_provided','hypothesis','stale')),
  claim_policy TEXT CHECK (claim_policy IS NULL OR claim_policy IN ('approved','prohibited','pending_review')),
  source_type TEXT NOT NULL CHECK (source_type IN ('owner_input','shop_catalog','official_source','internal_document','experiment')),
  source_ref TEXT,
  verified_at TEXT,
  expires_at TEXT,
  record_status TEXT NOT NULL CHECK (record_status IN ('active','superseded','archived')),
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (fact_key, version),
  CHECK ((category = 'claim' AND claim_policy IS NOT NULL) OR (category != 'claim' AND claim_policy IS NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_social_ai_brand_facts_one_active
  ON social_ai_brand_facts(fact_key) WHERE record_status = 'active';
CREATE INDEX IF NOT EXISTS idx_social_ai_brand_facts_active_category
  ON social_ai_brand_facts(record_status, category, evidence_status);
CREATE INDEX IF NOT EXISTS idx_social_ai_brand_facts_history
  ON social_ai_brand_facts(fact_key, version DESC);
