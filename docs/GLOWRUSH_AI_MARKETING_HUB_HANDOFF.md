# GlowRush AI Marketing Hub — обязательная точка продолжения

> **Цель файла:** новый чат должен продолжить проект с текущего состояния, а не начинать discovery заново.  
> **Дата:** 2026-12-12 (UTC+5)  
> **Repo:** `hh16commits/glowrush-social`  
> **Документационный PR:** [PR #34](https://github.com/hh16commits/glowrush-social/pull/34)

## 1. Читать в таком порядке

1. **Этот файл** — контекст, утверждённые решения и следующая задача.
2. [Stage 0 Audit](GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md) — фактический аудит Social и приватного Shop repo, order/refund API gaps, attribution gaps, CI blocker and PR sequence.
3. [Architecture v1.0](GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md) — целевая архитектура, модули, data flows, privacy, attribution, technical boundaries.
4. [Implementation Plan](GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md) — этапы, приоритеты, workstreams, Definition of Done и PR sequence.
5. [Discovery Plan](GLOWRUSH_AI_MARKETING_HUB_PLAN.md) — исторический discovery и исходный аудит. Его старые вопросы A/B/C и незакрытые формулировки заменены согласованными решениями ниже и в Architecture v1.0.

## 2. Проектная цель — уже определена

Строим **полноценный GlowRush AI Marketing Hub внутри существующего GlowRush Social**. Не начинаем заново с выбора «Content Studio или Marketing Hub».

Главный бизнес-результат:
- выполненные/доставленные заказы;
- чистая выручка;
- конверсия.

Reach, views, followers и engagement — вспомогательные показатели, которые помогают объяснить путь к продаже, но не заменяют продажи.

## 3. Уже подтверждено владельцем — не переспрашивать

- [x] **D1 — Sales-first:** система должна помогать увеличивать реальные заказы и выручку, не оптимизировать vanity metrics как конечную цель.
- [x] **D2 — E-commerce read-only:** подключить каталог и коммерческие данные магазина на чтение. AI/Marketing Hub не меняет заказы, цены, скидки, остатки и каталог. Персональные данные покупателей не передавать в AI.
- [x] **D3 — Sales definition:** главным объёмом продаж считать выполненные/доставленные заказы. Чистую выручку считать с учётом фактических возвратов, если shop API предоставляет их суммы. Созданные/подтверждённые/отменённые/возвращённые заказы анализировать отдельно.
- [x] **D4 — Attribution:** учитывать UTM, первый источник, последний непрямой источник и промокоды. Для основного канального отчёта использовать last non-direct при наличии надёжных данных. First touch и promo influence показывать отдельно. Unknown не приписывать Instagram. Один заказ и его выручку учитывать только один раз.

Владелец попросил работать содержательно и без бесконечного обсуждения мелочей. Сначала провести аудит и подготовить конкретные варианты, а уточнения задавать только там, где они реально влияют на архитектуру/бизнес.

## 4. Целевая архитектура

Шесть областей:
1. Brand Intelligence — source-backed facts, brand rules, product knowledge.
2. AI Strategist — стратегия, аудитории, воронка, приоритеты и проверяемые гипотезы.
3. Content Studio — captions, ideas, Reels, Stories, carousel, localization, repurpose.
4. Campaign Manager — campaign briefs, calendar, offers, budget plan, KPI, approvals.
5. AI Analytics — Instagram/social + orders/revenue + attribution and data quality.
6. Creative Director — visual direction, storyboards, shot lists, voiceover and prompts.

Переиспользовать текущий dashboard, Growth Hub, Worker, D1, R2, Workers AI, calendar, Media Library, approvals, existing campaign and analytics modules. Не строить дублирующее приложение.

## 5. Что уже есть в коде — cross-repository snapshot

### GlowRush Social

Audited Stage 0 baseline:
`3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e` (2026-12-12). Latest verified Social `main` after Production #55: `0061eba7f89339e478489a23b0ce0ad6b1982394a3d23e1540fcc7085502a36d`.

Already implemented:
- Caption Assistant: Feed/Reels/Story; RU/UZ Latin/EN; styles, CTA, hashtags, Story overlay, translation, saved variants/favorites.
- Content Ideas with structured JSON normalization.
- Growth Hub campaign records, competitor notes, hashtag library, schedule insights, content recycling, roles and approvals.
- Instagram Insights/social analytics and daily snapshots.
- Dashboard, planner/calendar, Media Library and guarded publishing workflow.
- Cloudflare Worker + D1 + R2 + Workers AI; isolated Staging configuration.
- Main includes migrations `0001`–`0012` under `db/migrations`.

Social already has **catalog-only** integration:
- `GET https://glowrush.uz/api/products/by-ids?ids=...&locale=...`
- `GET https://glowrush.uz/api/search/suggest?q=...&locale=...`

The existing catalog connector does not provide order, payment, refund, UTM or revenue data.

### GlowRush e-commerce shop

The actual shop repo has been found and inspected:
- Repo: `hh16commits/glowrush-app` (private, accessible in the connected GitHub account).
- Stage 0 baseline: `db28af996e962e917b7a947519856a2dd2b7b861` (2026-12-06). Latest verified Shop `main` after PR #17: `e20d94645e096d581411aec4d738a60926415e3e` (2026-12-12).
- Source architecture: Next.js 15 App Router, TypeScript, Prisma/PostgreSQL, server-side order/business services.

Already present in shop source:
- Orders, order items and status history.
- Payments and delivery timestamps.
- Partial refund / refund-item entities.
- Finance ledger with idempotent `SALE_RECEIPT` / `SALE_REFUND` records.
- Coupon code / coupon redemption data.
- UZS/USD currency values stored as integer minor units.
- Product catalogue API already consumed by Social.

Not present in the audited shop API/schema:
- a dedicated machine-to-machine read-only orders/refunds export endpoint;
- UTM / first-touch / last non-direct / referrer persistence in checkout or Order schema.

Important restrictions:
- `GET /api/orders/[number]` requires a buyer order token and returns customer name/address and other sensitive order details. Do not reuse it.
- Admin order-read services are staff-session/permission based and return PII. Do not expose them as-is.
- CouponRedemption contains customerPhone; only safe promo dimensions may cross the integration boundary.
- Historical orders with no stored attribution must remain unknown; do not reconstruct made-up UTM.

### Attribution privacy prerequisite

The shop currently has signed staff/customer authentication cookies, but no cookie-consent manager or marketing-consent banner was found in the inspected source. The legal page displays a draft warning and README says legal pages require lawyer review. Do not reuse auth cookies for attribution or introduce advertising pixels in the UTM PR. Read Stage 0 Audit section 5.4 before designing first-party attribution persistence, consent choices and retention.

### Current CI gate in Shop

Latest inspected Shop main workflow:
- Run #185 / ID `47629887917` on 2026-12-06.
- 85 tests: 68 passed, 16 failed, 1 skipped.
- Failure step: `Run tests`; TypeScript and Cloudflare build steps were skipped.
- Repeated stack points to `lockDefaultSalesCurrency()` in `src/server/services/finance.service.ts`: PostgreSQL `pg_advisory_xact_lock(...)` returns `void`, but the current call uses Prisma `$queryRaw`, which cannot deserialize that result.
- The failing integration scenarios include payment/finance and order/refund/concurrency flows.

This is a CI/test finding, not proof that Production is currently failing. Fix it in a small isolated Shop PR before depending on the payment/refund lifecycle for Marketing Hub exports.

For field-level evidence and details, read [Stage 0 Audit](GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md).

## 6. Current GitHub documentation state

PR #34:
- URL: https://github.com/hh16commits/glowrush-social/pull/34
- Branch: `docs/ai-marketing-hub-discovery`
- Base: `main`
- Documentation-only planning, architecture and Stage 0 audit.
- The PR must remain separate from application code and shop code changes.
- At this handoff refresh, Social `main` HEAD is `0061eba7f89339e478489a23b0ce0ad6b1982394a3d23e1540fcc7085502a36d`; Shop `main` HEAD is `e20d94645e096d581411aec4d738a60926415e3e`. Refresh both before every code PR.

Documentation files in the branch:
- `docs/GLOWRUSH_AI_MARKETING_HUB_PLAN.md`
- `docs/GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md`
- `docs/GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md`
- `docs/GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md`
- `docs/GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md`

Do not assume PR #34 has been merged. Check its live state.

Last verified before this handoff refresh (2026-12-12 11:50 UTC):
- PR #34 was open, mergeable, not merged; 26 commits and 5 changed documentation files.
- GitHub Actions run #48934112079 (run #769) completed successfully for exact head `fc3302c23425033ebe653da0a0422e70d997fc51837ca522c0808c0fc51bf329`.
- That green result applies only to the listed head. Any further documentation commit creates a new head and requires a fresh CI check.

## 7. Current execution state — Shop PR A completed; attribution is next

**Stage 0 audit is complete.** Do not ask the owner to reselect A/B/C or repeat decisions D1–D4.

### Shop PR A — Finance advisory-lock fix completed

- Repository: `hh16commits/glowrush-app` (private).
- PR: [#17 — fix: preserve Finance advisory locks with Prisma raw queries](https://github.com/hh16commits/glowrush-app/pull/17).
- Merged into Shop `main`; resulting commit: `e20d94645e096d581411aec4d738a60926415e3e`.
- Files changed: `src/server/services/finance.service.ts` and `tests/integration.test.ts`; no schema migration.
- The helper `lockFinanceKey()` preserves transaction-scoped advisory locks while projecting a scalar integer to Prisma. Both default-sales and historical-suspense lock paths use it.
- Concurrency/idempotency regression coverage was added for simultaneous payment confirmations and historical refund fallback/replay.

### Final CI and Preview status — 2026-12-12

- [Shop CI run #48969937608](https://github.com/hh16commits/glowrush-app/actions/runs/48969937608) on exact Shop `main` commit `e20d94645e096d581411aec4d738a60926415e3e`: **success**.
- PostgreSQL integration suite: **86 passed, 0 failed, 1 skipped**.
- Customer-auth HTTP tests: **1 passed, 0 failed**.
- TypeScript check: passed.
- Cloudflare Workers build: passed.
- [Shop Preview Deploy run #48969937561](https://github.com/hh16commits/glowrush-app/actions/runs/48969937561): **success**.
- This confirms CI and Preview deployment only; it does not authorize or claim a Production deployment.

PR A is complete. Do not repeat the advisory-lock fix unless new evidence appears.

### Next stage after PR A completion — Shop attribution PR B

The latest Shop source was re-audited on `main` `e20d94645e096d581411aec4d738a60926415e3e`:
- `CheckoutForm.tsx` sends items, coupon, loyalty redemption, locale, note, customer and delivery address; it does not send UTM or referrer fields.
- `createOrderSchema` has no attribution contract.
- `Order` has no first-touch, last-non-direct or referrer fields.
- `gr_staff` and `gr_customer` are authentication-only signed cookies (`HttpOnly`, `SameSite=Strict`); do not repurpose them.
- Legal privacy/terms/offer pages still show `legal.draft`; no marketing consent manager was found.

Before implementing persistence, resolve the privacy and retention contract. Recommended safe direction: no attribution persistence until an explicit, purpose-specific marketing analytics choice is presented; no ad pixels; no customer PII; no use of authentication cookies. Attribution window and expiry must be explicit, testable product decisions, not silently invented constants. Legal copy requires review before being represented as final.

After the privacy contract is approved:
1. Shop PR B: first-touch and last non-direct capture, direct revisit preservation, bounded expiry, server-validated/signed minimized context, checkout retry/idempotency tests.
2. Shop PR C: dedicated GET-only, PII-minimized order/payment/refund/Finance export with reliable event cursor semantics.
3. Social connector: allowlisted server-side Worker integration and idempotent redacted sync.
4. Deterministic sales analytics, then AI Analytics/Strategist.

No Production deploy, migration, live data extraction or Instagram publishing is authorized by this documentation update.
## 8. Absolute safety boundaries

- No Production deploy or migration.
- No Production secret reads, printing, rotation or copying into Staging.
- No customer PII in AI inputs, test fixtures, normal logs or documentation.
- No writing to shop orders, catalog, prices, discounts or stock.
- No Instagram publish, Story/Reel/Feed test publication or changes to existing scheduled content without explicit separate permission.
- No Meta Ads launch or budget changes.
- No destructive DB/R2 operations.
- Use feature branches, PR review and passing CI.
- Treat current Production/Staging state as unverified until checked live for the next task.

## 9. Ready-to-use message for the next chat

```text
Продолжаем GlowRush AI Marketing Hub. Не начинай с нуля.

Прочитай:
1) docs/GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md
2) docs/GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md
3) docs/GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md
4) docs/GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md
5) docs/GLOWRUSH_AI_MARKETING_HUB_PLAN.md

Stage 0 завершён. Сейчас уже открыт Shop PR #17:
https://github.com/hh16commits/glowrush-app/pull/17

Проверь актуальный PR HEAD и CI:
- Run #48933707061 проверяет промежуточный commit;
- Run #48933797241 проверяет последний HEAD с конкурентным тестом исторических возвратов.
Не считай работу готовой, пока CI последнего HEAD не пройдёт PostgreSQL tests, auth HTTP tests, TypeScript и Cloudflare build.

Если CI падает — изучи логи, исправь root cause в той же ветке и повтори проверки. Не вливай автоматически в main.

После зелёного PR A переходи к Shop PR B: first-touch / last non-direct attribution. Перед кодированием учитывай, что consent manager отсутствует, auth cookies нельзя переиспользовать для маркетинга, а legal policy pages пока draft. Затем PR C — отдельный PII-free read-only export API. Только после него подключай Social.

Не меняй Production/Preview, не запускай миграции и не публикуй в Instagram без отдельного разрешения.
```


---

## 10. Latest continuation addendum — 2026-12-12 12:xx UTC

This addendum supersedes older release/PR status above where dates or hashes differ.

### Current Social release

- Social main after PR #47: `2ba066aebc68a0ac9d94bec837562027d421d037ac5b4babb5811096cfad6063`.
- PR #46 scopes local Instagram Grid queue records to the connected Instagram target.
- PR #47 resolves the Instagram channel by the configured `INSTAGRAM_ACCOUNT_ID` and scopes both Grid reorder reads and the atomic eligibility recheck to that channel.
- Production Worker #57 is active at 100% traffic from PR #47. No migration was added.
- Post-merge Social CI run #48974224063 succeeded for `npm run check`, `npm test` and Staging smoke.

### Current Shop source state

- Shop main remains `e20d94645e096d581411aec4d738a60926415e3e`.
- Shop CI run #48969937608 and Preview Deploy run #48969937561 succeeded. This is not a claim of Shop Production deployment.
- First-party attribution is still absent from checkout schema and Order.
- Read `GLOWRUSH_ATTRIBUTION_PRIVACY_GATE.md` before starting Shop PR B. It records the refreshed Shop source inspection and the March 2026 changes to Uzbekistan's Personal Data Law.

### Next action and explicit gates

Do not start attribution persistence until these points are resolved:
1. Verify the actual Shop Production Worker/Hyperdrive database region and applicable cross-border processing mechanism. Preview Hyperdrive configuration is not evidence of Production region.
2. Approve the separate, optional marketing-analytics purpose and have RU/UZ/EN policy/consent wording reviewed.
3. Decide evidence/withdrawal mechanics, attribution window and retention period.

No attribution cookie, browser/session identifier, UTM-to-Order linkage or consent UI is currently implemented. Do not repurpose `gr_staff` or `gr_customer`; they are authentication cookies. Declining optional marketing attribution must never block checkout.

The Shop privacy policy is visibly marked as a legal draft. Do not represent it as approved. No legal conclusion about cookie consent or cross-border transfer is made by the technical audit.


---

## 11. Neon region and Uzbekistan adequacy-list update — 2026-12-12

This update supersedes the previous statement that the Neon database region was wholly unknown, while retaining the distinction between an identified Neon project branch and the live Shop application's runtime wiring.

### Confirmed from read-only Neon and Cloudflare metadata

- Neon project \`glowrush_cloud\` is in region \`aws-ap-southeast-1\` (AWS Asia Pacific / Singapore).
- Its primary/default branch is named \`production\`.
- Hyperdrive configuration \`glowrush-neon\` maps to the Neon endpoint identified by Neon as that \`production\` branch.
- The Shop Preview Worker \`glowrush-app-preview\` binds to the separate Hyperdrive config \`glowrush-preview-db\`, mapped to branch \`glowrush-preview\` of the same project.
- Neon documentation identifies \`aws-ap-southeast-1\` as Singapore:
  - https://neon.com/docs/introduction/regions
  - https://neon.com/docs/faq/check-neon-project-region

### Live Shop runtime remains unverified

- Read-only Cloudflare settings inspection covered all 14 Worker scripts in the connected account. Only \`glowrush-app-preview\` showed a Hyperdrive binding, and it pointed to the Preview config. No Worker in that account currently showed a binding to \`glowrush-neon\`.
- The Worker named \`glowrush\` had no bindings in the inspected settings response.
- Shop GitHub currently has a Preview-only deployment workflow that explicitly deploys \`glowrush-app-preview\`; no Shop Production deployment workflow was found in the inspected repository workflow directory.
- Consequently, the Neon project and intended \`production\` branch are identified, but the exact public Shop runtime/connection path has not yet been matched to this branch. Verify the actual hosting environment without exposing \`DATABASE_URL\`, Hyperdrive connection strings or passwords.

### Law and country list update

- Cabinet of Ministers Resolution No. 415 of 29 July 2026, effective 3 August 2026, lists the Republic of Singapore as a state ensuring an adequate/equivalent level of personal-data protection (item 36). Official publications:
  - https://www.lex.uz/ru/docs/8371371
  - https://test.lex.uz/uz/docs/-8369688
- This creates a potentially relevant Article 27¹ adequacy-country route if the Shop's data is in fact processed in Singapore. It is not a blanket legal-compliance determination.
- Article 15 cross-border transfer, the special transfer language in Resolution No. 415, controller/processor allocation, vendor terms, subprocessors, privacy notice, purpose limitation, retention and data-subject rights still require local counsel review.
- Article 19 purpose limitation remains relevant: a marketing-attribution purpose is not automatically covered by the current checkout-fulfilment notice.

### Safety and next action

- Neon project, branch and endpoint metadata were read; no SQL was run and no customer/order data was accessed.
- Hyperdrive configuration metadata was read; no connection strings, database passwords, GitHub secrets or Worker secret values were accessed.
- No migration, tracking, cookie, consent UI, code deployment, order change or Production change occurred.
- Before Shop attribution PR B, verify which live Shop host uses the \`glowrush_cloud/production\` branch and have counsel review the Singapore adequate-protection route and the purpose change. Do not infer this from the Preview binding.


---

## 12. Public Shop Production topology — refreshed 2026-12-12

Read \`docs/GLOWRUSH_PRODUCTION_TOPOLOGY_AUDIT.md\` before connecting Shop data to the Marketing Hub.

Confirmed from read-only Cloudflare metadata:

- \`glowrush.uz\` and \`www.glowrush.uz\` route to Cloudflare Worker \`glowrush\`, Production.
- Worker \`glowrush\` is version #5, last deployed 2026-08-28, asset-serving (\`serve_directly=true\`), with no database/storage bindings.
- Current \`hh16commits/glowrush-app\` GitHub workflow deploys \`glowrush-app-preview\` only; its Preview Hyperdrive is \`glowrush-preview-db\` → Neon \`glowrush_cloud/glowrush-preview\`.
- Neon \`glowrush_cloud/production\` exists in Singapore; Cloudflare Hyperdrive \`glowrush-neon\` maps to it, but no Worker in the inspected account is currently bound to that config. Its use by the live Shop runtime is therefore unverified.
- The legacy Worker \`glowrush-api\` has a D1 binding and a dormant \`GET /api/orders\` source route that returns buyer PII without an auth check. Its \`ORDER_API_KEY\` binding is unused in inspected source. The Worker has no workers.dev subdomain, no custom domain, no DNS record, no Worker route and no service binding in the inspected Cloudflare account. The route was **not called**; no customer/order rows were read. Treat it as a latent risk if re-exposed, not as a confirmed public leak.
- Do not attach or expose \`glowrush-api\` for Marketing Hub. The future export must be a separate authenticated GET-only, field-whitelisted, PII-minimised Shop endpoint.

Latest Social main after PR #49:
- \`b365575bf1f388d3a714036297397d5e6036154022571ca5847bdf3e78dd0202\`.
- PR #49 merged. Post-merge CI run \`48976052253\` succeeded for verify, tests and Staging smoke.
- Production Social remains Worker #57. PR #49 is documentation-only; no deployment was made.

### Next priority

1. Resolve intended public Shop runtime and design a controlled cutover from the legacy asset Worker to the new Next.js Shop, with a tested rollback path.
2. Establish a reviewed Production deployment pipeline and explicit Worker→Neon production binding. Do not use the Preview binding as Production.
3. Secure or retire the dormant legacy order API before any route or service binding is added.
4. Only then proceed with Shop attribution (subject to the privacy/data-location gate), PII-free read-only export, Social connector and deterministic commercial analytics.

No public-site cutover, Worker binding change, legacy API route, database migration, or Production deployment has been authorised by this documentation.


---

## 13. Stage 1 — Brand Intelligence foundation merged and deployed to isolated Staging

**Refreshed 2026-12-12 14:33 UTC.** This section supersedes the older PR #51 / Stage 1 not implemented notes above where they differ.

### GitHub and CI

- Social PR [#51 — Brand Intelligence foundation](https://github.com/hh16commits/glowrush-social/pull/51) is merged.
- Current main: dbdbff1fd7959ee2b165a5c062d6ef7df7507744dc19025e997d8356b3df3f82.
- Post-merge CI run [#48985508512](https://github.com/hh16commits/glowrush-social/actions/runs/48985508512) passed:
  - npm run check;
  - npm test — 229 passed, 0 failed, 0 skipped;
  - staging-smoke — success.
- The SQLite test executes migration 0013 and verifies partial unique indexes, profile/fact versioning and claim-policy constraints.

### What is implemented in Social

- Versioned Brand Profile (draft → publish), retained profile history and publisher audit.
- Source-backed Brand Facts with category, evidence status, source type/reference, verification timestamp, expiry and cosmetic-claim policy.
- Fact edits append a new version and mark the old version superseded; archive removes only from active AI context.
- Shared buildBrandContext() excludes expired/stale facts, keeps hypotheses distinct, and separates approved/prohibited/pending-review claims.
- Context is passed into existing AI Caption and Content Ideas; source text is treated as untrusted reference data, and existing cosmetic claim constraints remain.
- Dashboard has an integrated Brand Intelligence workspace; owner/admin write, editor/approver/viewer read-only.
- Activity events are recorded for profile and fact changes.

No Brand Profile or Brand Facts are seeded. The owner must enter/confirm actual brand facts before AI can rely on them.

### Staging database and Worker

- Staging Worker: glowrush-social-staging.
- Active version #19, version ID 23fb914f-a729-4475-8955-61eef8975c80, 100% of Staging traffic.
- Deployment ID 6291b6db-fdd0-40e8-9c1d-43532756cd28.
- Source commit: dbdbff1fd7959ee2b165a5c062d6ef7df7507744dc19025e997d8356b3df3f82.
- Staging D1: b6287652-51d2-45e5-a5a4-b6dc5d330d00; Staging R2: glowrush-social-staging-media.
- Bindings confirmed after deployment: AI, isolated Staging D1, DEPLOYMENT_ENV=staging, isolated Staging R2, Staging PUBLIC_ORIGIN. Existing secret bindings were retained, not replaced.
- Existing every-minute Cron remains configured. Cloudflare Observability recorded two post-deployment scheduled invocations against version #19 with outcome=ok.

### Migration ledger reconciliation

A read-only audit before Stage 1 migration found:
- Staging social_media.delete_started_at already existed;
- Staging d1_migrations stopped at 0011 and had no record for 0012;
- the two Brand Intelligence tables did not exist.

Therefore:
- Production 0012_media_delete_recovery.sql remains the true ALTER TABLE migration.
- Staging 0012_media_delete_recovery.sql is intentionally a reconciliation-only SELECT 1; because the column was already present. It advances only the Staging migration ledger and avoids duplicate-column DDL.
- Staging 0013_brand_intelligence.sql (byte-identical to Production 0013) was applied successfully.
- The Staging ledger now records 0012 and 0013. Read-only schema inspection confirmed social_ai_brand_profiles and social_ai_brand_facts with their expected columns.

### Remaining Staging acceptance gap

- The current Cloudflare/browser bridge could not complete an independent HTTP request directly from the execution environment.
- Observability confirms Cron invocations on version #19, but a post-v19 browser GET of / and /health has not yet been observed.
- Staging did not have a dedicated SOCIAL_ADMIN_API_KEY configured in the prior environment audit. No Production admin key or Meta token was copied to Staging. Therefore authenticated Brand Intelligence CRUD and live Caption/Ideas generation have not yet been tested on the deployed Staging Worker.
- To complete acceptance, configure a dedicated Staging-only admin credential through the existing Cloudflare secret-management process, then test profile draft/publish, fact create/update/archive, RBAC read-only roles and one non-publishing AI Caption/Ideas generation.

### Production boundary

- Production Worker remains version #57. No Production deployment was made for PR #51.
- Production D1 was not migrated; Production 0012 and all existing secrets/bindings remain untouched.
- No Instagram post, Reel, Story, ad, schedule, product or order was modified.

### Exact next step

Finish the authenticated Staging acceptance above. Only after that should a separate Production rollout be prepared and explicitly approved. Do not skip Staging acceptance or copy Production credentials into Staging.


---

## 14. Brand Intelligence route-level and post-deployment Staging smoke — refreshed 2026-12-12

This update supersedes the earlier note that no post-v19 HTTP smoke had been observed.

### Additional route-level tests

- PR [#53 — Brand Intelligence Worker auth and role routes](https://github.com/hh16commits/glowrush-social/pull/53) is merged.
- Current main: 2d35a3bbee0e8adc8b0cf171f873953b326fc3abd34dccdc00e57a9beb7364e1.
- The new tests call the real default Worker fetch handler (not a source-text assertion):
  - Owner bearer key can read the Brand Intelligence D1 response shape.
  - Missing Staging admin secret fails closed with 503.
  - An editor with a team key can read Brand Intelligence but receives 403 on profile write.
- PR CI run #48986388848 passed 232/232 tests and npm run check.
- Post-merge main CI run #48986452835 passed npm run check, 232/232 tests and Staging smoke.

### What the post-merge Staging smoke exercised

The Staging smoke script ran after version #19 deployment and completed successfully. It made real HTTP requests to the configured Staging URL:
- GET / — HTTP 200 and HTML containing GlowRush Social.
- GET /health — JSON response identifying the service and Staging environment; current minimal-health contract is checked for absence of private integration fields.
- GET /admin/health and GET /admin/session — both must fail closed with 401 or 503; unauthenticated access is not granted.

This confirms public liveness and unauthenticated admin safety after version #19. It does not prove authenticated Brand Profile CRUD or live Workers AI inference.

### Remaining acceptance item

- Staging has no dedicated SOCIAL_ADMIN_API_KEY configured. This is deliberate; no Production key or Meta token is copied.
- To test owner/admin profile draft/publish, fact CRUD, editor/viewer RBAC against deployed D1, and one non-publishing AI Caption/Ideas request, configure a dedicated Staging-only admin key through Cloudflare's secret-management process.
- The test fixture route-level suite provides automated coverage until then. Do not weaken the admin guard or expose a temporary unauthenticated path.

Production Worker remains #57; no Production migration, deployment or secret change has occurred.


---

## 16. Production release #58 — direct mainline deployment (2026-12-12)

The owner explicitly chose to proceed without Staging and release the merged mainline directly to Production. This section supersedes the earlier Stage 1 acceptance hold and the historical "no Production release authorized" notes above.

### Production release
- Repository: `hh16commits/glowrush-social`.
- Source: main commit `c159e1e47b6233846fc3ceffe80948afd887090024b5c8536c11b8da483f28bc`.
- Cloudflare Production Worker: `glowrush-social`.
- Production release: **#58**, version `32976a72-f238-40d0-a0da-4d3f94e0590f`.
- Deployment: `738462ad-b1bc-44d8-bccf-d58b202b2392`; verified at 100% traffic.
- Previous Production release #57 remains the prior code version available for a code rollback. A code rollback does not revert D1 schema/data.

### Production D1
- Database: `glowrush-social-db`.
- Applied additive migration `0013_brand_intelligence.sql`.
- Verified migration ledger through `0013`.
- Verified tables: `social_ai_brand_profiles`, `social_ai_brand_facts`.
- Existing Production rows and other tables were not intentionally modified by this migration.

### Bindings and credentials
- Preserved Production AI, D1, R2 and existing secret bindings during the version upload.
- Verified secret binding names remain present: `MEDIA_SIGNING_KEY`, `META_SYSTEM_USER_ACCESS_TOKEN`, `SOCIAL_ADMIN_API_KEY`.
- Secret values were not read, printed, copied, or rotated.
- Production Instagram publishing configuration and existing scheduled content were not changed.

### Verification
- Main CI on the source commit: `npm run check` passed; **232/232 tests passed**.
- Cloudflare API confirms release #58 is serving 100% traffic and all expected Production bindings remain attached.
- The Production D1 migration ledger and both new tables were read back successfully.
- External public HTTP smoke was not completed from this execution environment; the unit/integration suite and deployment metadata are verified, but a browser-level Production check remains a separate validation item.

### Operating decision from this point
- Continue development directly on `main`, with CI checks before release.
- Do not make Staging a required gate or deploy future changes to the Staging Worker.
- The legacy Staging Worker/configuration was left untouched; no Staging credentials or Production secrets were copied.
- Production changes remain limited to explicitly requested releases. Never publish Instagram content, launch ads, or modify Shop orders/catalog/prices/stock as part of a code deployment.


---

## 17. Production #59 — Instagram published-media deletion (2026-12-12)

### Implemented and deployed
- Main commit: `3f14879a803bde53fa7ccb5b0633f94824ae3fe5c02fc0272e4dff205ffcc08a`.
- CI run #930 / ID `48990377724`: **success**, `npm run check` passed and **237/237 tests passed**.
- Production Worker release: **#59**, version `fa26a982-f07f-45ce-933f-9adc9d4e883b`.
- Production deployment: `e177aa0e-65bd-4413-af17-bdd5253a933a`, verified at **100% traffic**.
- Production D1 schema was not changed. Existing AI, Production D1, R2 and secret bindings were preserved.
- No secret values were read, printed, copied or rotated.

### Delete workflow and safeguards
- Replaced the stale “Meta does not support deletion” diagnostic with a real Worker route:
  `DELETE /admin/instagram/media/{ig_media_id}`.
- UI now has a per-publication `Удалить` action for connected owner/admin users and an explicit destructive confirmation.
- Server independently verifies the media ID against the connected account's own recent media feed before issuing a Graph API DELETE request.
- Supported feed types: `IMAGE`, `VIDEO`, and entire `CAROUSEL_ALBUM`. A carousel is deleted as a whole; individual children are not deleted separately. Stories are not shown in the existing Instagram Grid; this UI route does not expose Story selection. Ad posts are outside the supported deletion scope.
- The action is audited in `social_activity_log`. The local uploaded media asset in R2 and historical GlowRush Social publishing records are retained. The UI removes a tile only after Meta confirms success.
- Failures such as missing permission, invalid token or unsupported media return explicit messages; ambiguous outcomes are not automatically retried.
- Added unit/integration coverage for role restrictions, confirmation, ownership verification, supported media types, permission failures, no-retry behavior and confirmed success.

### Meta prerequisites and remaining live acceptance
Meta's Instagram media delete capability was added on 2025-12-03 and is gated by `instagram_manage_contents` with Facebook Login. It does not apply to the Instagram Login-only flow. The Meta app must have the appropriate approved access and the system-user token used by GlowRush Social must carry the permission.

**No real Instagram post was deleted during deployment or CI.** The actual account-level capability is not yet verified because it requires a user-approved delete attempt against a specifically selected publication. After opening the updated Instagram Grid:
1. Confirm that a `Удалить` button appears on a current published tile.
2. Choose a specific post that the owner explicitly approves for deletion and confirm the destructive prompt.
3. Confirm success only if Meta returns `success: true`; otherwise use the returned permission/setup message. Do not retry an ambiguous result without first refreshing the Grid and checking Instagram.

If Meta returns a permission error, review the Meta App Review / Facebook Login for Business grant for `instagram_manage_contents`, then issue a fresh system-user token with the approved permission. Never paste token values into chat or logs.

A public browser-level Production smoke was not completed from the execution environment; Cloudflare's deployment API confirms version #59 at 100% traffic and all six Production bindings remain attached. The legacy Staging Worker and Staging resources were left untouched.


---

## 18. Production #60 — verified Instagram identity and deletion-token split (2026-12-14)

### Production release
- Source branch: `main`.
- Source commit: `60eea63bcd723c50b682982ef045e01df9c74abb4a43cba2d695f50c82784d9c`.
- GitHub Actions run: `49271514236`; `npm run check` passed and **245/245 tests passed**.
- Cloudflare Production Worker: `glowrush-social`.
- Production release: **#60**, version `52757a3c-71e6-40a8-a75e-25117c0a003d`.
- Deployment: `9d85c319-a8df-4384-904c-f88248b4adb0`; verified at **100% traffic**.
- No database migration or Instagram content operation was performed during this release.

### Verified Instagram identity from Graph API Explorer
The owner supplied successful Graph API Explorer results for Meta app `1889561982040260`:
- Facebook Page: `Glowrush.uz`, ID `1267430826461289`.
- Linked Instagram Business Account: ID `17841450680467365`.
- Page tasks returned: `MANAGE`, `CREATE_CONTENT`, `MODERATE`, `MESSAGING`, `ADVERTISE`, `ANALYZE`, `MANAGE_LEADS`.
- `me/permissions` returned `instagram_basic`, `instagram_manage_contents`, `pages_show_list`, `pages_read_engagement` and the other displayed scopes as `granted`. The token response's app ID matched GlowRush Publisher.
- These results prove the Explorer User Access Token can see the Page/account and has the displayed grants. They do **not** prove the Production token has the same grants or that the Explorer token is long-lived.

### Production identity correction
Before #60, Production had no `INSTAGRAM_ACCOUNT_ID` binding and the deployed #59 source defaulted to `17841473206961066`, which did not match the Page-linked account ID returned by Meta Explorer.
- #60 adds the explicit Production plain-text binding `INSTAGRAM_ACCOUNT_ID=17841450680467365`.
- The verified ID is now used explicitly by the Worker instead of relying on the old default.
- Preserved existing bindings: AI, Production D1 (`glowrush-social-db`), R2 (`glowrush-social-media`), and existing secret bindings.

### Deletion token architecture
- The current Worker deletion handler intentionally reads a dedicated secret named `META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN`.
- It does **not** reuse `META_SYSTEM_USER_ACCESS_TOKEN` for destructive Instagram media deletion. The existing System User token remains in place for the other server operations.
- At the time of the #60 deployment, Production secret bindings are still only: `MEDIA_SIGNING_KEY`, `META_SYSTEM_USER_ACCESS_TOKEN`, `SOCIAL_ADMIN_API_KEY`. `META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN` has **not** been added yet.
- Until the dedicated token secret is configured, the delete handler fails closed with `instagram_delete_user_token_missing` (HTTP 503) before making any Meta delete request. This is expected configuration state, not a new Meta API rejection.
- The owner must inspect the candidate Explorer token in Meta's first-party Access Token Debugger before storing it. Verify `type`, `app_id`, `is_valid`, `expires_at`, `data_access_expires_at` and required scopes; redact `user_id`, profile IDs, and never share the raw token.
- If the token is suitable for server-side use, add it in Cloudflare Worker Settings → Variables and Secrets as secret text under the exact name `META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN`. Do not paste it into chat, GitHub, source files, screenshots, or logs. If it is short-lived, exchange/re-authorize using Meta's supported flow before storing it.
- After the secret is configured, re-read the binding *name* only (never the value), verify the Worker sees it, and test a deliberately selected, owner-approved post only after explicit confirmation. No Instagram post has been deleted by #60 or during CI.

### Corrected Meta API understanding
Meta added the Instagram media deletion operation on 2025-12-03: `DELETE /{ig_media_id}` for supported media using Facebook Login and `instagram_manage_contents`. It is not available through Instagram Login. The previous historical #59 note that implied a System User token should carry the deletion permission is superseded by the current separate User Access Token design. The earlier conversation statement that Instagram Graph API had no delete operation was incorrect; do not restore that obsolete restriction.

### Grid and insights
- #60 includes the enhanced Instagram Grid UI from main: selected-publication preview for destructive confirmation, saved display settings (Grid/List layout, density, captions, media-type badges), and lazy video metrics.
- Video metrics are fetched from the account-scoped Worker Insights route in small batches. Missing Meta values remain null/dashes rather than being fabricated.
- Metrics depend on Meta's actual response and the relevant insights access. No real account-level deletion or real Meta Insights result was performed during release verification.

### Release verification limits
- Cloudflare API confirms Worker #60 at 100% traffic and confirms the Production ID binding and existing AI/D1/R2/secret bindings.
- GitHub CI passed 245/245 tests.
- A browser-level public HTTP smoke was not completed from this execution environment.
- Staging was not deployed or modified. Continue direct-to-main/Production only, subject to green CI.

## 19. Instagram Grid media-read diagnostics — 2026-12-14

### Main branch implementation
- Main commit: `10d8dafd9e080c047ca53d89fa91fa48fe739a356cf478f130629e220d2615bb`.
- The Grid and `/admin/health` now share `fetchInstagramMediaFeed()`. It probes the same media fields and the same fallback used by the live Grid; health limits the probe to one item and does not publish, edit or delete Instagram content.
- `/admin/health` reports separate capabilities: `instagram.identity`, `instagram.gridRead`, `instagram.publishing`, and `instagram.deletion`. `instagram.gridReady` is true only when the configured Instagram identity matches, the media-read edge succeeds, and Production D1 contains a connected Instagram channel for the same account ID.
- `instagram.verified` remains the identity check for backward compatibility. Do not interpret it alone as proof that Grid/media reads work.
- A successful fallback is reported as a verified media read with `partial=true`; a failed primary and fallback include normalized Meta error details (including code/subcode and fbtrace ID when supplied), never access-token values.
- The dashboard's green connection label now explicitly means **Worker administrator access**, not Instagram Graph API readiness. Grid failures are labelled as Instagram Graph API media-read failures.
- The additional D1 channel gate is covered by a regression test: a valid Meta identity and working media-read edge are not considered Grid-ready when the connected Production D1 channel is missing.
- CI run #949 passed the prior media-read/UI change: `npm run check` and **248/248 tests passed**. CI for the final D1 readiness gate is recorded on the latest code commit.

### Production state and next verification
- This change is committed to `main`, but was **not deployed to Production** in this pass.
- Cloudflare Production remains Worker version **#62**, source commit `5df82fed27881ea03f0393baa6f4f892ba2828e7ca946ce348efb7fb0990b6ee`, at 100% traffic. The updated readiness endpoint is therefore not yet live on the public dashboard.
- No Production secrets were read, printed, rotated or changed. No bindings, D1 rows, R2 objects, migrations, Instagram posts, Reels, or media were changed. Staging was not deployed or modified.
- After an explicitly requested Production release, verify `GET /admin/health` with an authorized admin session and compare `instagram.identity`, `instagram.gridRead`, `instagram.publishing`, and `instagram.deletion`. If `gridRead` fails with code 100/subcode 33, treat the message as an unresolved object/token/operation-access failure; do not replace the already Explorer-verified account ID without new evidence.

## 20. Production #63–#64 — Instagram Grid readiness diagnostics (2026-12-14)

### Production #63 — backend diagnostic contract
- Source code commit: `c47c1e407b9c1e2a8cf14cd920270b7b597a637481616f33cb16e971c4d7be3a`.
- CI run #952 passed `npm run check` and **249/249 tests**.
- Worker version #63: `fb42ce76-3702-4b9a-8620-a0ef02689aab`.
- Production deployment: `d6647740-d0a1-4563-a97e-5d4b7914c176`; Cloudflare read-back confirms 100% traffic.
- The readiness contract now checks Meta identity, the actual Instagram `/{account_id}/media` read using the System User token and Grid's primary/fallback fields, and the connected D1 channel row matching the same account ID. Publishing-limit and separate delete-token diagnostics remain independent.
- `gridReady` is true only when identity, media read and connected D1 channel are all verified.

### Production #64 — visible dashboard diagnostic
- Source code commit: `feafc1ff0a803bd076a9417d400a842b9736793f24285a42ccc2c118868196de`.
- CI run #955 passed `npm run check` and **250/250 tests**.
- Worker version #64: `a09e1d0f-de7b-4c19-b628-f154904a66a6`.
- Production deployment: `93af5ef4-e79e-4cff-b76d-0d46a5b37892`; Cloudflare read-back confirms 100% traffic.
- Growth Hub → Integrations and platforms now exposes an owner/admin-only **Проверить Instagram Grid** control. It calls authenticated `GET /admin/health` and reports the account, D1 channel, media-read result (including Meta code/subcode), and publishing endpoint independently. It does not publish or delete content.
- The diagnostics are rendered as text; no Graph API token or secret is returned to the browser.

### Preserved Production configuration
- Confirmed after #64: AI, D1 (`glowrush-social-db`), R2 (`glowrush-social-media`), `INSTAGRAM_ACCOUNT_ID=17841450680467365`, and the four existing Secret bindings are present.
- Cron remains `* * * * *`; no schedule change.
- No D1 migration, D1 data write, R2 operation, secret read/rotation, Instagram post, Reel, Story, or deletion was performed by these releases.
- Staging was not changed.

### Remaining live acceptance
- Cloudflare confirms the deployed version and bindings. A public HTTP smoke could not be completed from the execution environment; external Worker URLs are not reachable through the Cloudflare API execution sandbox, and the web fetch for this workers.dev URL was unavailable.
- The open browser tab observed during this pass was still in demo mode and retained the pre-release page snapshot. This is not evidence of the new page being loaded or of a successful authenticated Meta check.
- Owner/admin must open the Production dashboard, hard-refresh with `Ctrl+F5`, disable demo mode, authenticate with the Production admin key in the dashboard (never share it in chat), then open Growth Hub → Integrations and platforms → **Проверить Instagram Grid**.
- Use the displayed `identity`, `channel`, `gridRead`, and `publishing` outcomes as the next diagnostic. If media read still returns Graph API code 100/subcode 33 on both primary and fallback edges, retain the verified account ID and inspect the Production System User token's app/user ownership, grant set and object access; do not substitute the Explorer User Access Token or change IDs without verified evidence.


## 21. Production #65 — Meta System User and Page diagnostics (2026-12-15)

### Added to the authenticated Grid readiness check
- CI run #958 passed `npm run check` and **250/250 tests**.
- Main source commit: `f60bda37945d908e12715608d625e20aad496308215f3e16d650865924d176f8`.
- Worker version #65: `8dc2e4b3-0d68-431a-8094-90d08dcfdde1`.
- Production deployment: `3911b58c-f9bc-40c2-953d-0cce927de09b`; Cloudflare read-back confirms **100% traffic**.
- Authenticated `GET /admin/health` now independently probes the actual `META_SYSTEM_USER_ACCESS_TOKEN` principal (`/me`), its granted scopes (`/me/permissions`), and access to the verified Facebook Page ID `1267430826461289` including its linked Instagram Business Account ID.
- The response identifies missing Grid, publishing and Insights scopes, System User identity, Page access/link status, and gives specific next-action guidance when Meta returns an API-level block (including code 200 / subcode 5258005).
- Meta error normalization now preserves `error_user_title`, `error_user_msg`, `is_transient`, and `fbtrace_id` in addition to type/code/subcode/message. The dashboard renders these details as text; no token values are returned to the browser.
- All diagnostic Graph API calls are read-only. No publishing, deletion, D1 migration/write, R2 operation, token read/rotation or secret update was performed.

### Preserved configuration
- Confirmed on #65: AI, Production D1, R2, `INSTAGRAM_ACCOUNT_ID=17841450680467365`, and all four Secret bindings remain present by name. Secret values were not read.
- Production Cron remains `* * * * *`.
- No Staging configuration was changed.

### Live acceptance boundary
- Cloudflare confirms #65 at 100% traffic and CI #958 green. The connected browser session is not available for automated authenticated acceptance, and public workers.dev HTTP smoke was inaccessible from the tool environment.
- Owner/admin manual acceptance: open the Production dashboard, press `Ctrl+F5`, authenticate as usual, then Growth Hub → Integrations and platforms → **Проверить Instagram Grid**.
- The expanded result now distinguishes System User principal, token scopes, Page access/link, D1 channel, Instagram `/media` and publishing endpoint. If Meta still reports code 200 / subcode 5258005, the site will show Meta's exact user-facing error fields and fbtrace ID where supplied. This remains a Meta-side access restriction; do not rotate the token blindly.

---

## 22. Main-first continuation policy — owner decision, 2026-12-22

This section supersedes earlier workflow instructions in this file that require feature branches, documentation branches or pull requests for routine work.

### Current repository checkpoint
- Latest verified `main` before this addendum: `4d3fdb46c247795b46cf53a27e0e8b0d8e0bc7a6f71f878689983b61dfac516a`.
- The next documentation update records the owner's explicit decision to work directly on `main`.
- More than 50 branch names were visible in the GitHub branch inventory. They have **not** been deleted: branch-head SHAs and unique commits must be inspected before any cleanup.
- Latest CI verified during this continuation: run #959, successful for `npm run check` and `npm test`.
- Last recorded Production deployment remains Worker #65 from application commit `f60bda37945d908e12715608d625e20aad496308215f3e16d650865924d176f8`, 100% traffic as recorded on 2026-12-15. This is not a fresh live deployment check.
- No Production deployment, migration, secret operation, D1/R2 write or Instagram publication is authorized by this workflow decision.

### Required working method
1. Read the latest `main` before every task; never assume a local or earlier snapshot is current.
2. Make one small, coherent change directly on `main`. Do not create another branch, PR or Preview for routine development.
3. Run `npm run check` and `npm test`; inspect the exact push CI result before proceeding.
4. If a check fails, fix the root cause in a follow-up commit on `main`; do not mask, skip or weaken the test.
5. Keep application changes separate from deployment operations. A main push is not approval to deploy Production.
6. Keep Staging resources isolated. Never reuse Production secrets, account tokens or customer data in Staging.
7. Do not delete old branches until each head is compared against current `main`; preserve any unique work before cleanup. No force-push or history rewrite.

### Product execution priority
Continue the existing GlowRush AI Marketing Hub plan; do not restart discovery or create a parallel application. Preserve the confirmed sales-first goal, read-only shop integration, PII minimization and human approval boundaries. First complete a fresh source/test audit, then select the highest-impact verified defect or incomplete user workflow and implement it directly on `main`.

## 23. Branch inventory audit — 2026-12-22

A read-only comparison of all 54 non-main branch heads against current `main` was completed.

- **20 branches are fully behind main** (`ahead_by=0`): they contain no commits absent from current main and are cleanup candidates.
- **34 branches are divergent and contain unique commits** (`ahead_by>0`): do not delete them blindly. Their unique changes need review or explicit archival before cleanup.
- All 54 non-main branches and `main` report `protected=false`. No branch-protection ruleset was returned.
- `.github/workflows` contains only `ci.yml`; it runs static checks and tests, not Preview or Production deployments.
- No branch was deleted. The connected GitHub actions available in this session expose branch listing/comparison but no branch-delete operation; cleanup must use an explicitly authorized deletion path.

### Safe cleanup candidates (20 branches with zero unique commits)
```text
docs/ai-marketing-hub-handoff
docs/production-meta-health-recovered
docs/production-social2-rollout
docs/social-2-release-state
docs/update-production-release-status-2026-12-10
feature/glowrush-social-2.0-polish
feature/instagram-cleanup-capability
feature/instagram-cleanup-ui-diagnostics
feature/staging-smoke
fix/compact-instagram-preview-layout
fix/dark-theme-calendar-activity-2026-12-10
fix/growth-hub-team-autofill
fix/instagram-insights-metric-type
fix/instagram-insights-period-day
fix/meta-health-trace-and-admin-key-hint
fix/reconcile-instagram-media-id
fix/responsive-navigation-and-tablet-layout
fix/tablet-sidebar-grid-overflow
fix/tablet-workspace-composition
style/compact-workspace-ui
```

These are candidates, not deleted branches. Before deleting, refresh the comparison against the then-current `main` and verify that no open deployment or external automation still references a branch.

