-- STAGING ONLY. Never add this file to the production db/migrations directory.
-- This creates a disposable test schema matching the inspected Production structure.
-- It intentionally contains no Production data, credentials, channels or media.

CREATE TABLE oauth_states (
  state_hash TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL
);

CREATE TABLE social_channels (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL CHECK(platform IN ('instagram','facebook','threads')),
  external_account_id TEXT NOT NULL,
  username TEXT,
  page_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  scopes_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(platform, external_account_id)
);

CREATE TABLE social_credentials (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES social_channels(id) ON DELETE CASCADE,
  token_ciphertext TEXT NOT NULL,
  token_iv TEXT NOT NULL,
  token_expires_at TEXT,
  token_type TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE social_media (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  original_filename TEXT,
  alt_text TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE social_posts (
  id TEXT PRIMARY KEY,
  caption TEXT NOT NULL DEFAULT '',
  post_type TEXT NOT NULL CHECK(post_type IN ('image','carousel','reel','story','text')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','scheduled','publishing','published','failed','cancelled')),
  scheduled_at TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE social_post_targets (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
  channel_id TEXT NOT NULL REFERENCES social_channels(id) ON DELETE CASCADE,
  media_ids_json TEXT NOT NULL DEFAULT '[]',
  external_post_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  error_message TEXT,
  published_at TEXT,
  container_id TEXT,
  publish_lock_token TEXT,
  publish_lock_expires_at TEXT,
  publish_attempt_count INTEGER NOT NULL DEFAULT 0,
  publish_unknown_at TEXT,
  UNIQUE(post_id, channel_id)
);

CREATE TABLE social_publish_attempts (
  id TEXT PRIMARY KEY,
  target_id TEXT NOT NULL REFERENCES social_post_targets(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL,
  outcome TEXT NOT NULL,
  http_status INTEGER,
  response_summary TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE social_upload_sessions (
  id TEXT PRIMARY KEY,
  upload_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  expected_size INTEGER NOT NULL,
  original_filename TEXT NOT NULL,
  chunk_size INTEGER NOT NULL,
  expected_parts INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE social_upload_parts (
  session_id TEXT NOT NULL REFERENCES social_upload_sessions(id) ON DELETE CASCADE,
  part_number INTEGER NOT NULL,
  etag TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(session_id, part_number)
);

CREATE TABLE social_webhook_events (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  event_type TEXT,
  payload_json TEXT NOT NULL,
  processed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_social_post_targets_publish_lock
  ON social_post_targets(status, publish_lock_expires_at);
