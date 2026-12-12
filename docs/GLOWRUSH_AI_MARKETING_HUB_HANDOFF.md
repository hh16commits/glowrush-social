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

## 7. Exact next task — do not restart Stage 0

**Stage 0 audit is complete for the accessible source snapshots. Do not ask the owner to reselect A/B/C or repeat decisions D1–D4.**

Next execution sequence:

1. Refresh current main + latest CI in both `glowrush-app` and `glowrush-social`.
2. Start with an isolated Shop CI hardening PR: fix the void-returning Finance advisory-lock call safely, add focused regression coverage and rerun the full PostgreSQL integration suite, TypeScript and Cloudflare build.
3. After Shop CI is green, design first-party attribution capture (first touch + last non-direct) in the shop. Inspect privacy/consent behavior and define the attribution window; old orders without evidence remain unknown.
4. Design a dedicated GET-only read-only Shop export/event API with separate rotatable machine credentials and a strict PII-free field whitelist. Export must include Order/Delivery/Payment/Refund/Finance events and reliable cursor semantics.
5. Then implement the Social Worker connector, idempotent sync and redacted D1 commerce facts.
6. Then implement deterministic sales-first analytics; AI explanations/Strategist must sit on top of verified numbers, not calculate source-of-truth totals themselves.

Before each PR:
- inspect current source again;
- verify the schema/migrations and test harness;
- work in a dedicated feature branch;
- run tests and CI;
- do not combine unrelated Shop stabilization and Marketing API work.

No question is needed to continue the Stage 0 findings. Ask the owner only if a new, unavoidable product decision remains after evidence and a recommended default have been presented.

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
Продолжаем GlowRush AI Marketing Hub.

Репозитории:
- Social: hh16commits/glowrush-social
- Shop: hh16commits/glowrush-app (private)

Сначала прочитай:
1) docs/GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md
2) docs/GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md
3) docs/GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md
4) docs/GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md
5) docs/GLOWRUSH_AI_MARKETING_HUB_PLAN.md

Не начинай discovery заново и не переспрашивай решения D1–D4.
Stage 0 уже выполнен: в Shop есть сущности заказов/оплат/частичных возвратов/Finance ledger, но нет M2M read-only export API и нет UTM/first/last touch capture. Social подключён только к публичному каталогу.

Сначала проверь актуальные main и CI в обоих репозиториях. Затем начни отдельную техническую задачу в hh16commits/glowrush-app: исправить CI failure в lockDefaultSalesCurrency(), где pg_advisory_xact_lock() возвращает void, а код читает его через Prisma $queryRaw. Ничего не меняй в Production. После зелёных integration tests проектируй отдельные Shop PR для UTM attribution и read-only export API; только потом подключай Social.

Не публикуй ничего в Instagram, не меняй расписания/медиа, заказы, цены, скидки или остатки.
```
