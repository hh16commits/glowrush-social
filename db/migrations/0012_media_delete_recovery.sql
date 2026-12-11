-- Recoverable media deletion leases. NULL marks legacy interrupted deletions.
ALTER TABLE social_media ADD COLUMN delete_started_at TEXT;
