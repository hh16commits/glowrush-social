-- Additive daily Instagram analytics history.
-- Per-day reach is unique within that day and must never be summed into a range total.
-- Apply only after reviewing the live D1 schema and backing up the target database.
CREATE TABLE social_analytics_daily_snapshots (
  instagram_user_id TEXT NOT NULL,
  snapshot_date TEXT NOT NULL,
  reach INTEGER,
  views INTEGER,
  accounts_engaged INTEGER,
  total_interactions INTEGER,
  sampled_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (instagram_user_id, snapshot_date)
);

CREATE INDEX idx_social_analytics_daily_date
  ON social_analytics_daily_snapshots(snapshot_date DESC);
