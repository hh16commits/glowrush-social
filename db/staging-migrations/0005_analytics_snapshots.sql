-- Additive daily Instagram analytics history.
-- Per-day reach remains a daily unique value and must not be summed into a range total.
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
