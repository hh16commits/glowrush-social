ALTER TABLE social_posts ADD COLUMN trial_strategy TEXT NOT NULL DEFAULT 'none' CHECK (trial_strategy IN ('none','MANUAL','SS_PERFORMANCE'));
