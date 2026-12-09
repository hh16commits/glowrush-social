-- Additive admin activity log and notification inbox.
-- Apply only after reviewing the live D1 schema and backing up the target database.
CREATE TABLE social_activity_log (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL DEFAULT 'admin_api',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL DEFAULT '',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE social_notifications (
  id TEXT PRIMARY KEY,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  entity_type TEXT,
  entity_id TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_social_activity_log_created
  ON social_activity_log(created_at DESC);
CREATE INDEX idx_social_activity_log_entity
  ON social_activity_log(entity_type, entity_id, created_at DESC);
CREATE INDEX idx_social_notifications_unread
  ON social_notifications(read_at, created_at DESC);
