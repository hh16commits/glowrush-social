# GlowRush AI Marketing Hub — обязательная точка продолжения

> **Цель файла:** новый чат должен продолжить проект с текущего состояния, а не начинать discovery заново.  
> **Дата:** 2026-12-12 (UTC+5)  
> **Repo:** \`hh16commits/glowrush-social\`  
> **Документационный PR:** [PR #34](https://github.com/hh16commits/glowrush-social/pull/34)

## 1. Читать в таком порядке

1. **Этот файл** — контекст, утверждённые решения и следующая задача.
2. [Architecture v1.0](GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md) — целевая архитектура, модули, data flows, privacy, attribution, technical boundaries.
3. [Implementation Plan](GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md) — этапы, приоритеты, workstreams, Definition of Done и PR sequence.
4. [Discovery Plan](GLOWRUSH_AI_MARKETING_HUB_PLAN.md) — исторический discovery и исходный аудит. Его старые вопросы A/B/C и незакрытые формулировки заменены согласованными решениями ниже и в Architecture v1.0.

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

## 5. Что уже есть в коде (code-level snapshot)

Базовый \`main\` на момент создания discovery PR:
\`3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e\` (2026-12-12).

Подтверждённые текущие возможности:
- Caption Assistant с Feed/Reels/Story и RU/UZ Latin/EN, переводом, CTA/hashtags/story overlay, styles, variants/favorites.
- Content Ideas с JSON normalization.
- Growth Hub с campaign records, competitor notes, hashtag library, scheduling insights, content recycling, team roles and approvals.
- Existing Instagram Insights/social analytics, snapshots and comparisons.
- Dashboard, calendar/planner, media library and existing guarded publishing workflow.
- Cloudflare Worker + D1 + R2 + Workers AI; isolated Staging config exists.
- Main has migrations \`0001\`–\`0012\` under \`db/migrations\`; before further schema work inspect Staging counterparts and live migration state.

What is **not verified as implemented**:
- GlowRush shop orders/revenue connector in Social.
- Confirmed order API/auth contract/status mapping.
- UTM first/last touch persisted for shop orders.
- unified Brand Intelligence layer.
- AI strategist on commercial data.
- AI analytics joining real orders to social campaigns.
- live quality acceptance of all AI flows in RU/UZ/EN.

Known catalog endpoints from prior code audit:
- \`GET https://glowrush.uz/api/products/by-ids?ids=...&locale=...\`
- \`GET https://glowrush.uz/api/search/suggest?q=...&locale=...\`

These product routes do **not** prove that an order endpoint exists. Never invent order API URLs. Search the actual GlowRush shop repo/source and verify its contract.

## 6. Current GitHub documentation state

PR #34:
- URL: https://github.com/hh16commits/glowrush-social/pull/34
- Branch: \`docs/ai-marketing-hub-discovery\`
- Base: \`main\`
- Purpose: documentation-only planning and architecture.
- The PR must remain separate from any application code change.
- At the last verification \`main\` HEAD was \`3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e\`; verify again before the next commit/PR action.

This branch contains or is intended to contain:
- \`docs/GLOWRUSH_AI_MARKETING_HUB_PLAN.md\`
- \`docs/GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md\`
- \`docs/GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md\`
- \`docs/GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md\`

Do not assume the documentation PR has been merged. Check its live state.

## 7. Exact next task — continue from Stage 0

**Do not ask the owner to reselect A/B/C. Do not repeat D1–D4. Do not start writing product features yet.**

Perform Stage 0 from the Implementation Plan:

1. Fetch current repository metadata and latest main commit/CI.
2. Inspect current \`worker.js\`, \`caption-assistant.js\`, \`growth-workspace.js\`, \`dashboard-ui.js\`, tests, all D1 migrations, Staging config and README.
3. Produce a factual matrix: implemented / partial / missing / unverified.
4. Find the GlowRush e-commerce repository/API implementation and locate the actual read-only orders, order-items, status, refunds and UTM tracking contract.
5. If a relevant shop repository is not connected/available, search the connected GitHub repositories and report exactly what access/source is missing. Do not guess endpoints.
6. Define the minimal integration contract, data minimization plan, money/status mapping, pagination and incremental sync.
7. Map existing Growth Hub/analytics entities and routes to the future modules; identify where reuse is possible.
8. Return one concise but complete Stage 0 report with blockers and recommended next PR breakdown.

Only ask the owner a question if a genuine product decision cannot be resolved from existing files or by proposing a safe default. No long questionnaire.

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

\`\`\`text
Продолжаем GlowRush AI Marketing Hub в репозитории hh16commits/glowrush-social.

Сначала прочитай целиком:
1) docs/GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md
2) docs/GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md
3) docs/GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md
4) docs/GLOWRUSH_AI_MARKETING_HUB_PLAN.md

Не начинай discovery заново и не задавай повторно согласованные вопросы D1–D4. Сначала проверь актуальный main и CI, затем выполни Stage 0: полный аудит текущего Social-кода и найди реальный read-only GlowRush shop orders/refunds/UTM API contract. Никаких выдуманных endpoints. Подготовь matrix implemented/partial/missing/unverified и следующий план PR. Пока не меняй Production, не запускай миграции и ничего не публикуй в Instagram.
\`\`\`
