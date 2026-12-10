# GlowRush Social

Cloudflare Worker powering the GlowRush Instagram publishing studio and PWA.

## Production resources
- Worker: `glowrush-social`
- URL: `https://glowrush-social.hh1676443.workers.dev`
- D1 binding: `DB` → `glowrush-social-db`
- R2 binding: `MEDIA` → `glowrush-social-media`
- Cron: every minute (`* * * * *`)

## Secrets
Never commit secret values. Configure these in Cloudflare or with Wrangler:
- `MEDIA_SIGNING_KEY`
- `META_SYSTEM_USER_ACCESS_TOKEN`
- `SOCIAL_ADMIN_API_KEY`

PowerShell examples (run separately):
```powershell
npx wrangler secret put MEDIA_SIGNING_KEY
npx wrangler secret put META_SYSTEM_USER_ACCESS_TOKEN
npx wrangler secret put SOCIAL_ADMIN_API_KEY
```

## Local verification
Requires Node.js 22+.
```powershell
npm run check
npm test
```

## Deployment
Review the diff and CI before deploying. Production already has live D1/R2 bindings and secrets. Do not apply the baseline D1 schema to the existing database. Verify bindings and the live D1 schema before any deployment.

## Content calendar

The admin studio includes a month view in the `Календарь` workspace. It groups draft, scheduled, publishing, published, failed, and manual-review items by their effective date in the `Asia/Tashkent` timezone. Drafts use their creation date, scheduled and in-flight items use their planned date, and published items use the actual publication date. The parent post status remains authoritative when an Instagram target is only in the technical `pending` state; explicit target outcomes such as `published`, `failed`, `publishing`, and `publish_unknown` are preserved. The calendar is derived from the existing `/admin/posts` response and does not create a second scheduling store. Use the month navigation and `Сегодня` control to review the current publishing plan. The view is responsive and shows up to three items per day with an overflow count.


## Instagram Analytics

The admin studio includes a live Instagram analytics workspace with 7-, 30-, and 90-day ranges. The protected `GET /admin/analytics?days=30` endpoint reads account insights and the latest eight media items directly from Meta Graph API v27.0. Account summary metrics include reach, views, accounts engaged, and total interactions; a daily series powers the trend chart. Media results are ranked by total interactions and include an engagement rate calculated as `total_interactions / reach × 100`.

Core analytics and content insights are fetched on demand from Meta. Daily account observations are also stored in `social_analytics_daily_snapshots` and merged with live daily data to preserve a rolling history between requests. Snapshot upserts are limited to once per hour per Instagram account and date; history begins accumulating only after this feature is deployed, so it is not a backfill of older data beyond what Meta currently returns. If Meta does not provide a range-level reach value, the dashboard does not sum daily reach values, because the same account may be reached on more than one day. Views, accounts engaged and total interactions may be summed from daily observations when a range-level response is unavailable.

The connected Meta app and token must have the Instagram Insights permission required by the app's authentication flow (for example, `instagram_manage_insights` or `instagram_business_manage_insights`). The account must be eligible for Instagram Professional Insights. The dashboard uses `views`, not the deprecated `impressions` or `plays` metrics. See [Meta Insights API overview](https://developers.facebook.com/docs/insights/overview), [IG User Insights v27.0](https://developers.facebook.com/docs/graph-api/reference/shadow-ig-user/insights), and [Meta Graph API changelog](https://developers.facebook.com/docs/graph-api/changelog/v27.0).

## Reels upload flow
1. Browser creates an upload session.
2. Browser uploads 16 MiB multipart parts.
3. Worker validates exact part sizes and checks the first part's ISO-BMFF `ftyp` signature against MP4/MOV MIME.
4. R2 completes the multipart upload and metadata is recorded in D1.
5. Worker creates a Meta media container, polls its status, and publishes when Meta reports `FINISHED`.

### Validation boundary
The Worker validates the container signature only. It does not decode the complete video or verify H.264/AAC codecs, frame rate, duration, dimensions, or rotation metadata. The browser checks duration and dimensions for user feedback, but these checks are not authoritative. Server-grade inspection requires a dedicated media inspection/transcoding service.

### Reliability safeguards
- Browser retries each failed chunk up to three times.
- Failed browser uploads request multipart abort.
- Stale multipart sessions older than 24 hours are cleaned during scheduled invocations.
- Meta container polling can resume by retrying the same post because the container ID is persisted.
- A conditional D1 lease prevents simultaneous publish attempts from the dashboard and Cron.
- Before calling Meta's `/media_publish`, the Worker persists `publish_unknown`. If the request outcome is ambiguous or the Worker terminates mid-request, automatic retries remain blocked to prevent duplicate posts.
- Attempt count and outcome history are recorded in `social_publish_attempts`.

### Manual reconciliation
A target in `publish_unknown` must be reconciled against the connected Instagram account before any retry or manual recovery:
1. The admin dashboard's **Сверить Instagram** action fetches the account's latest 50 media items.
2. Candidate suggestions require an exact caption, expected media type, and a timestamp within the matching window. Suggestions do not change database state.
3. Open the Instagram permalink and verify the actual post yourself.
4. Confirm the selected media in the dashboard. The Worker fetches the account media again and revalidates the selected ID, caption, media type, timestamp, and expired/no publisher lease before marking it published.
5. If no candidate matches, leave the target in `publish_unknown`; do not manually retry publishing.

The reconciliation endpoints are admin-only:
- `GET /admin/posts/:id/reconcile` — list candidate media.
- `POST /admin/posts/:id/reconcile` with JSON `{"mediaId":"<verified Instagram media ID>"}` — confirm one selected item.

The latest-50-media lookup is intentionally bounded. If the post is older than the account's latest 50 items, the endpoint may not find it; do not interpret that as proof that publishing failed.

## GlowRush Social 2.0 modules

The merged Social 2.0 implementation on main includes Calendar 2.0 (month/week/day), a searchable media library, Instagram grid preview, a server-side AI caption assistant, and a separate Carousel/Stories planner. Carousel and Story plans remain planning records and are not automatically published by the existing photo/Reels scheduler. The activity log and notification inbox record supported administrative and publishing events. Until individual admin authentication exists, activity events identify the shared admin credential as `admin_api`, not a specific person.

The Social 2.0 D1 migrations are additive: `0002_media_library.sql`, `0003_carousel_stories_planner.sql`, `0004_activity_notifications.sql`, `0005_analytics_snapshots.sql`, `0006_growth_workspace.sql`, `0007_ai_caption_variants.sql`, `0008_ai_request_limits.sql`, and `0009_carousel_stories_publishing.sql`. The staging environment uses its own isolated D1/R2/Worker resources and must not be pointed at Production. Review each migration against the live database and back up Production before any eventual Production rollout.

Production release completed (2026-12-09): migrations `0001_publish_safety.sql` through `0006_growth_workspace.sql` are applied and verified on the existing Production D1 database. The updated `glowrush-social` Worker is deployed at 100% traffic with its original Production D1 and R2 resources, the existing three secret bindings, and the new Workers AI binding. The existing every-minute Cron remains unchanged. No test posts were published. The pre-migration D1 export completed at Time Travel bookmark `0000001e-0000000a-0000513c-7f244256604ea3e0b389e18e0ffee053`.

### D1 migration
The dedicated Wrangler migration directory is `db/migrations` (the historical schema snapshot in `migrations/` is documentation only). Migration `0001_publish_safety.sql` adds the lease, attempt-count, and ambiguous-result fields required by the current Worker.

Production migration state (2026-12-09): migrations `0001_publish_safety.sql`, `0002_media_library.sql`, `0003_carousel_stories_planner.sql`, `0004_activity_notifications.sql`, `0005_analytics_snapshots.sql`, and `0006_growth_workspace.sql` are recorded in Production `d1_migrations` in order. `social_media` has its folder/favorite/deletion fields; `social_posts` has `approval_status` defaulting to `approved`; all new media, planner, activity, notification, analytics and Growth Hub tables are present. `PRAGMA foreign_key_check` returned no violations. Existing core table counts immediately after release were 1 media row, 1 channel row, 0 posts and 0 post targets. Future schema changes must be additive and use a new reviewed migration. Never apply `db/staging-migrations/0001_staging_baseline.sql` to Production.

## Security
This repository is currently public. It contains application source and infrastructure identifiers, but must never contain credentials, access tokens, admin keys, `.dev.vars`, or production data. Change repository visibility to private if source confidentiality is required.


## Studio UX and planned post management

The admin studio uses a compact responsive layout across desktop, tablet, and mobile. The content plan supports search, filtering by status and media type, media previews, and actions to edit, duplicate, or delete drafts and scheduled posts. Editing can update the caption, planned time, photo / Reel media, or convert a scheduled item back to a draft. The Worker rejects edit/delete requests after publishing has started, when a publish lease exists, or when Instagram has already received a media ID. Its scheduler claim also checks the exact post snapshot so a concurrent edit cannot cause an older media file or caption to be published.

Deleting a scheduled item removes its post and target records from D1 but deliberately retains the uploaded media object in R2. This avoids deleting an asset that could be referenced elsewhere; orphan-media cleanup can be handled separately.

### Local trial mode

The **Пробный режим** button switches the studio into a local-only demo workspace with sample drafts and scheduled items. It allows users to test the responsive interface, editor, media previews, calendar, duplicate, edit and delete flows without uploading files, calling admin APIs, changing D1, or publishing to Instagram. Demo records and preview media stay in browser memory and are discarded when trial mode is exited or the page is reloaded.


## Growth Hub — unified team and marketing workspace

The Growth Hub is part of the existing GlowRush Social dashboard (not a separate app). It combines the following authenticated capabilities:

- **Team access:** the master administrative key is the owner identity. Additional staff receive random individual bearer keys; only SHA-256 hashes and a short key prefix are stored. A new key is returned once on creation and can be revoked by the owner. Roles are `admin`, `editor`, `approver`, and `viewer`.
- **Approval workflow:** content created by an editor is stored as a draft with `approval_status='pending'`; it is not eligible for direct publishing or Cron. An approver or administrator can approve or return the item. An editor can revise pending/returned drafts and resubmit them. Existing posts receive `approved` by the additive migration default.
- **AI Content Studio:** creates six content ideas and ready-to-use Feed, Reels or Stories captions in Russian, Uzbek Latin or English. It can use a product ID from the live GlowRush catalogue APIs, with selectable tone, audience and call to action. Only the product's public name, brand and short description are supplied to the model. The assistant must not invent ingredients, medical effects, certifications, prices, discounts, stock or delivery promises.
- **Campaign manager:** create, edit, archive and link existing posts to campaigns. Budgets are stored as integer UZS values. Campaign links do not change post publishing state.
- **Competitor tracker:** stores public profile links and manually recorded observations. It does not scrape private data or automatically harvest Instagram profiles.
- **Hashtag library:** create, edit, reuse and delete saved hashtag sets. The usage count measures copies requested from this library; it is not a hashtag reach or conversion metric.
- **Schedule insights:** ranks weekday/hour buckets by the number of already published posts, using Asia/Tashkent time. It does not claim to predict engagement or guarantee reach; confidence is labelled according to sample volume.
- **Content recycling:** creates a new draft from a previously published post while retaining the original media reference. The original publication is unchanged. Editors' recycled items require approval.
- **Telegram notifications:** can send publish outcome messages when both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are configured as Worker Secrets. They are optional and must never be committed to the repository.
- **Platform readiness:** the dashboard reports connected Facebook and Threads channel records where present, but this build does not claim automated Facebook or Threads publishing. Each requires separate Meta permission and API-behavior validation.

### Growth Hub migration

The additive migration `0006_growth_workspace.sql` is mirrored byte-for-byte in `db/migrations` and `db/staging-migrations`. It adds per-admin identities, approval state and requests, campaign data, manual competitor observations, hashtag sets and content recycling history. Existing posts default to approved for backwards compatibility. It does not delete or rewrite existing post/media records.

### Release prerequisites

The new Worker code requires Production D1 migrations `0002` through `0006` before deployment. The latest read-only Production audit confirms only `0001_publish_safety.sql` is applied; do not deploy the new Worker until migrations `0002`–`0006` have been reviewed against the live schema, backed up, applied in order and verified. Staging D1 has migrations `0001_staging_baseline.sql` and `0002` through `0006` applied and verified. The Staging Worker now runs the Growth Hub build from main code commit `24bd8d5` with isolated D1/R2/AI bindings, a Staging-only `PUBLIC_ORIGIN`, and no Cron. Its Secrets list is empty, so authenticated API smoke tests, Meta integration checks, Telegram delivery and live Workers AI inference remain pending.

CI remains verification-only: it does not deploy Workers or apply D1 migrations. The 2026-12-09 Production deployment was performed explicitly after backup/export, schema review and successful CI. Keep the existing Production secrets and Cron intact during future releases; do not publish test content as part of smoke testing.


Current main verification (2026-12-09): main commit `7bb566071a1204c5459cbef2d9bf186039441cfc80600b06b42931d69a59dd9b` passed GitHub Actions run #230 (https://github.com/hh16commits/glowrush-social/actions/runs/48285802704). Worker source uses environment-aware media URLs: Production retains its default origin, while Staging sets its own `PUBLIC_ORIGIN`. Production Worker version `b53f526c-9017-4983-87f1-5b53ba163a6a` was deployed at 100% traffic on 2026-12-09 11:16:33 UTC. A direct browser smoke test of `/health`, the dashboard and live AI inference remains pending.

## Carousel & Stories publishing

The Carousel & Stories planner can convert a saved plan exactly once into the common Instagram content workflow. A converted plan is linked to its social_posts record, so it cannot be converted or edited a second time from the planner. Editors create approval drafts; only owners and admins can trigger immediate publication. A scheduled plan is transferred to the existing Cron publisher after conversion.

Carousel publishing creates one child media container per slide, preserves the chosen order, waits for each child to finish, then creates and publishes a CAROUSEL parent container. The current planner limit is 2–10 items and accepts JPEG images plus MP4/QuickTime videos. Child container IDs are persisted in social_post_targets.publish_media_state_json, so a later attempt resumes completed work rather than creating every child again.

Story publishing creates a STORIES media container for the selected image or video and uses the same guarded media_publish step. Meta's Story read edge is used only for manual reconciliation; that edge is read-only. An expired or unavailable Story is not treated as proof that publishing failed.

The existing safety invariant applies to all formats: the target is moved to publish_unknown before the media_publish network request. An ambiguous response blocks automatic republishing and requires manual reconciliation. A 202 processing response is resumable because container IDs remain stored.

Migration 0009_carousel_stories_publishing.sql is additive and mirrored byte-for-byte in db/staging-migrations. It adds resumable multi-container state and the planner-to-post link. It has been applied and verified on isolated Staging D1 only. Feature Worker version #8 (branch commit 2ed6f2e) is deployed at 100% to the separate glowrush-social-staging Worker with its dedicated D1/R2, Staging PUBLIC_ORIGIN, AI binding, no Cron schedules and no Secrets. Production Worker and Production D1 remain unchanged by this feature work.


Story caption note: Meta's Instagram Platform changelog dated 20 October 2026 states that a caption set when creating a Story container now appears on the published Story. GlowRush sends the planner caption for Stories. The Worker also returns Meta's non-blocking `config_issue` field when present so the dashboard can call it out for manual inspection.

### Staging verification update — 2026-12-10
- Latest CI: GitHub Actions #498 (push) and #499 (pull request) passed npm run check and npm test.
- Cloudflare Staging Worker version #8 (90e02521-2c27-46ea-b4e3-b08c0389daf8) is active at 100% on glowrush-social-staging; it contains the latest CI-verified planner conversion snapshot/concurrency guards from PR #6.
- The Staging Worker retains only its isolated D1 (glowrush-social-staging-db), isolated R2 (glowrush-social-staging-media), AI binding and Staging PUBLIC_ORIGIN. Its Cron schedule list and Secrets list are both empty.
- Staging D1 read-only verification confirms migration 0009 is recorded and its new planner-link table is empty after smoke-test cleanup. Temporary planner, media and channel smoke-test records were removed.
- A direct SQL snapshot test confirmed that ordered media changes invalidate the conversion snapshot, and the post-link edit/delete guards reject changes after conversion.
- Direct HTTP requests to the workers.dev endpoint and an authenticated Meta publish were not verified in this environment. The staging Worker has no Secrets or test Meta credentials; no secrets have been added. These live integration tests remain a release prerequisite.
- Production glowrush-social Worker, Production D1 and existing secrets were not changed. Production D1 read-only check confirms the 0009 column and migration journal entry are absent.
