# GlowRush Social — implementation and release baseline

Status reviewed: 2026-12-11 (UTC+5)

## Source of truth

- Repository: hh16commits/glowrush-social
- Default branch: main
- Latest code commit in main: 8f7310d0faa093fe5368aad0dcbbc3734de2210ff5158191abfeeb919587a8dd (PR #31 and subsequent documentation-only updates do not change this deployed code snapshot)
- Latest verified main CI: run #48840932769, conclusion: success (`npm run check`, `npm test`, Staging smoke). This run preceded the Staging v14 deployment; the next main CI run must provide the post-deployment smoke.
- Production Worker version #43 is still deployed from PR #29 commit `d611095375a7`; PR #30 and subsequent main changes are not deployed to Production. Staging Worker version #14 is deployed from main commit `1ccabce9dd769fffb2f8c424eec407e9464031a5631e6ec50e2b43094ca2bcc8`.
- PRs #27, #29 and #30 are merged. The main branch currently has no open pull requests. Staging D1 migrations 0001–0011 are applied, including Trial Reels migration 0011.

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
- Local-only preview is labeled Demo mode. Instagram Trial Reels is a separate Meta publishing mode with manual or performance-based graduation, persisted as `social_posts.trial_strategy` and sent through Meta `trial_params` only for opted-in Reels.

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

- GitHub Actions run #230 / 48285802704 passed on main commit 7bb566071a1204c5459cbef2d9bf186039441cfc80600b06b42931d69a59dd9b.
- npm run check passed.
- npm test passed, including Growth Hub normalization, AI prompt constraints, catalogue sanitization, migration alignment and role permission matrix.
- No open pull request is required; development proceeds directly on main.

## Staging environment

Resources:
- Worker: glowrush-social-staging
- D1: glowrush-social-staging-db
- R2: glowrush-social-staging-media
- Config: wrangler.staging.jsonc
- Staging Worker has DB, MEDIA, AI and `PUBLIC_ORIGIN` bindings; its Cron trigger runs every minute (`*/1 * * * *`). A staging account-ID guard prevents publishing unless a dedicated numeric `INSTAGRAM_ACCOUNT_ID` is explicitly configured.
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

## Production — deployed and verified

Production Worker:
- Worker: `glowrush-social`
- Active Worker version: `b53f526c-9017-4983-87f1-5b53ba163a6a`.
- Deployment ID: `a89d923d-406a-4cfd-8e4c-731849144299`.
- 100% of traffic on the new version, deployed 2026-12-09T11:16:33Z.
- Workers AI binding added; existing D1 and R2 bindings retained.
- Existing secret bindings preserved: `MEDIA_SIGNING_KEY`, `META_SYSTEM_USER_ACCESS_TOKEN`, `SOCIAL_ADMIN_API_KEY`. Secret values were not read or changed.
- Existing every-minute Cron (`* * * * *`) is unchanged.
- Observability remains enabled.

Production D1:
- Migrations `0001_publish_safety.sql` through `0006_growth_workspace.sql` are recorded in order.
- Added media library, carousel/story planner, activity/notifications, analytics snapshots and Growth Hub tables are present.
- `social_media.folder_id`, `is_favorite`, `is_deleting` and `social_posts.approval_status` are present with expected defaults.
- `PRAGMA foreign_key_check` returned no violations.
- Core row counts immediately after migration: 1 media, 1 channel, 0 posts, 0 targets.
- Cloudflare D1 export completed before migrations. Pre-migration Time Travel bookmark: `0000001e-0000000a-0000513c-7f244256604ea3e0b389e18e0ffee053`.

The migrations are additive; no post/media/channel records were deliberately changed or removed. No test content was published to Instagram. A live browser request to `/health`, full dashboard interaction, Meta Graph API check and Workers AI inference have not yet been validated after the production deployment from this execution environment.

## Remaining verification

1. Open the Production URL and verify the dashboard renders correctly.
2. Check `/health` in a browser; confirm the Meta token is accepted and the Instagram account can be read.
3. Authenticate through the existing Production admin key and run non-destructive smoke tests for team roles, approvals, campaigns, competitors, hashtags, content recycling, media, calendar, planner, analytics and Instagram grid.
4. Generate one Workers AI caption from a known GlowRush catalogue item and check the metered request; do not publish it automatically.
5. Configure Telegram credentials only if Telegram notifications are needed.
6. Keep the every-minute Production Cron unchanged. Monitor the first regular scheduler invocation and ensure no unapproved post is eligible for publishing.
7. Treat Facebook/Threads publishing and automated Carousel/Stories publishing as separate future integrations requiring permission and behavior verification.

Do not copy Production credentials or tokens into Staging. Never apply `db/staging-migrations/0001_staging_baseline.sql` to Production.


## Current Staging deployment — 2026-12-11

- Active Staging Worker version: #14 (`bc415bcc-e535-471f-9bd2-976a106dae7c`), 100% traffic.
- Source: main commit `1ccabce9dd769fffb2f8c424eec407e9464031a5631e6ec50e2b43094ca2bcc8`.
- Bindings remain isolated to Staging D1, Staging R2, AI, `DEPLOYMENT_ENV=staging` and Staging `PUBLIC_ORIGIN`; the every-minute Cron and observability remain enabled.
- No Staging secrets are configured. Public liveness is now minimal; detailed integration health is protected by the admin gate.
- Cloudflare Observability confirms v14 served `/` and `/health` with HTTP 200; `/admin/health` and `/admin/session` returned the expected fail-closed HTTP 503. Cron events on v14 completed with outcome `ok`. CI run #736 preceded the deployment.
- Production remains at Worker version #43; no Production changes were made.
