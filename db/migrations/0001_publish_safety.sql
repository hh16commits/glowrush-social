-- Adds a lease and an explicit ambiguous-result state for Instagram publishing.
-- Apply only after reviewing the production D1 schema and backing it up.
ALTER TABLE social_post_targets ADD COLUMN publish_lock_token TEXT;
ALTER TABLE social_post_targets ADD COLUMN publish_lock_expires_at TEXT;
ALTER TABLE social_post_targets ADD COLUMN publish_attempt_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE social_post_targets ADD COLUMN publish_unknown_at TEXT;

CREATE INDEX IF NOT EXISTS idx_social_post_targets_publish_lock
  ON social_post_targets(status, publish_lock_expires_at);

-- The worker deliberately treats publish_unknown as a manual-reconciliation state.
-- It must never automatically call /media_publish again for such a target.
