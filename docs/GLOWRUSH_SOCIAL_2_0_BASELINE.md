# GlowRush Social — implementation and release baseline

Status reviewed: 2026-12-09 (UTC+5)

## Source of truth

- Repository: hh16commits/glowrush-social
- Default branch: main
- Current main source commit: 24bd8d51e212be68b6e0c758add02589eda8faf4d90180d027e3f74cefa13554
- Latest verified CI for the Worker code: run #229 (48285327866), conclusion: success.
- All current code changes are committed directly to main. No feature branch or open pull request is part of the workflow.

## Runtime architecture

- Cloudflare Worker entrypoint: worker.js
- Dashboard/PWA: inline HTML/CSS/JavaScript in DASHBOARD_HTML.
- Production D1 binding: DB → glowrush-social-db.
- Production R2 binding: MEDIA → glowrush-social-media.
- Meta Graph API: v27.0.
- Production Cron: every minute (* * * * *).
- Workers AI binding: AI, declared in wrangler.jsonc.
- Main validation: npm run check and npm test.
- CI is verification only; it does not deploy a Worker or apply D1 migrations.

## Implemented functionality in main

### Publishing studio and calendar
- Photo and Reels creation, upload, scheduling, editing, duplicate and delete flows.
- Calendar month/week/day views, 24-hour timeline and Asia/Tashkent timezone.
- Trial mode is local-only and does not call authenticated APIs or publish.

### Media and planning
- R2-backed Media Library with search, folders, favorites, tags and safe deletion checks.
- Instagram current/planned grid preview; it does not reorder the live Instagram profile.
- Separate Carousel/Stories planning records with ordered media and edit/delete.
- Carousel and Story plans are not automatically published by the current Cron publisher.

### AI content
- AI Caption Assistant and Growth Hub AI Content Studio.
- Russian, Uzbek Latin and English.
- Feed, Reels and Story formats; content ideas, captions, tones, audience and CTA.
- Selected products can be retrieved from the public GlowRush catalogue; only public name, brand and short description are passed as product facts.
- Prompts prohibit invented ingredients, medical effects, certifications, clinical claims, price, discount, stock and delivery promises.
- Workers AI inference is metered; a live inference has not yet been validated in Staging because no admin key is configured.

### Growth Hub — inside the same dashboard
- Individual staff identities and bearer keys; only SHA-256 hashes and short prefixes are stored.
- Roles: owner, admin, editor, approver, viewer.
- Owner can issue and revoke staff keys; keys are shown once on creation.
- Approval queue: editor-created and recycled content is held pending approval and is excluded from direct publishing and Cron until approved.
- Campaign manager: create, edit, archive and link posts; budgets stored as integer UZS.
- Competitor tracker: manually record public profile links and public observations; no scraping of private data.
- Hashtag library: save, edit, reuse and delete sets; usage counts represent copy requests, not reach or conversions.
- Schedule insights: weekday/hour frequency based on already published posts, using Asia/Tashkent time; not an engagement prediction.
- Content recycling: create a new draft from an already published post while preserving the original media reference.
- Telegram notifications and test send are optional and require TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID Worker Secrets.
- Facebook and Threads are shown as channel readiness only. Automated publishing is not enabled without separate Meta permissions and integration validation.
- Role policy is centralized in growth-workspace.js (canAccessAdminRoute) and tested for owner/admin/editor/approver/viewer permissions.

### Activity and analytics
- Activity log and notification inbox with mark-read operations.
- 7/30/90-day account analytics and latest media insights.
- Daily snapshots are retained after feature deployment; history is not backfilled.
- Daily unique reach is never summed into a range-level unique reach metric.

## Automated verification

- GitHub Actions run #229 / 48285327866 passed on source commit 24bd8d51e212be68b6e0c758add02589eda8faf4d90180d027e3f74cefa13554.
- npm run check passed.
- npm test passed, including Growth Hub normalization, AI prompt constraints, catalogue sanitization, migration alignment and role permission matrix.
- No open pull request is required; development proceeds directly on main.

## Staging environment

Resources:
- Worker: glowrush-social-staging
- D1: glowrush-social-staging-db
- R2: glowrush-social-staging-media
- Config: wrangler.staging.jsonc
- Staging Worker has DB, MEDIA, AI and `PUBLIC_ORIGIN` bindings; no Cron trigger.
- Staging URL: https://glowrush-social-staging.hh1676443.workers.dev
- workers.dev subdomain is enabled; Preview URLs are disabled.

Staging D1 migration history:
1. 0001_staging_baseline.sql
2. 0002_media_library.sql
3. 0003_carousel_stories_planner.sql
4. 0004_activity_notifications.sql
5. 0005_analytics_snapshots.sql
6. 0006_growth_workspace.sql

Migration 0006 was applied successfully to Staging on 2026-12-09 at 10:42 UTC+5. It created the team, approval, campaign, competitor, hashtag and recycling schema. The migration file in db/migrations matches db/staging-migrations byte-for-byte.

Staging deployment (2026-12-09 10:51:41 UTC):
- Worker deployment ID: `db694d2c-230a-4961-8c2c-81cb5b6ab5ed`.
- Active version ID: `58b5725c-7cf9-4ded-80a9-8aca112327a7` at 100% Staging traffic.
- Deployed source commit: `24bd8d51e212be68b6e0c758add02589eda8faf4d90180d027e3f74cefa13554`.
- The staging-only `PUBLIC_ORIGIN` points to the Staging workers.dev hostname; Production still uses its existing default origin.

Staging runtime limitations:
- Staging Secrets list is empty: no SOCIAL_ADMIN_API_KEY, SOCIAL_ADMIN_TOKEN, META_SYSTEM_USER_ACCESS_TOKEN or Telegram credentials are configured.
- The `/health` route therefore reports `meta_token_missing` and `adminTokenConfigured: false` by its current implementation; a live Workers AI inference and authenticated API smoke tests remain pending.
- A Cloudflare API attempt to write the staging secret was blocked; no attempt was made to bypass the security control.

## Production — read-only audit

Production Worker:
- Active version at last audit: c38296aa-3833-4d8b-ba69-950aadd33cfa
- 100% of traffic.
- Last deployment: 2026-12-09T07:23:54.740732Z.
- Existing every-minute Cron remains configured.

Production D1:
- Only 0001_publish_safety.sql is recorded in d1_migrations.
- Migrations 0002_media_library.sql through 0006_growth_workspace.sql are not applied.
- New Worker code depends on those migrations and must not be deployed before they are reviewed, backed up, applied in order and verified.

No Production D1 writes/migrations, R2 changes, secret reads or writes, Worker deployments, Cron changes or Instagram publications were performed during this work. Production remains on its previous Worker version.

## Remaining release sequence

1. Configure a unique Staging admin secret through Cloudflare Dashboard (do not reuse Production credentials); configure separate Meta credentials only if Meta integration tests are required.
2. Run authenticated smoke tests for team roles, approvals, campaigns, competitors, hashtags, content recycling, media, calendar, planner and analytics.
3. Test one Workers AI request on Staging and inspect metered usage.
4. Verify Meta API permissions and responses for Instagram Grid and Insights.
5. For Production release: back up Production D1, review migrations 0002–0006 against live schema, apply in order, verify all tables/columns/indexes, then deploy current main with the Production bindings and existing secrets.
6. Keep Production Cron unchanged and do not create or publish test Instagram content during smoke tests.
7. Treat Facebook/Threads publishing and automated Carousel/Stories publishing as separate future integrations requiring permission and behavior verification.

Never apply db/staging-migrations/0001_staging_baseline.sql to Production. Never copy Production credentials or tokens into Staging. Production rollout requires explicit approval.
