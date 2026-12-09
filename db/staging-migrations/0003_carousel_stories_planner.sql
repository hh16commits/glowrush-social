-- Additive, planning-only Carousel and Stories storage.
-- These records are never selected by the automatic Instagram publisher.
CREATE TABLE social_planner_items (
  id TEXT PRIMARY KEY,
  item_type TEXT NOT NULL CHECK (item_type IN ('carousel','story')),
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  planned_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','planned')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE social_planner_media (
  item_id TEXT NOT NULL REFERENCES social_planner_items(id) ON DELETE CASCADE,
  media_id TEXT NOT NULL REFERENCES social_media(id) ON DELETE RESTRICT,
  position INTEGER NOT NULL CHECK (position >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (item_id, position),
  UNIQUE (item_id, media_id)
);

CREATE INDEX idx_social_planner_items_date
  ON social_planner_items(status, planned_at);
CREATE INDEX idx_social_planner_media_asset
  ON social_planner_media(media_id);
