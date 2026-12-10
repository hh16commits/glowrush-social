-- Per-admin Workers AI request budget windows.
-- Keeps request volume bounded independently of Cloudflare account-wide model limits.
CREATE TABLE social_ai_request_limits (
  actor_id TEXT NOT NULL,
  operation TEXT NOT NULL CHECK(operation IN ('caption','translation','ideas')),
  minute_bucket INTEGER NOT NULL,
  minute_count INTEGER NOT NULL DEFAULT 0 CHECK(minute_count >= 0),
  day_bucket TEXT NOT NULL,
  day_count INTEGER NOT NULL DEFAULT 0 CHECK(day_count >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(actor_id, operation)
);

CREATE INDEX idx_social_ai_request_limits_updated
  ON social_ai_request_limits(updated_at);
