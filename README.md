# GlowRush Social

Cloudflare Worker powering the GlowRush Instagram publishing studio and PWA.

## Current release status — repository evidence checked 2026-12-22 (UTC+5)

- **Latest application-code commit:** `f60bda37945d908e12715608d625e20aad496308215f3e16d650865924d176f8`. Later `main` commits in this continuation only refresh project documentation; use the live `main` ref rather than copying an old documentation commit hash: `f60bda37945d908e12715608d625e20aad496308215f3e16d650865924d176f8`.
- **Latest verified main CI before this README refresh:** run [#962](https://github.com/hh16commits/glowrush-social/actions/runs/51031672098) completed successfully. Both `npm run check` and `npm test` passed. The current README-only change is expected to receive its own push CI run; do not infer its result before GitHub reports it.
- **Production — last recorded deployment:** Worker `glowrush-social`, version **#65**, 100% traffic, from application commit `f60bda37945d908e12715608d625e20aad496308215f3e16d650865924d176f8` (recorded 2026-12-15). This is a recorded state, not a fresh live verification on 2026-12-22.
- **Meta / Instagram acceptance:** the latest recorded authenticated diagnostic implementation checks the actual System User principal, granted scopes, verified Facebook Page and linked Instagram account. The documented owner-side acceptance is still required; do not rotate tokens or change account IDs by guesswork.
- **Staging:** its current live version, credentials and authenticated acceptance have not been freshly verified in this repository pass. Do not treat older version numbers elsewhere in this README as current.
- **Branch inventory:** 54 non-main branches were compared with `main`: 20 are fully behind (`ahead_by=0`) and are safe cleanup candidates; 34 are divergent with unique commits and must be preserved/reviewed. All branches and `main` report `protected: false`; no branch-protection ruleset was found. `.github/workflows` contains only `ci.yml`, not a Preview/Production deploy workflow. No branch was deleted; the detailed candidate list is in the AI Marketing Hub handoff.
- **Production safety:** no Worker deployment, D1 migration/write, R2 operation, secret access/change or Instagram publication was performed in this pass.

### Development workflow — main-first

The owner has chosen direct work on `main` to stop accumulating preview environments, temporary branches and PR clutter.

- Do not create a new feature, fix, preview or documentation branch for routine project work.
- Refresh `main` immediately before every change; make a small, scoped commit directly on `main`.
- Run `npm run check` and `npm test`; inspect the exact push-triggered CI run before starting the next change.
- Do not force-push, rewrite history, or delete branches until their heads have been compared with `main` and any unique commits have been preserved or explicitly classified as disposable.
- A green CI run is not permission to deploy Production. Production releases, D1 migrations, secret changes and Instagram publishing remain separately gated.
- Keep Staging isolated from Production. Never copy Production credentials or data into Staging.

## Production resources
- Worker: `glowrush-social`
- URL: `https://glowrush-social.hh1676443.workers.dev`
- D1 binding: `DB` → `glowrush-social-db`
- R2 binding: `MEDIA` → `glowrush-social-media`
- Cron: every minute (`* * * * *`)

## Secrets
Never commit secret values. Configure these in Cloudflare or with Wrangler:
- `MEDIA_SIGNING_KEY`
- `META_SYSTEM_USER_ACCESS_TOKEN` (publishing, reads and Insights)
- `META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN` (Facebook User Access Token with `instagram_basic` + `instagram_manage_contents`; delete only)
- `SOCIAL_ADMIN_API_KEY`
- `FETCHLAYER_API_KEY` (optional; public Instagram Trial Reel discovery through FetchLayer MCP)

PowerShell examples (run separately):
```powershell
npx wrangler secret put MEDIA_SIGNING_KEY
npx wrangler secret put META_SYSTEM_USER_ACCESS_TOKEN
npx wrangler secret put META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN
npx wrangler secret put SOCIAL_ADMIN_API_KEY
```

## FetchLayer MCP — Trial Reel discovery

The owner/admin-only `POST /admin/grid/trial-reels/sync` action calls FetchLayer's `instagram_trial_reels` MCP tool over `https://mcp.fetchlayer.dev`. It looks back 180 days for the username stored on the connected Instagram channel and uses the existing additive D1 migration `0015_fetchlayer_trial_reel_catalog.sql` to retain discovered Trial Reels in the Instagram Grid.

The Worker keeps the FetchLayer API key in the `FETCHLAYER_API_KEY` Worker Secret. It accepts only a response for the connected username and, when FetchLayer returns it, the connected numeric Instagram account ID. It validates media IDs, Instagram permalinks, reel type and public metadata before storing results. A partial scan never marks older records as no longer current. The MCP request is restricted in code to `instagram_trial_reels`; provider errors and raw response bodies are not returned or logged.

This is a read-only public-data lookup. It does not call Instagram's publishing API or change post, Trial Reel publishing, or deletion behavior. No FetchLayer secret is configured by this code change; each environment must receive its own `FETCHLAYER_API_KEY` secret through the appropriate Cloudflare Worker configuration before sync is available there. Setting a Worker Secret creates a new Worker version, so review the target environment before changing a Production secret.


## Instagram Grid display and video insights

Instagram Grid offers browser-local display settings: square grid or list layout, compact/standard/large density, caption visibility, media-type badges and a video-metrics switch. Preferences do not change Instagram content.

For visible video/Reels cards, the Worker lazily requests `GET /{ig-media-id}/insights?metric=views,likes,reposts`. Values appear along the bottom of the video tile. A metric that is unavailable remains a dash, never a fabricated zero. The endpoint accepts up to 12 IDs per request, verifies that each ID belongs to the connected Instagram account and is a video/Reel, and fetches metric batches with bounded concurrency. Meta may omit metrics because of account access, app review, media type or API availability; the UI reports that instead of inventing values.

## Deleting published Instagram media

Meta added the Instagram Media deletion operation on December 3, 2025. The operation is `DELETE /{ig_media_id}` on the Instagram Graph API with Facebook Login and the `instagram_manage_contents` permission. It is not available through the Instagram Login flow. Meta's permission review requires a demonstrated Facebook Login for Business grant and an example deletion from the business user's feed.

GlowRush Social uses `graph.facebook.com` with a dedicated `META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN` (Facebook User Access Token) for the media ownership check and DELETE call. The existing `META_SYSTEM_USER_ACCESS_TOKEN` remains responsible for server publishing, media reads and Insights; Meta's documented System User Token scope list does not include `instagram_manage_contents`. The protected Worker route `DELETE /admin/instagram/media/{ig_media_id}` is available only to owner/admin roles and requires an explicit `confirmed: true` request. Before calling Meta, it verifies that the media ID is present in the connected account's own recent media feed and that the media type is a supported feed item (`IMAGE`, `VIDEO`, or an entire `CAROUSEL_ALBUM`). Individual carousel children are not separately deletable. Stories are not exposed in the current Instagram Grid. Meta does not support deleting ad posts through this operation.

The Facebook User Access Token must have `instagram_basic` and `instagram_manage_contents` granted and must belong to the Facebook Login flow for the Page linked to the target Instagram account. Meta's documented System User Token scopes do not list `instagram_manage_contents`; do not try to add it to `META_SYSTEM_USER_ACCESS_TOKEN`. The authenticated `/admin/health` route now reports whether the dedicated token is configured, whether both permissions are granted, and whether it sees the Page/Instagram link, without returning any token value. The UI asks for confirmation and removes a tile only after Meta returns a confirmed success. A successful Instagram deletion does not delete the original uploaded asset from the GlowRush Social R2 media library; historical publishing records are retained and the action is written to the activity log.

Configure the dedicated `META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN` Worker Secret with a long-lived Facebook User Access Token obtained through the app's approved Facebook Login flow. Never paste token values into chat, GitHub or logs. If Meta refuses deletion, inspect the actual error code/subcode and the token diagnostics before changing scopes.

References:
- [Meta Graph API — IG User Media v27.0](https://developers.facebook.com/docs/graph-api/reference/shadow-ig-user/media/)
- [Meta Graph API changelog v27.0](https://developers.facebook.com/docs/graph-api/changelog/v27.0)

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

The merged Social 2.0 implementation on main includes Calendar 2.0 (month/week/day), a searchable media library, Instagram grid preview, a server-side AI caption assistant, and a separate Carousel/Stories planner. Carousel and Story plans remain planning records and are not automatically published by the existing photo/Reels scheduler. The activity log and notification inbox record supported administrative and publishing events. The owner key is identified as the owner; individually issued staff bearer keys are attributed to their own admin identities. Legacy installations using only the shared credential retain the legacy admin_api attribution.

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

Production D1 migrations 0001_publish_safety.sql through 0009_carousel_stories_publishing.sql are now applied and verified. The 2026-12-10 rollout added AI caption history, AI rate limits, and resumable Carousel publishing state. Staging remains on isolated D1/R2/AI resources, its own PUBLIC_ORIGIN, DEPLOYMENT_ENV=staging, and a one-minute Cron; it currently has no admin or Meta credentials. Configure a dedicated Instagram Professional test account and Staging-only SOCIAL_ADMIN_API_KEY, INSTAGRAM_ACCOUNT_ID, and META_SYSTEM_USER_ACCESS_TOKEN before running Staging integration tests. Telegram delivery also requires its own optional Staging secrets.

CI remains verification-only: it does not deploy Workers or apply D1 migrations. The 2026-12-09 Production deployment was performed explicitly after backup/export, schema review and successful CI. Keep the existing Production secrets and Cron intact during future releases; do not publish test content as part of smoke testing.


Initial Social 2.0 rollout verification (2026-12-10): application merge commit 1abac56161dbb5cf8127e0c35de419c5d14f058b9ac5423256810c20a2e02e7a passed GitHub Actions #535; documentation merge commit 02d4df04272d1eab69979b41df21857bbf4b2884484f9f28f7e9a4dfa7ebf041 passed run #537. The initial Social 2.0 application build was deployed to Production Worker version #30 before subsequent UI and reconciliation patches.

## Carousel & Stories publishing

The Carousel & Stories planner can convert a saved plan exactly once into the common Instagram content workflow. A converted plan is linked to its social_posts record, so it cannot be converted or edited a second time from the planner. Editors create approval drafts; only owners and admins can trigger immediate publication. A scheduled plan is transferred to the existing Cron publisher after conversion.

Carousel publishing creates one child media container per slide, preserves the chosen order, waits for each child to finish, then creates and publishes a CAROUSEL parent container. The current planner limit is 2–10 items and accepts JPEG images plus MP4/QuickTime videos. Child container IDs are persisted in social_post_targets.publish_media_state_json, so a later attempt resumes completed work rather than creating every child again.

Story publishing creates a STORIES media container for the selected image or video and uses the same guarded media_publish step. Meta's Story read edge is used only for manual reconciliation; that edge is read-only. An expired or unavailable Story is not treated as proof that publishing failed.

The existing safety invariant applies to all formats: the target is moved to publish_unknown before the media_publish network request. An ambiguous response blocks automatic republishing and requires manual reconciliation. A 202 processing response is resumable because container IDs remain stored.

Migration 0009_carousel_stories_publishing.sql is additive and mirrored byte-for-byte in db/staging-migrations. It adds resumable multi-container state and the unique planner-to-post link. It is applied to both Production and isolated Staging D1. The Production and Staging databases remain separate.


Story caption note: Meta's Instagram Platform changelog dated 20 October 2026 states that a caption set when creating a Story container now appears on the published Story. GlowRush sends the planner caption for Stories. The Worker also returns Meta's non-blocking `config_issue` field when present so the dashboard can call it out for manual inspection.

### Staging verification update — 2026-12-10
- Staging Worker version #10 (842e2323-f72b-403c-870a-4f72294648a9) is active at 100% on glowrush-social-staging.
- Staging is bound to its own D1 (glowrush-social-staging-db), R2 (glowrush-social-staging-media), Workers AI, Staging PUBLIC_ORIGIN, and DEPLOYMENT_ENV=staging. Its Cron schedule is */1 * * * * and scheduled invocations complete successfully.
- Staging D1 records migrations 0001–0009. Its Social 2.0 schema and Carousel publishing column are present.
- Workers Observability showed successful HTTP 200 requests for the dashboard root and PWA shell assets. The sampled 24-hour Staging audit found zero Worker outcome failures and zero HTTP 4xx/5xx events.
- No Staging Instagram account ID, Meta access token, or admin API key is configured. Authenticated admin and Meta integration tests remain pending. Use only dedicated Staging credentials; never copy Production secrets.

### Production Social 2.0 rollout — 2026-12-10
- A current D1 SQL export completed before the new migrations. Its Time Travel bookmark is 0000002d-00000000-0000513d-ca0830ce991e6816689216f80496e274.
- Production D1 migrations 0007_ai_caption_variants.sql, 0008_ai_request_limits.sql and 0009_carousel_stories_publishing.sql were applied in ordered batches and recorded in d1_migrations. Required tables, indexes and publish_media_state_json were verified.
- Production Worker version #30 (98399e09-824e-488d-87ea-5f9d54a4de75) is serving 100% traffic. It was uploaded from the merged main application modules while preserving the existing Production DB/R2/AI bindings and secret bindings.
- The dashboard root returned HTTP 200 and contains the Social 2.0 workspaces. Existing Production row counts were unchanged by the migration checks: 1 channel, 2 media assets, 0 posts, 0 targets and 0 planner items. No test content was published.
- A read-only GET /health check returned HTTP 502 after Meta Graph API responded with code 200, subcode 5258005, “API access blocked”. The Worker reports the Instagram account ID, Meta token and admin key as configured, but Meta has not verified account/API access. Publishing and live insights are not yet cleared for testing.
- Check the Meta App Dashboard, developer account notices and account/business quality restrictions. Meta's public error guide classifies Graph API codes 200–299 as permission/access errors; the exact 5258005 cause was not identified by this health response alone.


### Production reconciliation patch — 2026-12-10

- PR #12 fixed an over-escaped digit regular expression in the `POST /admin/posts/:id/reconcile` handler. Real numeric Instagram media IDs were previously rejected as `invalid_media_id`.
- The Worker now calls the shared `isValidInstagramMediaId()` validator. Tests cover valid 5–30 digit IDs, non-numeric values, empty input, and both length boundaries. The route is also asserted to use the validator.
- PR check #561 and post-merge main check #562 passed both `npm run check` and `npm test`.
- Production Worker version #33 (`f9a0f225-9b2f-4d84-b880-66065c305edd`) is deployed at 100%. The Production AI, D1, R2, and three secret bindings remain present; the Cron schedule remains `* * * * *`.
- This code-only patch did not apply migrations, write D1/R2 data, change secrets, or publish to Instagram.
- Live end-to-end reconciliation was not exercised because there was no existing `publish_unknown` record to use without creating a real Instagram publishing attempt. The manual confirmation validator is covered by CI.
