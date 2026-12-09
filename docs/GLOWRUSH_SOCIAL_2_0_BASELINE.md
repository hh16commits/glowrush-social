# GlowRush Social 2.0 — Stage 0 baseline

Baseline captured: 2026-12-09 (UTC)

## Source of truth

- Repository: `hh16commits/glowrush-social`
- Default branch: `main`
- Baseline commit: `85356ca6a66d76841e2164077ff9f611fd3052c4e36b8e203a809c6a9439efa4`
- Working branch: `feature/glowrush-social-2.0`
- Existing CI on the baseline commit: successful (`npm run check` and `npm test`).

## Existing runtime

- Cloudflare Worker entrypoint: `worker.js`
- Dashboard: HTML/CSS/JavaScript held in `DASHBOARD_HTML`
- D1 binding: `DB`
- R2 binding: `MEDIA`
- Meta Graph API integration: v27.0
- Existing Cron: every minute
- PWA: manifest and service worker
- Validation commands: `npm run check`, `npm test`

## Existing functionality to preserve

- Photo and Reels upload/publishing flow.
- D1 publishing lease and `publish_unknown` manual reconciliation safeguards.
- Scheduled publishing through the existing Worker Cron.
- Monthly content calendar in `Asia/Tashkent`.
- Searchable content plan, status/type filters, previews, edit, duplicate and guarded delete.
- Local-only trial mode.
- Instagram Analytics with 7/30/90 day ranges.
- Existing admin authentication, media signing and Meta credentials.

## Production baseline

The Production Worker was verified to route 100% of traffic to the deployed v28 version. Its D1 and R2 bindings, compatibility settings, observability and existing secret bindings were present. No Production deployment or configuration update was performed during Stage 0.

The Production D1 schema was inspected using read-only queries. The existing schema includes the current post, target, media, channel, credential, upload, webhook and publishing-attempt tables. Migration `0001_publish_safety.sql` is already recorded as applied. One connected Instagram channel and an existing draft Reel were present during inspection. Existing upload-session records were left untouched.

No Production records, media objects, secrets, bindings, Cron schedules or deployments were modified.

## Staging isolation

Dedicated resources have been created for future isolated testing:

- D1: `glowrush-social-staging-db`
- R2: `glowrush-social-staging-media`
- Worker config: `wrangler.staging.jsonc`
- Staging-only schema directory: `db/staging-migrations`

The staging configuration intentionally has no Cron trigger and no Production D1/R2 bindings. The staging schema is a clean baseline only; it contains no copied Production posts, credentials, Meta tokens or uploaded media.

The staging Worker is not deployed yet. Do not deploy it until the staging schema has been applied and separate, non-Production admin/media secrets have been configured. Never copy the Production Meta token into staging.

## Migration and release guardrails

1. Never place the staging baseline SQL in the Production `db/migrations` directory.
2. Never point a staging Worker at Production D1 or R2.
3. Preserve existing Production migration history.
4. Make schema changes through forward-only, additive migrations where possible.
5. Test migrations against staging before any Production migration.
6. Keep every publishing-safety invariant and regression test.
7. Run `npm run check` and `npm test` for every implementation stage.
8. Review each change in a Pull Request.
9. Do not deploy to Production until explicitly approved after review.

## Media Library implementation baseline

The Media Library extends existing `social_media` rows and R2 objects. Its additive migration introduces folders, favorites, tags and a deletion-in-progress guard. The library API returns metadata and usage counts, not R2 keys. Assets referenced by any Instagram post target cannot be deleted. File deletion first marks a row as deleting so new draft creation or media replacement cannot attach an asset being removed. Existing photo and Reels upload workflows automatically populate the library. Production migrations must be reviewed and tested on staging before rollout; the staging migration lives in `db/staging-migrations`.
