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

Audited `main`:
`3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e` (2026-12-12).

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
- Audited `main`: `db28af996e962e917b7a947519856a2dd2b7b861`.
- Last commit date in the inspected snapshot: 2026-12-06.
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
- At the last source verification Social `main` HEAD was `3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e`; Shop `main` HEAD was `db28af996e962e917b7a947519856a2dd2b7b861`. Refresh both before the next code PR.

Documentation files in the branch:
- `docs/GLOWRUSH_AI_MARKETING_HUB_PLAN.md`
- `docs/GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md`
- `docs/GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md`
- `docs/GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md`
- `docs/GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md`

Do not assume PR #34 has been merged. Check its live state.

Last verified before this handoff refresh (2026-12-12 05:03 UTC):
- PR #34 was open, mergeable, not merged; 26 commits and 5 changed documentation files.
- GitHub Actions run #48934112079 (run #769) completed successfully for exact head `fc3302c23425033ebe653da0a0422e70d997fc51837ca522c0808c0fc51bf329`.
- That green result applies only to the listed head. Any further documentation commit creates a new head and requires a fresh CI check.

## 7. Current execution state — Shop PR A is open

**Stage 0 audit is complete.** Do not ask the owner to reselect A/B/C or repeat decisions D1–D4.

### Shop PR A — Finance advisory-lock fix

- Repository: `hh16commits/glowrush-app` (private).
- PR: [#17 — fix: preserve Finance advisory locks with Prisma raw queries](https://github.com/hh16commits/glowrush-app/pull/17)
- Branch: `fix/finance-advisory-lock-prisma-void`.
- Current PR HEAD at the latest handoff update: `31dde1baf24cbbf4e35baf1fa7e332df6c1c073a`.
- Files: `src/server/services/finance.service.ts`, `tests/integration.test.ts`.
- No schema migration.

Implementation:
- Added `lockFinanceKey()`, which keeps transaction-scoped `pg_advisory_xact_lock(hashtext(...))` in a subquery and projects a scalar integer. This prevents Prisma from attempting to decode a PostgreSQL `void` result.
- Reused it for both default sales and historical suspense-account locks.
- Preserved lock keys, transaction scope and account/receipt/refund business rules.
- Added a race test for concurrent payment confirmations creating exactly one active default sales account.
- Added a race/idempotency test for concurrent historical refunds creating one suspense account and recording each receipt/refund exactly once.

### Exact CI state — do not assume green

Last checked: **2026-12-12 05:07 UTC**. Two GitHub Actions runs are associated with PR #17:

1. [Run #48933707061](https://github.com/hh16commits/glowrush-app/actions/runs/48933707061), run #186, checks intermediate commit `9304cd2be36ecd044f8d89cb7a2755adec92973e`. Status: **in progress**. `npm ci` and migrations on the dedicated test database passed; `npm test` is running; customer-auth HTTP tests, TypeScript and Cloudflare build have not started yet.
2. [Run #48933797241](https://github.com/hh16commits/glowrush-app/actions/runs/48933797241), run #187, checks the exact current PR HEAD `31dde1baf24cbbf4e35baf1fa7e332df6c1c073a`, including the strengthened concurrent historical-refund test. Status: **pending**, queued behind the shared test-database concurrency group.

The previous Shop CI run #185 spent approximately **31.5 minutes inside `npm test`** before reporting its 16 failures (`# duration_ms 1889591`). Therefore, the current test step running for several minutes is not by itself evidence of a hang. Do not cancel or rerun it merely because it is slow.

**Neither run is green.** Re-fetch live PR HEAD and CI state before acting. Do not merge PR #17 until the run for the exact current HEAD passes:
- real PostgreSQL integration tests;
- customer-auth HTTP tests;
- TypeScript;
- Cloudflare build.

If a run fails, inspect its job logs and fix the root cause on the same feature branch, then rerun CI. Do not close or replace the PR just because the first run checks an older intermediate commit. Keep the PR open for review; no automatic merge.

### Next stage after PR A passes

1. Review PR #17's final diff and all checks; obtain the normal merge/release decision.
2. Prepare Shop PR B for first-party attribution capture: first touch and last non-direct, direct revisit handling, signed/minimized context, expiry/retention and checkout retry.
3. **Privacy prerequisite:** no cookie-consent manager or marketing-consent banner was found in the Shop source. Existing `gr_staff` and `gr_customer` cookies are authentication-only; do not repurpose them. The legal page is explicitly draft and README says legal pages need lawyer review. Read Stage 0 Audit section 5.4 before deciding tracking persistence/consent.
4. Then Shop PR C: dedicated GET-only, PII-minimized order/payment/refund/Finance export with reliable cursor semantics.
5. Only after Shop API is accepted, create the Social connector, then deterministic sales analytics, then AI Analytics/Strategist.

Do not restart discovery. Ask the owner only if a genuinely new, unavoidable business/privacy decision remains after source review and a recommended safe default have been presented.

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
