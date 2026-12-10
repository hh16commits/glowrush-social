# GlowRush Social 2.0 — Full Audit

Review date: 2026-12-10 (UTC+5)  
Repository: [hh16commits/glowrush-social](https://github.com/hh16commits/glowrush-social)  
Reviewed branch: `main`  
Reviewed commit: `f75ad3d475db92007d2b00eb833278f3846706322265e71822c3bf176f697e63`

## Executive result

The Social 2.0 application code and database migrations are merged to `main`; the latest Production Worker deployment is active at 100% traffic; Production and Staging each record all nine applicable migrations; and the main-branch automated suite passes.

**The project is not yet fully acceptance-tested.** The remaining blockers are operational rather than a known failing CI check: Production owner authentication has not been confirmed in the browser, the latest Analytics fix needs a real dashboard verification, Staging still needs dedicated Meta/admin test credentials, and the publishing formats/reconciliation flow have not been exercised end-to-end with a dedicated test account.

No Production database or media writes, secret reads/changes, migrations, or Instagram publishing were performed during this audit.

## 1. Repository and CI

- Latest `main` commit: `f75ad3d475db92007d2b00eb833278f3846706322265e71822c3bf176f697e63`.
- PR #16 merged: account-level Insights metric-type correction.
- PR #17 merged: account-level range requests now use `period=day` with `metric_type=total_value`.
- PR CI #594 and post-merge CI #595 both passed.
- CI runs `npm run check` and `npm test`; it is verification-only and does not deploy Workers or apply migrations.
- The repository currently has 16 test files and 157 declared `test()` cases. Coverage includes publishing safety, Instagram account scoping, video validation, media library, calendar, planner, AI caption/translation, Growth Hub roles, notifications, analytics and Meta error normalization.
- The current workflow is unit/static verification. It does not provide authenticated browser E2E coverage against Production or Staging.

## 2. Production deployment and database — read-only verification

Cloudflare API verification at 2026-12-10 16:49 UTC confirmed:

- Worker `glowrush-social`, version #37, is the active 100% deployment.
- Version ID: `7dcdec4d-fe4b-4115-b044-09810fccda1d`.
- Deployment ID: `f001054f-e0bf-47ae-ad5b-572d03568256`.
- The existing AI, D1 and R2 bindings are present in the deployed Worker architecture; the existing every-minute Cron remains configured.
- Production D1 records migrations `0001_publish_safety.sql` through `0009_carousel_stories_publishing.sql` in order.

Current Production row counts from read-only SQL:

| Table | Rows |
|---|---:|
| `social_channels` | 1 |
| `social_media` | 2 |
| `social_posts` | 0 |
| `social_post_targets` | 0 |
| `social_planner_items` | 0 |
| `social_ai_caption_variants` | 0 |
| `social_notifications` | 0 |
| `social_publish_attempts` | 0 |
| `social_admin_users` | 0 |

The zero counts for posts, targets and planner items mean there is no safe existing Production post fixture for testing publication recovery. Do not create a real Instagram post merely to manufacture a test record.

## 3. Staging and migration parity

Cloudflare confirms Staging Worker version #10 is active at 100% traffic and is attached to its own Staging D1 and R2 resources. Staging D1 records:

- `0001_staging_baseline.sql`
- `0002_media_library.sql`
- `0003_carousel_stories_planner.sql`
- `0004_activity_notifications.sql`
- `0005_analytics_snapshots.sql`
- `0006_growth_workspace.sql`
- `0007_ai_caption_variants.sql`
- `0008_ai_request_limits.sql`
- `0009_carousel_stories_publishing.sql`

The production and staging migration files `0002` through `0009` have matching Git blob SHAs, confirming byte-identical mirrored migrations. The initial schema files intentionally differ: Production uses `0001_publish_safety.sql`, while Staging uses its isolated `0001_staging_baseline.sql`.

The Staging Worker is behind the latest Production code deployment. Its deployed version #10 predates PR #16/#17. It should receive a controlled Staging code update before the final Meta integration acceptance pass, while preserving its separate bindings and secrets.

Previously recorded release notes state that Staging has no dedicated admin/Meta test credentials. This audit did not read or change any secret values.

## 4. Feature implementation inventory

| Area | Code / schema status | Acceptance status |
|---|---|---|
| Studio dashboard and PWA | Implemented | Browser walkthrough exists; authenticated acceptance incomplete |
| Content calendar | Month/week/day and Asia/Tashkent behavior implemented | Automated tests pass |
| Media Library | D1/R2-backed folders, tags, favorites and deletion checks implemented | Automated tests pass; live authenticated workflow pending |
| Instagram Grid Preview | Current/planned views and scheduled ordering implemented | Automated tests pass; account-backed verification pending |
| Feed publishing | Shared publisher path implemented | No new live test post |
| Reels publishing | Multipart upload, resumable container and guarded publish path implemented | Server validates container signature, not full codec/duration/dimension profile |
| Carousel publishing | Migration #9 and resumable child/parent container state implemented | No dedicated live test publication |
| Story publishing | Story container path and reconciliation support implemented | No dedicated live test publication |
| Publish safety | Conditional lease and pre-request `publish_unknown` state implemented | No live ambiguous-result fixture |
| Manual reconciliation | Candidate lookup and revalidation implemented; numeric media ID validation fixed in PR #12 | No live reconciliation session |
| AI captions and translation | Server-side prompts, language/format controls and saved variants implemented | Live Workers AI inference still needs acceptance verification |
| Analytics | Account summary, previous-period comparison, daily Reach trend and media insights implemented | PR #17 CI passed; actual Production 7/30/90 values still need verification |
| Activity and notifications | Implemented | Automated tests pass |
| Growth Hub | Team roles, approvals, campaigns, manual competitor notes, hashtag library, schedule insights and content recycling implemented | Role matrix covered by tests; authenticated UI acceptance pending |
| Telegram notifications | Optional integration implemented | Requires separate Telegram secrets and test send |
| Facebook / Threads | Readiness/integration status only | Automated publishing is not implemented |

## 5. Analytics findings

PR #17 addresses the latest confirmed failure mode:

- Range totals use `period=day`, `metric_type=total_value`, and explicit `since/until`.
- The same parameter combination is used for the previous comparison period and supplemental profile metrics.
- Daily account time-series remains restricted to Reach with `metric_type=time_series`.
- Regression tests inspect the final serialized Graph API URL and reject the unsupported `total_over_range` path.

Meta's current [IG User Insights v27.0 reference](https://developers.facebook.com/docs/graph-api/reference/shadow-ig-user/insights) documents the metric, period, since and until parameters. The application-specific `metric_type` behavior is additionally guarded by the regression tests and the recorded Meta error evidence.

**Still required:** open the Production dashboard, hard-refresh, then verify 7-, 30- and 90-day ranges. Confirm summary cards and previous-period comparisons. A successful public `/health` call only confirms account/profile and publishing-limit access; it is not an Analytics smoke test.

The dashboard should continue to show only actual daily series returned by Meta. Do not fabricate daily Views, Engagement or unique Reach by splitting a range total or summing unique-account values.

## 6. Security and operational risks

1. **Owner key remains unverified.** Production has zero staff-key rows. Owner authentication depends on the exact Production `SOCIAL_ADMIN_API_KEY` (or legacy `SOCIAL_ADMIN_TOKEN`). Preview credentials and the Meta token are not substitutes. Never paste the key into GitHub or chat.
2. **Staging integration is not ready.** Use a dedicated Instagram Professional test account with Staging-only `INSTAGRAM_ACCOUNT_ID`, `META_SYSTEM_USER_ACCESS_TOKEN` and `SOCIAL_ADMIN_API_KEY`. Never copy Production credentials into Staging.
3. **Production has no test posts.** Do not test Feed/Reels/Carousel/Story publishing against the live brand account without explicit review and approval of the exact media, caption and target.
4. **`publish_unknown` is intentionally conservative.** A missing candidate in the latest-50-media lookup is not proof that a post failed; older posts may be outside that window.
5. **Video validation is limited.** The Worker checks the MP4/MOV container signature and multipart sizes, but does not decode the complete file or authoritatively validate codecs, frame rate, duration, dimensions or rotation.
6. **Public repository.** The repository is public and the main branch currently has no branch-protection rule. No secret values were found or inspected as part of this audit. Keep credentials out of source and consider requiring PR review plus passing CI for future main changes.
7. **Health endpoint scope.** The public `/health` response reports configuration booleans and Instagram account identity. It does not return secret values, but the response is more informative than a minimal liveness endpoint; review whether all operational fields need to remain public.

## 7. Remaining acceptance checklist

### Required from the owner
- [ ] Sign in to Production using the exact Production owner key entered locally in the browser; do not share it in chat.
- [ ] Confirm the owner session and inspect Team, Approvals, Media Library, Calendar, Analytics and Growth Hub.
- [ ] Configure a separate Staging Instagram Professional test account and Staging-only credentials.
- [ ] Approve any planned test publication only after reviewing target, media and caption.

### Required engineering follow-up
- [ ] Update Staging Worker code from current `main` while retaining isolated Staging D1/R2/AI and secret bindings.
- [ ] Run authenticated Staging smoke tests for team roles, approvals, media upload, planner conversion, analytics, AI inference and Telegram (if configured).
- [ ] Exercise Feed, Reels, Carousel and Story publishing against the dedicated Staging account.
- [ ] Exercise a controlled ambiguous publish outcome and confirm the manual reconciliation path without retrying an uncertain publication.
- [ ] Verify Production Analytics 7/30/90 after PR #17 and record the actual results.
- [ ] Add browser-level E2E coverage for critical authenticated flows before calling the release fully accepted.

## 8. Actions deliberately not performed

- No secret values were read, printed, rotated, created or modified.
- No Production D1 or R2 writes, migrations, exports or deletes were performed during this audit.
- No Worker deployment was initiated by this audit.
- No Instagram Feed, Reel, Carousel or Story was published.
- No existing Production content was created, edited or deleted.


## Post-audit code correction — PR #19

After the audit, PR #19 corrected the previous-period analytics window to honor Meta's exclusive `until` timestamp semantics. The previous window now ends exactly at the current window's start and has the same exact duration. PR CI #600 and post-merge main CI #602 both passed.

This correction is merged in `main` at `668a106d0a29e9e3756f00f84112ed27e08073f9652dcbb12a1e5a05bb6e059e`. It has not yet been deployed to Production; the active Production Worker remains version #37. A Production deployment requires a separate explicit release decision after the remaining acceptance checks.


## Staging code deployment — current main — 2026-12-10 17:01 UTC

- Main push CI #604 completed successfully; `npm run check` and `npm test` both passed.
- Staging Worker `glowrush-social-staging` was updated from main commit `c88a1efa9099926f8ff45d8a38f5a60478f80a0a1fbbf89b3a77d7cab9c874ff`.
- Uploaded Worker version #11: `0671e7f7-66e7-4a9d-9109-f4b4457d6caf`.
- Staging deployment `5a615a76-5045-427b-ae35-3cc7985aa09a` is active at 100% traffic.
- The upload included the complete Worker module graph from main: `worker.js`, `video-validation.js`, `meta-api-error.js`, `publishing-engine.js`, `dashboard-ui.js`, `caption-assistant.js` and `growth-workspace.js`.
- Post-deploy Cloudflare API verification confirms the active deployment references version #11 and retains the dedicated Staging D1, Staging R2, AI binding, `DEPLOYMENT_ENV=staging`, Staging public origin, one-minute Cron and observability settings. Production resources were not referenced or changed.
- The upload explicitly requested preservation of any existing `secret_text` bindings. The post-deploy settings response lists only the five non-secret bindings; no secret values were read. Dedicated Meta/admin test credentials remain unconfigured.
- A direct external HTTP smoke request to the Staging `/health` endpoint could not be completed in this pass because the available browser fetch returned an access error. Therefore this is a verified Cloudflare deployment/configuration, **not** a verified authenticated application acceptance test.
- No D1 migrations or writes, R2 writes, Instagram publications, or Production changes were performed.

### Remaining acceptance gates after Staging deployment

- [ ] Configure Staging-only `INSTAGRAM_ACCOUNT_ID`, `META_SYSTEM_USER_ACCESS_TOKEN` and `SOCIAL_ADMIN_API_KEY` for a dedicated Instagram Professional test account.
- [ ] Verify Staging `/health` and owner/admin login in a browser.
- [ ] Run authenticated Staging smoke tests for roles/approvals, media upload, planner conversion, analytics and AI inference.
- [ ] Exercise Feed, Reels, Carousel and Story against the dedicated test account.
- [ ] Exercise controlled `publish_unknown` reconciliation without retrying an uncertain publication.
- [ ] Verify Production Analytics 7/30/90 and Production owner login separately; no Production deployment was made.

---

## Follow-up audit — 2026-12-10 23:36 UTC+5

Reviewed current `main` after PR #23 and Production Worker version #40 rollout.

### Current repository and CI state

- Main commit: `f049d1e4d6513f0824e24cfb0f4f9710ab7ab05343e0151c95c9f5c91860f3b6`.
- Main push CI run #625 completed successfully.
- PR #24 adds inline CSS structure validation to the existing dashboard script parser. CI run #637 completed successfully after the latest publisher recovery regression-test update (`npm run check` and `npm test`).
- PR #24 is still a draft and has not been merged.
- The validation checks CSS brace balance while respecting comments, quoted strings and escapes. It does not replace a real browser layout test.

### Confirmed code-review observations

- Dashboard rendering uses DOM APIs and `textContent`; a source scan found no `innerHTML`, `insertAdjacentHTML`, `eval()`, `new Function()` or `document.write()` sinks in `dashboard-ui.js`. This is a positive source-level observation, not a complete XSS assessment.
- All `/admin/*` routes pass through `requireAdmin()` and role authorization before route dispatch. The owner key is compared using SHA-256 digests and a constant-time byte comparison; staff keys are stored as SHA-256 hashes.
- The public `/health` route performs live Meta account/profile and publishing-limit reads. It is not an authenticated dashboard acceptance test and can fail independently of application rendering.
- `/media/{uuid}` is intentionally readable without admin authentication so Meta can fetch media during publishing. Treat media UUIDs as public-access identifiers; do not store confidential assets in this media library.
- Staging configuration has separate D1/R2 resources and a staging account-ID guard. The staging Cron is configured every minute; this is distinct from the older baseline note that described no Cron trigger and should be treated as a documentation/configuration discrepancy.
- Video validation confirms the MP4/MOV container signature and multipart byte sizes, not full codec, duration, resolution, frame-rate or rotation compatibility.

### Acceptance blockers still open

1. Owner login in Production has not been verified in an authenticated browser session. Do not request or paste the owner key into chat; enter it locally in the dashboard.
2. Staging does not have dedicated admin and Meta test credentials. Do not copy Production credentials into Staging.
3. Analytics periods and metric cards have not been fully verified against live Instagram Insights in the browser.
4. Feed/Reel, Carousel, Story publishing and manual `publish_unknown` reconciliation still require a dedicated test account and controlled end-to-end acceptance.
5. Browser-based responsive, keyboard, touch and visual regression tests are not part of the current CI workflow.
6. No full media codec validation is implemented; UI copy must not imply that container-signature validation guarantees Instagram compatibility.

### Safety

- Production Worker version #40 remains the deployed version recorded for this audit cycle; no deployment was performed by this follow-up.
- No D1 data, R2 objects, secret values, Meta account settings or Instagram posts were changed.
- PR #24 is a CI-hardening slice only, not a declaration that the full application has passed acceptance.

### Media upload reliability follow-up — 2026-12-10

A source-level failure-path review found that R2 writes and D1 media registration were separate operations. If D1 registration failed after an R2 upload succeeded, an unreferenced R2 object or multipart upload could remain.

The audit branch now adds best-effort compensation:
- Abort a newly created multipart upload if its D1 session row cannot be created.
- Delete a completed video object if its media-library row cannot be registered; remove its session rows only after the object deletion succeeds.
- Delete a JPEG object if its media-library row cannot be registered.
- During stale multipart cleanup, check whether a matching media-library row exists; delete the R2 object only when it is not registered, then remove stale session metadata.

Regression coverage was added to `tests/media-library.test.js`. CI run #630 passed after these changes. Cleanup is deliberately best-effort: a simultaneous R2 or D1 outage can still require operational review. No Production resources or data were changed.

### Publishing state consistency follow-up — 2026-12-10

A race review of the shared publisher found that a successful Meta response was followed by a conditional target update, but the code did not verify that the update actually changed exactly one row before marking the parent post as published. If the publishing lease/state changed concurrently, the parent row could be marked published while its target row had not accepted the same transition.

The audit branch now checks the compare-and-set result for the target transition (publish_unknown + the same lock token + no existing external ID) and refuses to update the parent post unless exactly one target row was updated. A regression test covers the ordering and ownership guard. This is a source-level race hardening; live Instagram publishing has not been exercised.


### Multipart upload concurrency finding — 2026-12-10

A further source review found that multipart upload completion, user abort and stale-session cleanup do not claim an explicit session state before performing R2 operations. The D1 schema currently has no lifecycle state or lease on `social_upload_sessions`.

The highest-impact interleaving is:
1. `completeVideoUpload()` completes the R2 multipart object.
2. Before it inserts the matching `social_media` row, scheduled `cleanupStaleUploads()` processes the same session (possible when an old upload is being resumed).
3. Cleanup sees no registered media row and deletes the R2 object.
4. Completion can then insert a D1 media row whose R2 object has already been removed.

The same missing claim/lock also allows abort and completion requests to race. This is a confirmed source-level concurrency gap; it has not been reproduced against live R2/D1 resources.

No quick code-only patch was made because a reliable fix needs an explicit upload-session lifecycle/lease and coordinated transitions for part upload, complete, abort and stale cleanup. That requires a new additive schema migration mirrored between Production and Staging, plus concurrency regression tests. The current PR explicitly avoids adding or applying migrations, so this remains an acceptance blocker rather than being hidden behind a fragile timestamp workaround.

### Published-parent recovery follow-up — 2026-12-10

The publisher retry path now repairs the parent `social_posts` row when the target already has a published status or external Instagram ID. This covers a Worker interruption after the target transition but before the parent transition. A regression test checks that recovery occurs before the `alreadyPublished` response. CI run #637 passed on the resulting PR head.


### Publisher stale-failure ownership follow-up — 2026-12-11

A source review found that the publisher's pre-publish error handler conditionally changed the target row using its lock token, but then unconditionally changed the parent post to `failed`. If the original five-minute lease expired and a newer attempt acquired the target, the older attempt could therefore overwrite the parent status even though it no longer owned the target.

The audit branch now:
- Requires the same lock token and `status='publishing'` for the target failure transition.
- Checks that the target compare-and-set changed exactly one row; otherwise it returns `publish_lock_lost` and does not mark the parent failed.
- Updates the parent to `failed` only when a failed target exists and no target for that post is currently `publishing`, `published` or `publish_unknown`. The guard is part of the SQL statement so it is evaluated atomically with the parent update.
- Adds a regression test for stale publisher failures.

This is source-level hardening; it has not been exercised against a live Meta account. The multipart upload lifecycle race remains open and still requires an additive mirrored migration plus concurrency tests. No Production deployment, D1/R2 writes, credentials, Cron changes or Instagram posts were made.
