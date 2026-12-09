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

The staging Worker is deployed separately as `glowrush-social-staging` with only staging D1/R2 resources and the Workers AI `AI` binding. It has no Cron trigger and no Production Meta token. A separate staging admin secret is still not configured, so authenticated dashboard/API smoke tests remain pending. Never copy Production secrets or Meta credentials into staging.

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


## GlowRush Social 2.0 implementation status

### Stage 1 — Calendar 2.0
- Month / Week / Day views and 24-hour timeline.
- Drag-and-drop scheduling via the existing guarded post update API.
- Tashkent (UTC+5) display and trial-only local demo behavior.

### Stage 2 — Media Library
- Existing R2-backed images and videos, folders, tags, favorites, search and filters.
- Safe deletion guard covers both Instagram post references and planner references.
- Additive schema migration `0002_media_library.sql`.

### Stage 3 — Instagram Grid Preview
- Current profile feed from Instagram Graph API.
- Future grid preview with scheduled local items and optional drafts.
- Safe preview URL handling and explicit partial-data messaging.
- The preview is not a reordering API and does not change the actual Instagram profile.

### Stage 4 — AI Caption Assistant
- Server-side Workers AI integration using `@cf/zai-org/glm-4.7-flash`.
- Uzbek (Latin), Russian and English; feed, Reels and Story formats; five writing tones.
- Prompt constraints prohibit invented ingredients, certifications, clinical results, medical effects, pricing, stock and delivery promises.
- Trial mode does not call the external model.
- A live inference has not been run; it is a metered service and requires explicit use after the staging admin secret is configured.

### Stage 5 — Carousel & Stories Planner
- Planning-only records stored separately from publishable `social_posts`.
- Carousel accepts 2–10 JPEG slides; Story accepts one supported image/video.
- Ordered media references, captions, dates, edit/delete and separate UI.
- Planned Carousel/Stories are intentionally excluded from the Cron publisher and `publishDraft`; no unsupported automated publishing is claimed.
- Additive migration `0003_carousel_stories_planner.sql`.

### Latest verification
- GitHub Actions run `48266681549`: `npm run check` and `npm test` passed.
- Staging D1 migrations `0001_staging_baseline.sql`, `0002_media_library.sql` and `0003_carousel_stories_planner.sql` are applied.
- Planner integration check on staging D1 confirmed that a planner-linked media object has usage count 1 and cannot be marked for deletion. Temporary test rows were removed.
- Staging D1 `PRAGMA foreign_key_check` returned no violations.
- Staging Worker was redeployed with bindings `DB`, `MEDIA` and `AI`.
- Authenticated browser/API smoke tests remain pending until a unique staging admin secret is configured.

### Remaining scope
- Authenticated staging dashboard/API smoke test.
- Review Meta support and permissions for actual carousel/story publishing before implementing any such publishing flow.
- Notifications and activity log.
- Expanded analytics and any historical snapshotting.
