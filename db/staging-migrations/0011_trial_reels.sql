-- Persist Instagram Trial Reels mode and Meta graduation strategy on each post.
ALTER TABLE social_posts ADD COLUMN is_trial_reel INTEGER NOT NULL DEFAULT 0 CHECK (is_trial_reel IN (0,1));
ALTER TABLE social_posts ADD COLUMN trial_graduation_strategy TEXT NOT NULL DEFAULT 'MANUAL' CHECK (trial_graduation_strategy IN ('MANUAL','SS_PERFORMANCE'));
