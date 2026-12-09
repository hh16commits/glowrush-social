# GlowRush Social 2.0 — implementation and release baseline

Status reviewed: 2026-12-09 (UTC)

## Source of truth

- Repository: hh16commits/glowrush-social
- Default branch: main
- Feature implementation merged by PR #5.
- Merge commit: b9519d7e2f9f0e56e001c95cc0ea3722889ecd9c33fa1317e7dd00d858d00e12
- Latest verified main CI at review time: run #189 (48270846390), conclusion: success.
- User direction: continue development directly on main; do not create another feature branch.

## Runtime architecture

- Cloudflare Worker entrypoint: worker.js
- Dashboard and PWA: inline HTML/CSS/JavaScript in DASHBOARD_HTML
- Production D1 binding: DB → glowrush-social-db
- Production R2 binding: MEDIA → glowrush-social-media
- Meta Graph API integration: v27.0
- Production Cron: every minute (* * * * *)
- Wrangler production config: wrangler.jsonc
- Workers AI binding name: AI (declared in main config for the next deployment)
- Validation commands: npm run check, npm test

## Functionality merged into main

### Calendar 2.0
- Month, Week and Day views with a 24-hour timeline.
- Drag-and-drop scheduling through the guarded post update API.
- Asia/Tashkent timezone display.
- Trial mode remains local-only.

### Media Library
- R2-backed images and videos with search, type/folder filters and pagination.
- Folder management, favorites and tags.
- Delete protection for assets referenced by posts or planner items.
- Existing photo and Reels upload flows populate the library.

### Instagram Grid Preview
- Current profile grid fetched through Meta Graph API.
- Planned grid includes scheduled posts and optional drafts.
- Safe HTTPS previews and partial-data messaging.
- Preview does not change the ordering of the live Instagram profile.

### AI Caption Assistant
- Server-side Workers AI model: @cf/zai-org/glm-4.7-flash.
- Uzbek Latin, Russian and English.
- Feed, Reels and Story formats; five tone presets.
- Prompt rules prohibit invented ingredients, certifications, clinical results, medical effects, prices, discounts, stock or delivery promises.
- Trial mode does not call the model.
- Live inference has not yet been validated; inference is metered.
- The Production AI binding will become active only after the next Worker deployment.

### Carousel and Stories Planner
- Separate planner tables, separate from publishable social_posts.
- Carousel planning accepts 2–10 JPEG slides; Story planning accepts one supported image or video.
- Ordered media, caption, planned time, edit and delete.
- These plans are deliberately excluded from the automatic Cron publisher and publishDraft. Automated Carousel/Stories publishing is not implemented or claimed.

### Activity Log and Notifications
- Authenticated activity feed and notification inbox.
- Mark one notification or all notifications read.
- Supported publishing outcomes create notifications.
- Shared admin authentication means the actor is recorded as admin_api; individual administrators are not distinguished yet.

### Expanded Analytics and History
- 7/30/90-day reporting.
- Account metrics include reach, views, accounts engaged and interactions.
- Supplemental profile metrics are shown only when Meta supplies them.
- Daily account snapshots are stored with a once-per-hour guard.
- Daily unique reach is not summed to represent period-level unique reach.
- Historical snapshots begin only after deployment; this is not a historical backfill.

## CI verification

At review time, main points to merge commit b9519d7e2f9f0e56e001c95cc0ea3722889ecd9c33fa1317e7dd00d858d00e12. GitHub Actions run #189 / 48270846390 completed successfully. The CI workflow runs npm run check and npm test; it does not deploy the Worker.

## Staging environment

- Worker: glowrush-social-staging
- D1: glowrush-social-staging-db
- R2: glowrush-social-staging-media
- Staging config: wrangler.staging.jsonc
- The staging Worker has DB, MEDIA and AI bindings.
- Staging has no Cron trigger and is isolated from Production D1/R2 and Production Meta credentials.
- Staging D1 migration history confirms 0001_staging_baseline.sql and migrations 0002 through 0005 are applied.
- Staging tables include media folders/tags, planner records, activity log, notifications and analytics snapshots.
- A staging-specific SOCIAL_ADMIN_API_KEY is not configured; authenticated dashboard/API smoke tests remain pending.
- A live Workers AI inference has not been tested.

## Production environment — read-only audit

Last active Production Worker deployment at review time:
- Deployment created: 2026-12-09T07:23:54.740732Z
- Worker: glowrush-social
- Active version: c38296aa-3833-4d8b-ba69-950aadd33cfa
- Traffic: 100%

Production D1 read-only inspection confirmed:
- d1_migrations contains only 0001_publish_safety.sql.
- The existing base post, target, channel, credential, media, upload, webhook and publish-attempt tables are present.
- The new Media Library, Planner, Activity Log, Notifications and Analytics Snapshot tables are not yet present.
- Therefore migrations 0002_media_library.sql through 0005_analytics_snapshots.sql must be applied to Production before deploying the new Worker.

Production Worker settings inspection confirmed DB and MEDIA bindings and the existing secret bindings. The live Worker does not yet have an AI binding. Main now declares AI in wrangler.jsonc, but this does not alter the live Worker until deployment.

No Production D1 writes or migrations, R2 changes, secret reads/updates, Worker deployments, Cron changes or Instagram publications were performed during this audit.

## Release blockers and required order

1. Configure a unique staging admin secret, then run authenticated dashboard and API smoke tests against staging.
2. Run a controlled Workers AI inference check on staging and review usage/metering.
3. Verify Meta Graph API permissions and actual live responses for Grid and Insights using the connected professional account.
4. Back up Production D1 and review each additive migration against the inspected live schema.
5. Apply Production migrations 0002, 0003, 0004 and 0005 in order; verify migration history, table definitions and foreign keys.
6. Deploy the Worker from main so the AI binding is attached; preserve existing Production DB/R2 bindings, secrets and the every-minute Cron.
7. Run authenticated Production smoke tests and verify the dashboard and APIs. Do not create or publish an Instagram post as part of routine smoke testing.
8. Treat actual Carousel/Stories publishing as a separate feature requiring explicit Meta permission and API behavior verification.

Production deployment and Production migrations require separate explicit approval. Never apply db/staging-migrations/0001_staging_baseline.sql to Production. Never copy Production secrets or tokens into staging.


## Growth Hub extension — implementation status (2026-12-09)

The Growth Hub was added directly to `main` as part of the existing dashboard. It includes individual admin identities and roles, a post approval queue, AI content ideas with live GlowRush catalogue lookup, campaign management, manual public competitor observations, reusable hashtag sets, published-post time-frequency insights, content recycling and optional Telegram notifications.

### Staff and approval safety

- Staff keys are generated with 256 bits of randomness, returned once and stored as SHA-256 hashes; plaintext staff keys are not stored in D1.
- Existing master secret remains the owner identity. It was not rotated or read.
- Supported staff roles: `admin`, `editor`, `approver`, `viewer`.
- Editors can create content and submit it for review. An editor cannot directly publish. The direct publish endpoint checks `approval_status`, and the scheduler query selects only posts with `approved` status.
- Rejected/pending drafts can be revised by an editor and resubmitted. Video part uploads and upload completion/abort are included in editor permissions.
- Team roster access is restricted to Owner and Admin. Only Owner can add or revoke staff keys.

### Growth Hub limitations that remain explicit

- Telegram delivery is optional and requires `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` Worker Secrets; they are not configured by this code change.
- Competitor information is manually entered from public sources. No hidden scraping or automated competitor collection is implemented.
- Schedule recommendations are frequency-based from published post timestamps, not performance predictions. Confidence depends on sample volume.
- Hashtag usage counts track library copy actions, not impressions, conversions or hashtag ranking.
- The catalogue adapter reads product names, brands and short descriptions from the public GlowRush shop endpoints. It deliberately omits prices and inventory from the AI prompt and does not treat short descriptions as verified clinical evidence.
- Facebook and Threads are shown as channel-readiness/status only. Automated publishing to those services remains disabled pending their separate Meta permissions and integration verification.

### Migration 0006

- Added `db/migrations/0006_growth_workspace.sql` and an identical staging migration.
- Adds `social_posts.approval_status` defaulting to `approved`, preserving old content behavior.
- Adds staff, approval, campaign, competitor, hashtag and recycling tables/indexes.
- Migration 0006 is in the repository only. It has not been applied to Staging or Production at this review point.
- Production must not receive the new Worker before migrations 0002–0006 are backed up/reviewed/applied in order and schema verification completes.
- Staging code must not be deployed until staging migration 0006 has been applied and verified.
- No Production deploy, migration, R2 change, secret read/write, Cron change or Instagram publication was performed as part of this implementation.
