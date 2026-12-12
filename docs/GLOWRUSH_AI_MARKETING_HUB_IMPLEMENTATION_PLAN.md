# GlowRush AI Marketing Hub — полный план реализации

> **Версия:** 1.0-draft  
> **Дата:** 2026-12-12 (UTC+5)  
> **Статус:** план реализации на основе подтверждённых бизнес-решений и проектной Architecture v1.0. Это roadmap, а не доказательство наличия функций в коде.  
> **Главная архитектура:** [GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md](GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md)

## 1. Целевой результат

Реализовать внутри текущего GlowRush Social единый AI Marketing Hub, который умеет:
- использовать проверенную базу знаний GlowRush;
- читать товары и коммерческие показатели GlowRush e-commerce без права записи;
- анализировать социальные показатели вместе с заказами и выручкой;
- строить маркетинговые стратегии и кампании;
- создавать контент для Feed, Reels, Stories и Carousel;
- сохранять историю и черновики;
- требовать человеческого подтверждения для рабочих/публичных действий;
- измерять результат на основе подтверждённых событий магазина и каналов.

Главный критерий успешности — корректное и полезное принятие решений на основании коммерческих данных, а не количество AI-генераций.

## 2. Зафиксированные требования владельца

Эти решения уже согласованы. Не задавать их повторно.

| ID | Требование | Зафиксированное правило |
|---|---|---|
| D1 | Цель | Реальные продажи, выполненные заказы и конверсия — главные KPI |
| D2 | E-commerce | Подключение магазина только на чтение; AI не изменяет коммерческие данные |
| D3 | Продажи | Выполненные/доставленные заказы и чистая выручка — главные; created/confirmed/cancelled/returned анализируются отдельно |
| D4 | Attribution | UTM, first-touch, last non-direct и promo codes; unknown остаётся unknown; один заказ учитывается один раз |

Подробные определения — в Architecture v1.0.

## 3. Приоритеты продукта

### P0 — основа Marketing Hub / MVP

1. Единый Brand Intelligence foundation.
2. Подтверждённый read-only commerce API contract.
3. Нормализованный импорт заказов/статусов/товарных строк и агрегаты, если API это позволяет.
4. Sales-first analytics: выполненные заказы, net revenue, cancellations/refunds, conversion и attribution coverage.
5. AI Analytics Assistant, объясняющий показатели только с опорой на измеренные данные.
6. AI Strategist, формирующий план и рекомендации с целями, гипотезами, KPI и confidence.
7. Сохранение AI результатов как drafts/artifacts с history, version и audit.
8. Надёжные privacy, permissions, schema validation и regression tests.

### P1 — рабочий маркетинговый цикл

1. Content Studio расширяется от текущих Caption/Ideas к Reels/Story/Carousel/repurpose.
2. Campaign Manager связывает стратегию, кампанию, контент, календарь и цели.
3. AI-предложения контент-календаря.
4. Creative Director: storyboard, scene timing, shot list, voiceover, on-screen text, cover concepts.
5. После публикации — сбор подтверждённых social metrics и сравнение с KPI кампании.

### P2 — оптимизация и расширенные возможности

1. Paid spend integration и точные ROAS/CPA при наличии достоверного source data.
2. Advanced audience and cohort analysis — только при допустимых агрегированных данных.
3. Анализ конкурентов и ручных наблюдений.
4. Расширенные эксперименты, варианты креативов и тестовые гипотезы.
5. Image/video provider integration — только после выбора, оценки цены, latency, прав и безопасности.
6. Умная приоритизация следующего действия на основе истории экспериментов.

P0/P1/P2 — порядок поставки, а не требование делать все функции в одном релизе.

## 4. Этапы реализации и критерии выхода

### Stage 0 — актуальный технический аудит и фиксация контрактов

**Цель:** исключить ошибочную реализацию поверх устаревших предположений.

Работы:
- проверить актуальный `main`, последние PR, CI и текущий diff;
- перечитать AI routes, `caption-assistant.js`, `growth-workspace.js`, `worker.js`, `dashboard-ui.js`;
- инвентаризировать текущие UI modules, API routes, D1 tables, migrations, roles, approvals и tests;
- определить, какие existing endpoints/functions можно расширить без дублей;
- проверить существующие e-commerce product routes и исследовать order/checkout/UTM routes в shop repo;
- установить, есть ли read-only order API и как он авторизуется;
- проверить статусы, суммы, refunds, partial returns, UTM capture, first/last touch, timezone и currency;
- проверить доступность Meta Insights read endpoints и их текущие ограничения;
- составить matrix: implemented / partial / absent / unverified;
- сформировать API/data contracts и risks register.

**Выходные артефакты:**
- current architecture map;
- source-of-truth map;
- e-commerce API contract;
- existing schema/route reuse matrix;
- final MVP acceptance criteria;
- updated issues/unknowns list.

**Gate:** нет предположений о несуществующих order endpoints или полях. До подтверждения API order ingestion остаётся заблокированным.

### Stage 1 — Brand Intelligence foundation

**Цель:** обеспечить общий достоверный контекст для всех AI задач.

Работы:
- определить версионируемый Brand Profile schema;
- разделить immutable/source-derived facts, owner-managed brand rules и temporary campaign context;
- зафиксировать product fact source and freshness;
- добавить RU / UZ Latin / EN brand voice rules;
- сохранить approved claims and prohibited claims;
- определить владельцев/роли редактирования;
- сформировать Context Builder с явным allowlist фактов;
- добавить source references и timestamps в AI context;
- не включать PII и секреты;
- подготовить реальный GlowRush evaluation dataset.

Критерии:
- AI получает только валидированный брендовый контекст;
- устаревшая цена/наличие не выдаются как текущие;
- контент не придумывает product properties, medical effects, certificates, clinical evidence, delivery, offers;
- всякое знание маркируется как confirmed / owner-provided / hypothesis / stale;
- изменения brand knowledge имеют audit trail;
- regression tests проходят на RU/UZ Latin/EN.

### Stage 2 — Read-only e-commerce connector and normalized commerce data

**Цель:** безопасно и точно получить данные для коммерческой аналитики.

Работы:
- согласовать отдельный минимально привилегированный read-only credential;
- реализовать server-side connector с allowlisted origin, timeouts, pagination caps and bounded retries;
- построить response validation и order status mapping;
- разработать idempotent import/upsert или агрегатный pipeline;
- определить денежную precision и net revenue formula по фактическим source fields;
- обработать cancellations, refunds, partial refunds и status transitions;
- обеспечить UTM, first-touch, last non-direct и promo code mapping;
- обеспечить duplicate sync protection и reconciliation;
- показывать last_sync_at, source freshness, error state и attribution coverage;
- исключить имя, email, phone, address, delivery notes, payment data и прочую PII из AI context и обычных logs.

Критерии:
- интеграция технически только read-only;
- повторный sync не дублирует orders/revenue;
- история изменения статусов не создаёт повторных продаж;
- один заказ учитывается один раз в revenue totals;
- unknown attribution не присваивается автоматически;
- money calculations covered by tests;
- raw customer payload не передаётся модели;
- connector failure не ломает Social workspace;
- Staging contract tests с фиктивными/обезличенными данными проходят.

**Блокирующее условие:** если shop API не предоставляет refund detail или attribution fields, соответствующий KPI отмечается как неполный; система не моделирует отсутствующие факты.

### Stage 3 — Sales-first Analytics and AI Analytics Assistant

**Цель:** создать один проверяемый источник коммерческих и социальных показателей.

Работы:
- объединить social metrics с commerce aggregates по дате/кампании/каналу там, где связи подтверждены;
- определить понятные conversion denominator/period boundaries;
- добавить funnel: created → confirmed → fulfilled → cancelled/returned;
- добавить net revenue и net units;
- добавить attribution report: last non-direct, first touch, promo influence, unknown;
- добавить coverage and freshness badges/text;
- добавить сравнение периодов и изменения;
- создать AI analysis prompt, который получает только агрегированные показатели и источник каждого показателя;
- генерировать «факт / интерпретация / гипотеза / рекомендация» отдельными блоками;
- не генерировать ROAS/CPA при отсутствии spend data;
- использовать существующие charts/cards/components, не создавать дублирующую analytics app.

Критерии:
- все вычисления происходят детерминированно в коде/SQL, а не в свободном выводе модели;
- AI объясняет и предлагает гипотезы, но не пересчитывает бухгалтерские итоги самостоятельно;
- каждый показатель содержит период, currency, источник и freshness;
- отсутствующие данные отображаются явно;
- test cases охватывают empty data, partial returns, unknown attribution, timezone edges, duplicate order and stale sync;
- цифры в UI совпадают с SQL/fixture expected values.

### Stage 4 — AI Strategist and Campaign Manager

**Цель:** превратить данные и Brand Intelligence в выполнимые маркетинговые решения.

AI Strategist:
- monthly/quarterly plan;
- selected sales objective and KPI;
- audience segments with evidence labels;
- funnel plan;
- product/offer recommendations constrained by stock/price facts;
- channel and content mix;
- testable hypotheses;
- recommended priorities with rationale and confidence.

Campaign Manager:
- structured brief;
- campaign dates and goals;
- audience, product focus, message, channels;
- promo code only when confirmed in shop;
- content deliverables and publishing calendar;
- budget plan distinguished from actual spend;
- KPI plan;
- review and approvals;
- result report.

Критерии:
- AI plan is structured and editable;
- no fabricated discounts, codes, budgets, stock or claims;
- forecast is labeled as hypothesis/estimate and never guarantee;
- a campaign draft doesn't create live publishing or ad state;
- existing campaign entities and approvals reused;
- owner/editor/approver permissions verified;
- strategy artifacts preserve source/context/version.

### Stage 5 — Content Studio expansion and Creative Director

**Цель:** связать существующие caption/ideas с полным контентным циклом.

Работы:
- retain and regression-test existing Caption Assistant;
- extend content task schemas for Reels scripts, Stories, carousel, hooks, CTAs and repurpose;
- create storyboard with scene number, duration, visual, action, screen text, voiceover/audio and transition;
- generate channel/language variants without altering product facts;
- allow copy/edit/save as draft;
- integrate with current content planner/calendar/approval flow;
- optionally add visual generation prompts (not actual image/video generation unless provider integration is approved);
- use quality review for factuality, language, structure, readability and format limits.

Критерии:
- existing caption/translation/ideas flows do not regress;
- no duplicate saved variants or planner items on retries;
- supported locale/format constraints are validated;
- output has all required fields and is editable;
- AI does not claim to generate actual media unless provider call succeeds;
- human review is retained before publishing.

### Stage 6 — Closed-loop learning and optimization

**Цель:** учиться на подтверждённых результатах без причинных преувеличений.

Работы:
- record campaign hypotheses before launch;
- store expected KPI and measurement window;
- collect published content metrics, UTM and fulfilled orders;
- compare results with baseline and prior periods;
- account for attribution coverage, seasonality and data gaps;
- mark experiments that have a comparison group/holdout separately from observational campaigns;
- maintain a learning log of evidence-backed patterns;
- generate next-step recommendations from measured outcomes.

Критерии:
- report differentiates correlation from causation;
- result evaluation uses matching time windows;
- low data coverage reduces confidence;
- no AI-generated rule is promoted to a "proven insight" without criteria;
- owner can inspect evidence behind each learning item.

### Stage 7 — Staging acceptance and controlled release

**Цель:** verify the full system without risking Production data or live Instagram.

Работы:
- deploy code only through normal PR/CI and dedicated Staging;
- use separate Staging D1/R2/Worker/AI and dedicated test credentials;
- use anonymized/fixture commerce dataset or separate Staging store credentials;
- test all roles and admin routes;
- run actual Workers AI acceptance for RU / UZ Latin / EN;
- validate spend/analytics endpoints only if configured;
- test failures, timeout, malformed provider output, rate limits, stale connector, duplicate sync;
- validate dashboard at desktop/mobile;
- produce explicit acceptance report and unresolved blockers;
- make Production release a separate owner decision.

Критерии:
- CI fully green;
- all critical unit/contract/integration tests green;
- Staging authenticated smoke tests pass;
- no Production secrets in Staging;
- no Instagram posts or Meta Ads campaigns created in acceptance;
- migrations reviewed and safely mirrored;
- rollback/recovery notes documented;
- explicit release approval obtained before Production deployment.

## 5. Workstream breakdown

| Workstream | Primary owner responsibility | Main dependencies |
|---|---|---|
| Product/API discovery | Verify requirements and external contracts | Current repo + GlowRush shop repo |
| Brand Intelligence | Define schema, editor workflow and context | Current product catalog + brand facts |
| Commerce connector | Implement secure read-only integration | Order API/auth/status/UTM contract |
| Analytics | Deterministic KPI aggregation and UI | Commerce data + Meta Insights |
| AI orchestration | Task router, context, prompts, validators | Brand + analytics schemas |
| Strategist/Campaigns | Structured plans and workflow | Reliable Brand Intelligence + analytics |
| Content Studio | Formats and draft lifecycle | Existing caption/ideas/calendar/approvals |
| Creative Director | Storyboards and visual direction | Content schemas, provider decision if media gen |
| QA/release | Regression + Staging acceptance | All previous workstreams |

## 6. Technical design tasks before each migration

For every database change:
1. Re-read current schema and migration history on the target branch.
2. Check production/staging migration file parity and live migration state.
3. Prefer extending existing entities where semantics match.
4. Add only the smallest required additive migration.
5. Add indexes based on actual query patterns.
6. Ensure migration is safe for existing rows and can be validated in Staging.
7. Never reuse staging baseline migrations on Production.
8. No Production migration/deploy in a planning or implementation PR unless a separate release is explicitly authorized.

Candidate tables and columns are described in Architecture v1.0 and must not be auto-created wholesale.

## 7. Testing strategy

### Unit tests
- input validators;
- output normalizers;
- schema parsing;
- status mapping;
- order revenue/return math;
- attribution precedence and unknown bucket;
- idempotency;
- permission matrix;
- source freshness and data gaps;
- prompt version and task routing.

### Contract tests
- e-commerce pagination and status schema;
- product ID mapping;
- Meta Insights request/response parsing;
- Workers AI structured output variants;
- connector error/timeouts/rate limiting.

### AI regression
- RU, UZ Latin, EN;
- current GlowRush products only with known facts;
- missing/contradictory product details;
- promo/price/stock not present;
- cosmetics claims restrictions;
- short vs long content;
- Feed/Reels/Stories/Carousel;
- prompt injection inside user/product/competitor data;
- no PII/secret leakage.

### Integration/UI
- authorized/unauthorized roles;
- create/edit/approve/archive artifact;
- save draft into existing campaign/planner;
- analytics periods and timezone;
- empty/loading/stale/error states;
- retry without duplicate writes;
- responsive dashboard.
- Staging-only acceptance with separate credentials.

### Finance/analytics golden tests
Maintain deterministic fixtures with expected:
- created, confirmed, fulfilled, cancelled, returned order counts;
- gross, discount, refund and net values;
- units sold/net units;
- first/last touch attribution;
- promo code influence;
- unknown-source share;
- attribution coverage;
- conversion rate denominator and period.

The model must never calculate source-of-truth totals from natural language. Use the expected deterministic numbers in the prompt and validate the displayed figures outside the model.

## 8. Security and release checklist

- [ ] e-commerce credential is read-only and server-side.
- [ ] no PII passed to AI or written into normal logs.
- [ ] no secrets in GitHub, source, fixtures or prompts.
- [ ] role/permission matrix tested for every new route.
- [ ] user/product/competitor text treated as untrusted data.
- [ ] AI output schema and policy validators enabled.
- [ ] no automatic Instagram publishing.
- [ ] no automatic Ads launch or budget change.
- [ ] no orders/products/prices/discounts/stock writes.
- [ ] D1 migrations additive and reviewed.
- [ ] Staging isolation and migration parity verified.
- [ ] CI green.
- [ ] Staging live AI acceptance complete.
- [ ] owner approves Production release separately.

## 9. Project board suggestion

Use PRs sized around independently testable capabilities. Suggested order:

1. `docs: finalize AI Marketing Hub product/data contracts` — Stage 0.
2. `feat: add versioned GlowRush Brand Intelligence` — Stage 1.
3. `feat: add read-only GlowRush commerce connector` — Stage 2.
4. `feat: add sales-first commerce analytics` — Stage 3 foundations.
5. `feat: add AI analytics explanations` — Stage 3 AI.
6. `feat: add AI marketing strategy drafts` — Stage 4 Strategist.
7. `feat: link AI campaign briefs to Growth Hub` — Stage 4 Campaign Manager.
8. `feat: expand Content Studio formats` — Stage 5.
9. `feat: add Creative Director storyboard workflows` — Stage 5.
10. `feat: add evidence-based campaign learning` — Stage 6.
11. `test: complete Marketing Hub staging acceptance` — Stage 7.

Do not create one giant PR for all stages. Each PR should have a clear scope, tests, migrations if needed, screenshots for UI and a rollback note.

## 10. What is deliberately out of scope for the first MVP

- Autonomous public posting to Instagram.
- Autonomous creation or launch of Meta Ads.
- Changing ad budgets.
- Editing orders, product prices, promotions or stock.
- Customer-level profiling with PII.
- Claims about individual customer skin/health.
- Invented ROAS/CPA without verified ad spend.
- Automated competitor scraping that violates platform rules or relies on inaccessible data.
- Full generative video/image pipeline before provider and rights review.

## 11. Release gates and success measures

### MVP acceptance
- [ ] Brand facts and restrictions are versioned and sourced.
- [ ] Read-only shop data contract has been verified.
- [ ] Sales and net revenue calculations match golden fixtures and shop source.
- [ ] Unknown attribution is visible and is not reassigned.
- [ ] Social and commerce analytics are distinguishable and connected only through valid signals.
- [ ] AI strategy and analysis separate facts, hypotheses and recommendations.
- [ ] Content drafts use existing workflow without replacing current features.
- [ ] RU/UZ Latin/EN quality tests pass.
- [ ] PII, secret and prompt-injection tests pass.
- [ ] Staging acceptance report is complete.

### Business measurement after launch
Track separately:
- orders created / confirmed / fulfilled / cancelled / returned;
- net revenue and net units;
- conversion rate with stated denominator;
- share of attributed orders and unknown source;
- campaign revenue where attribution exists;
- content reach/views/engagement as diagnostic signals;
- approval rate and time to approved content;
- recommendation adoption and results.

Success is evaluated across comparable periods, with seasonality and traffic changes noted. Do not attribute a sales increase to AI without a credible experiment or other defensible evidence.

## 12. Current execution state — Stage 0 completed

The cross-repository Stage 0 audit is complete for the currently accessible source snapshots. Read:
- [Stage 0 technical audit](GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md)
- [Architecture v1.0](GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md)
- [New-chat handoff](GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md)

Confirmed:
- Shop source repository identified: `hh16commits/glowrush-app` (private).
- Its current audited main has real Order, OrderItem, Payment, Delivery, Refund, RefundItem, CouponRedemption and FinanceTransaction entities.
- Social has catalog-only integration, not an order/revenue connector.
- Shop has no machine-to-machine read-only marketing export endpoint in the audited main snapshot.
- Shop checkout/order schema does not currently persist UTM, first-touch, last non-direct or referrer attribution.
- Shop Finance/order integration test CI is failing on the void-returning PostgreSQL advisory lock query through Prisma `$queryRaw`.

Do not restart product discovery and do not repeat confirmed owner decisions D1–D4.

## 13. Current execution state and next sequence

### PR A — Shop Finance advisory-lock fix is implemented and under CI

- Shop PR: [#17](https://github.com/hh16commits/glowrush-app/pull/17).
- Branch: `fix/finance-advisory-lock-prisma-void`.
- Latest PR HEAD at this update: `31dde1baf24cbbf4e35baf1fa7e332df6c1c073a`.
- The Finance helper now returns a scalar result while retaining transaction-scoped advisory locks for both default sales and historical suspense accounts.
- Integration tests cover simultaneous payment confirmations and concurrent historical-refund account creation plus idempotent replay.
Last checked: **2026-12-12 05:07 UTC**.

- CI run #48933707061 (run #186; intermediate commit `9304cd2be36ecd044f8d89cb7a2755adec92973e`) is **in progress**. Dependency installation and test-database migrations passed; `npm test` is still running; auth HTTP, TypeScript and Cloudflare build are pending.
- CI run #48933797241 (run #187) is **pending** and targets the exact current PR HEAD `31dde1baf24cbbf4e35baf1fa7e332df6c1c073a`; it is queued behind the workflow's shared test-database concurrency group.
- Historical baseline: Shop CI run #185 spent about 31.5 minutes in `npm test` before reporting the original advisory-lock failures. Several minutes in the current test step alone is not evidence of a hang; do not cancel or rerun solely for runtime.
- Social documentation PR #34 remains open and unmerged. Its CI run #48934112079 passed for the then-current head `fc3302c23425033ebe653da0a0422e70d997fc51837ca522c0808c0fc51bf329`; any new docs commit must receive a fresh CI check.

**Do not mark PR A complete or merge it until the CI run for the exact latest HEAD passes PostgreSQL integration tests, customer-auth HTTP tests, TypeScript and Cloudflare build.** Inspect logs and fix failures on the same branch.

### Next PRs after PR A is green and reviewed

1. **Shop attribution PR:** design and persist first-touch and last non-direct attribution at first-party session/checkout level, including privacy/consent, direct-visit behavior, retention and attribution-window decisions. Stage 0 found no cookie-consent manager; do not repurpose authentication cookies or add ad pixels. Legal pages remain draft and require review.
2. **Shop export API PR:** implement a dedicated authenticated GET-only machine-to-machine export/event endpoint. Whitelist fields; no customer PII, payment proofs, delivery address or staff identifiers. Cursor must reliably cover order, delivery, payment and refund events.
3. **Social connector PR:** add a server-side Worker connector, dedicated Worker secret, idempotent event sync, source freshness and D1 storage of only redacted marketing facts.
4. **Deterministic commercial analytics PR:** build fulfilled counts, cash receipt/refund totals, merchandise/delivery split, cancellation/refund funnel, coupon/UTM attribution and coverage with golden tests.
5. **AI Analytics / Strategist PRs:** only after the deterministic data layer is accepted, add sourced explanations, hypotheses and marketing recommendations.

Before starting each PR, refresh both repositories' current main and CI; do not rely on commit hashes in this document as future HEADs.

No Production deployment, migration, live data extraction or Instagram publishing is authorized by this documentation update.


---

## 14. Current execution state — Stage 1 Brand Intelligence foundation merged (2026-12-12)

### Completed
- Social PR #51 merged into main commit dbdbff1fd7959ee2b165a5c062d6ef7df7507744dc19025e997d8356b3df3f82.
- Brand Profile, Brand Facts, evidence/source metadata, profile/fact history, claim-policy guardrails and shared Brand Context Builder are implemented.
- Existing AI Caption and Content Ideas consume the published Brand Context; draft profiles are not consumed by AI.
- Integrated Brand Intelligence workspace exists within the existing Dashboard with owner/admin write and other team roles read-only.
- Post-merge CI run #48985508512 passed npm run check, 229 tests and the normal Staging smoke.
- Staging D1 migration ledger advanced through 0013 and the two Brand Intelligence tables were verified.
- Staging Worker #19 is active at 100% with the Staging-only D1/R2/AI bindings. Post-deployment Cron invocations for version #19 completed with outcome=ok.

### Still required before Stage 1 is accepted as operationally complete
- Confirm a public browser GET of / and /health on Staging version #19.
- Configure a dedicated Staging-only admin secret (do not copy Production keys).
- Execute authenticated Staging acceptance: profile draft/publish, fact create/update/archive, RBAC matrix, and one non-publishing AI Caption and Content Ideas generation.
- Review the rendered Brand Intelligence workspace at desktop and mobile widths.
- Do not deploy PR #51 to Production until these acceptance checks pass and a separate Production release is approved.

### Next product sequence
1. Complete Stage 1 Staging acceptance.
2. Seed the Brand Profile and initial facts from actual owner-confirmed GlowRush materials, marking each fact with its source and evidence status. Do not infer product properties or medical/cosmetic claims.
3. Extend the shared Context Builder and evidence tests if acceptance reveals gaps.
4. Continue Stage 2 only when the Shop read-only API contract and privacy/data-location gates are approved; do not route through the dormant legacy orders API.


---

## 15. Stage 1 acceptance update — Staging public smoke complete (2026-12-12)

Post-deployment CI run #48986452835 on main commit 2d35a3bbee0e8adc8b0cf171f873953b326fc3abd34dccdc00e57a9beb7364e1 passed:
- npm run check;
- 232/232 tests, including real Worker.fetch Brand Intelligence authorization/RBAC tests;
- staging-smoke after Staging Worker #19 deployment. The smoke checks GET /, GET /health, and unauthenticated GET /admin/health and /admin/session.

The public Staging runtime and unauthenticated fail-closed admin boundary are therefore verified. Authenticated Brand Intelligence CRUD and live Workers AI acceptance remain pending because no dedicated Staging SOCIAL_ADMIN_API_KEY exists. Do not copy Production credentials to Staging or remove the guard.

Stage 1 code and schema are merged and deployed to isolated Staging. Do not mark operational acceptance complete until the Staging-only authenticated tests and desktop/mobile UI review pass. Production remains unchanged.
