-- Unified Growth Workspace. Existing posts stay approved for backwards compatibility.
ALTER TABLE social_posts ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('approved','pending','rejected'));
CREATE TABLE social_admin_users (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT,
 role TEXT NOT NULL CHECK(role IN ('admin','editor','approver','viewer')),
 key_hash TEXT NOT NULL UNIQUE, key_prefix TEXT NOT NULL,
 created_by TEXT NOT NULL DEFAULT 'owner', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 last_used_at TEXT, revoked_at TEXT
);
CREATE INDEX idx_social_admin_users_active ON social_admin_users(revoked_at,role,created_at);
CREATE UNIQUE INDEX idx_social_admin_users_active_email ON social_admin_users(email COLLATE NOCASE) WHERE email IS NOT NULL AND revoked_at IS NULL;
CREATE TABLE social_approval_requests (
 id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
 requested_by TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 reviewed_by TEXT, note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, reviewed_at TEXT
);
CREATE UNIQUE INDEX idx_social_approval_pending_post ON social_approval_requests(post_id) WHERE status='pending';
CREATE INDEX idx_social_approval_status_date ON social_approval_requests(status,created_at DESC);
CREATE TABLE social_campaigns (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, goal TEXT NOT NULL DEFAULT '', starts_at TEXT, ends_at TEXT,
 budget_uzs INTEGER, status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','active','paused','completed','archived')),
 created_by TEXT NOT NULL DEFAULT 'owner', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_social_campaigns_status_date ON social_campaigns(status,starts_at);
CREATE TABLE social_campaign_posts (
 campaign_id TEXT NOT NULL REFERENCES social_campaigns(id) ON DELETE CASCADE,
 post_id TEXT NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(campaign_id,post_id)
);
CREATE INDEX idx_social_campaign_posts_post ON social_campaign_posts(post_id);
CREATE TABLE social_competitors (
 id TEXT PRIMARY KEY, platform TEXT NOT NULL CHECK(platform IN ('instagram','facebook','threads')),
 handle TEXT NOT NULL, profile_url TEXT, notes TEXT NOT NULL DEFAULT '',
 created_by TEXT NOT NULL DEFAULT 'owner', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(platform,handle)
);
CREATE TABLE social_competitor_observations (
 id TEXT PRIMARY KEY, competitor_id TEXT NOT NULL REFERENCES social_competitors(id) ON DELETE CASCADE,
 content_url TEXT, note TEXT NOT NULL DEFAULT '', public_likes INTEGER, public_comments INTEGER, public_views INTEGER,
 observed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, created_by TEXT NOT NULL DEFAULT 'owner'
);
CREATE INDEX idx_social_competitor_observations_date ON social_competitor_observations(competitor_id,observed_at DESC);
CREATE TABLE social_hashtag_sets (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', tags_json TEXT NOT NULL,
 uses_count INTEGER NOT NULL DEFAULT 0, created_by TEXT NOT NULL DEFAULT 'owner',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_social_hashtag_sets_category ON social_hashtag_sets(category,name);
CREATE TABLE social_post_recycling (
 id TEXT PRIMARY KEY, source_post_id TEXT NOT NULL REFERENCES social_posts(id) ON DELETE RESTRICT,
 recycled_post_id TEXT NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
 requested_by TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(source_post_id,recycled_post_id)
);
CREATE INDEX idx_social_post_recycling_source ON social_post_recycling(source_post_id,created_at DESC);
