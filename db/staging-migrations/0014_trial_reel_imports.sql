CREATE TABLE IF NOT EXISTS social_trial_reel_imports (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES social_channels(id) ON DELETE CASCADE,
  shortcode TEXT NOT NULL,
  permalink TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  imported_by TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(channel_id, shortcode)
);

CREATE INDEX IF NOT EXISTS idx_social_trial_reel_imports_channel_created
  ON social_trial_reel_imports(channel_id, created_at DESC);
