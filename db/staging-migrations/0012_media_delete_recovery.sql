-- Reconciliation-only migration for this isolated Staging database.
-- The delete_started_at column was already added to Staging before its migration
-- ledger was aligned. A read-only schema audit on 2026-12-12 confirmed it exists.
-- Keep Production's 0012 as the real ALTER TABLE migration; this no-op advances
-- only the Staging d1_migrations ledger so 0013 can be applied safely.
SELECT 1;
