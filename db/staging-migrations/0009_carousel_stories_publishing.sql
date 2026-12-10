-- Additive state for resumable multi-container Carousel publishing.
-- The planner-to-post link prevents one saved plan from being queued or published twice.
ALTER TABLE social_post_targets ADD COLUMN publish_media_state_json TEXT;

CREATE TABLE social_planner_post_links (
  planner_item_id TEXT PRIMARY KEY REFERENCES social_planner_items(id) ON DELETE CASCADE,
  post_id TEXT NOT NULL UNIQUE REFERENCES social_posts(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_social_planner_post_links_post
  ON social_planner_post_links(post_id);
