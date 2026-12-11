-- Multipart upload session lifecycle and immutable part-payload claims.
-- Apply to Production and Staging only after reviewing the target D1 databases.
ALTER TABLE social_upload_sessions ADD COLUMN upload_state TEXT NOT NULL DEFAULT 'uploading';
-- SQLite/D1 ALTER TABLE cannot add a non-constant CURRENT_TIMESTAMP default.
-- Backfill existing sessions from their creation timestamp; new sessions set updated_at explicitly.
ALTER TABLE social_upload_sessions ADD COLUMN updated_at TEXT;
UPDATE social_upload_sessions SET updated_at = created_at WHERE updated_at IS NULL;
ALTER TABLE social_upload_sessions ADD COLUMN completed_at TEXT;
ALTER TABLE social_upload_sessions ADD COLUMN recovery_action TEXT;
ALTER TABLE social_upload_sessions ADD COLUMN result_etag TEXT;
ALTER TABLE social_upload_sessions ADD COLUMN last_error TEXT;
ALTER TABLE social_upload_sessions ADD COLUMN operation_token TEXT;
ALTER TABLE social_upload_sessions ADD COLUMN operation_since TEXT;

CREATE INDEX idx_social_upload_sessions_state_updated ON social_upload_sessions(upload_state, updated_at);

CREATE TABLE social_upload_part_claims (
  session_id TEXT NOT NULL REFERENCES social_upload_sessions(id) ON DELETE CASCADE,
  part_number INTEGER NOT NULL CHECK(part_number BETWEEN 1 AND 10000),
  content_sha256 TEXT NOT NULL,
  active_token TEXT,
  active_since TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(session_id, part_number)
);

CREATE INDEX idx_social_upload_part_claims_session ON social_upload_part_claims(session_id);
