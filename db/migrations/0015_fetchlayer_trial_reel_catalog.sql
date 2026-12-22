CREATE TABLE IF NOT EXISTS social_trial_reel_catalog (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES social_channels(id) ON DELETE CASCADE,
  instagram_account_id TEXT NOT NULL,
  media_id TEXT NOT NULL,
  shortcode TEXT NOT NULL,
  permalink TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  thumbnail_url TEXT,
  published_at TEXT,
  like_count INTEGER,
  comment_count INTEGER,
  play_count INTEGER,
  duration_seconds REAL,
  is_current_trial INTEGER NOT NULL DEFAULT 1 CHECK(is_current_trial IN (0,1)),
  checked_through TEXT,
  last_checked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  first_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TEXT,
  UNIQUE(channel_id, media_id)
);
CREATE INDEX IF NOT EXISTS idx_social_trial_reel_catalog_channel_date
  ON social_trial_reel_catalog(channel_id, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_trial_reel_catalog_account_media
  ON social_trial_reel_catalog(instagram_account_id, media_id);
