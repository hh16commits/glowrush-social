-- Staging-only AI caption translation and saved variants.
-- Apply to the test D1 database before exercising the AI history endpoints.
CREATE TABLE social_ai_caption_variants (
  id TEXT PRIMARY KEY,
  created_by TEXT NOT NULL,
  actor_name TEXT NOT NULL DEFAULT 'Administrator',
  product_name TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL CHECK(language IN ('uz','ru','en')),
  format TEXT NOT NULL DEFAULT 'feed' CHECK(format IN ('feed','reel','story')),
  style TEXT NOT NULL DEFAULT 'friendly' CHECK(style IN ('premium','minimal','friendly','promotional','professional','beauty_expert')),
  length TEXT NOT NULL DEFAULT 'short' CHECK(length IN ('short','long')),
  caption TEXT NOT NULL,
  cta TEXT NOT NULL DEFAULT '',
  hashtags_json TEXT NOT NULL DEFAULT '[]',
  story_overlay TEXT NOT NULL DEFAULT '',
  variant_type TEXT NOT NULL DEFAULT 'generated' CHECK(variant_type IN ('generated','translated')),
  source_language TEXT CHECK(source_language IS NULL OR source_language IN ('uz','ru','en')),
  is_favorite INTEGER NOT NULL DEFAULT 0 CHECK(is_favorite IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_social_ai_caption_variants_created
  ON social_ai_caption_variants(created_at DESC, id DESC);
CREATE INDEX idx_social_ai_caption_variants_favorite
  ON social_ai_caption_variants(is_favorite, created_at DESC);
CREATE INDEX idx_social_ai_caption_variants_actor
  ON social_ai_caption_variants(created_by, created_at DESC);
