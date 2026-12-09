-- Additive Media Library schema. Review the target D1 database before applying.
CREATE TABLE social_media_folders (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL COLLATE NOCASE UNIQUE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE social_media ADD COLUMN folder_id TEXT REFERENCES social_media_folders(id) ON DELETE SET NULL;
ALTER TABLE social_media ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0,1));
ALTER TABLE social_media ADD COLUMN is_deleting INTEGER NOT NULL DEFAULT 0 CHECK (is_deleting IN (0,1));
CREATE TABLE social_media_tags (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL COLLATE NOCASE UNIQUE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE social_media_tag_links (
 media_id TEXT NOT NULL REFERENCES social_media(id) ON DELETE CASCADE,
 tag_id TEXT NOT NULL REFERENCES social_media_tags(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(media_id,tag_id)
);
CREATE INDEX idx_social_media_folder_created ON social_media(folder_id,created_at);
CREATE INDEX idx_social_media_favorite_created ON social_media(is_favorite,created_at);
CREATE INDEX idx_social_media_tag_links_tag ON social_media_tag_links(tag_id);
