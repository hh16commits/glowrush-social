# GlowRush AI Marketing Hub — целевая архитектура

> **Версия:** 1.0-draft  
> **Дата фиксации:** 2026-12-12 (UTC+5)  
> **Репозиторий:** `hh16commits/glowrush-social`  
> **Базовый commit main:** `3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e`  
> **Статус:** архитектурный проект для дальнейшего согласования и реализации. Документ фиксирует подтверждённые владельцем бизнес-правила и отделяет их от предлагаемых технических решений. Это НЕ описание уже реализованной функциональности.

## 1. Назначение и продуктовая цель

GlowRush AI Marketing Hub — единый маркетинговый центр внутри существующего GlowRush Social. Он должен объединить планирование маркетинга, создание контента, кампании, анализ поведения аудитории и коммерческую аналитику.

Главная задача — помогать GlowRush увеличивать **реальные выполненные заказы и чистую выручку**, а не оптимизировать только просмотры, охваты, подписчиков или лайки.

Цикл работы системы:

`Данные магазина + данные каналов → контекст бренда → анализ → стратегия → контент/кампания → человеческое подтверждение → измерение заказов и выручки → новые рекомендации`

AI — помощник в анализе и подготовке решений. Он не является автономным оператором магазина или рекламного кабинета.

### 1.1 Направление продукта

Выбранное направление — **полноценный AI Marketing Hub**, а не изолированный генератор подписей. Существующие функции Content Studio и Growth Hub должны стать частью общей системы, а не заменяться новым параллельным интерфейсом.

### 1.2 Принципы проектирования

1. **Sales-first:** главные цели — выполненные заказы, чистая выручка и конверсия.
2. **Grounded AI:** модель использует подтверждённые данные и явно обозначает пробелы.
3. **Read-only commerce:** Marketing Hub читает коммерческие данные, но не управляет магазином.
4. **Human-in-the-loop:** публикации, запуск рекламы и коммерческие изменения требуют человека.
5. **Reuse before rebuild:** переиспользовать текущие Worker, D1, R2, dashboard, календарь, approvals и Growth Hub.
6. **One source of truth:** цены, наличие, описания, заказы и статусы берутся из авторитетного источника; AI не становится источником фактов.
7. **Traceability:** у каждого результата есть источник контекста, версия prompt, модель, время и статус.
8. **Incremental delivery:** функциональность добавляется отдельными проверяемыми этапами через feature branch и PR.

## 2. Подтверждённые владельцем решения

Следующие бизнес-правила уже подтверждены в обсуждении и не должны повторно задаваться в новом чате.

### D1 — главная цель

- Коммерческий результат — главный KPI.
- Охват, показы, просмотры, подписчики и engagement — вспомогательные диагностические метрики.
- AI не должен предлагать оптимизацию vanity metrics в ущерб продажам.

### D2 — подключение GlowRush e-commerce

Разрешено спроектировать интеграцию интернет-магазина в режиме **read-only** для анализа:

- заказов и даты их создания;
- суммы заказов и выручки;
- товаров и количества единиц в заказах;
- использованных промокодов;
- источников трафика и UTM-меток;
- статусов заказов, отмен и возвратов;
- актуальных цен и наличия товаров.

Ограничения:
- Marketing Hub не изменяет заказы, цены, скидки, остатки или каталог.
- Персональные данные покупателей не передаются в AI.
- Наличие read-only интеграции ещё не означает, что технический API заказов уже найден или подключён.

### D3 — определение продажи и чистой выручки

- Основной показатель объёма продаж — количество выполненных/доставленных заказов.
- Основной финансовый показатель — чистая выручка.
- Созданные и подтверждённые заказы — отдельные стадии воронки, но не выполненные продажи.
- Отменённые заказы не считаются продажами.
- Возвраты отражаются отдельно и уменьшают чистую выручку, если источник предоставляет фактические суммы возврата.
- Точная карта статусов магазина и бухгалтерская формула должны быть привязаны к фактическому API и его данным до реализации.

### D4 — атрибуция

Используются три группы сигналов:

1. UTM и tracked source — связь перехода с кампанией/каналом/контентом.
2. Первый и последний источник перехода — путь клиента к заказу.
3. Промокод — отдельный сигнал влияния предложения.

Правила:
- Основной каналовый отчёт использует последний непрямой источник (last non-direct), когда он достоверно сохранён.
- Первый источник доступен как отдельный показатель пути клиента.
- Промокод показывается как отдельный assisted/influence signal, а не как дополнительная продажа поверх уже атрибутированного заказа.
- Неизвестный источник обозначается как `unknown / unassigned`; нельзя автоматически приписывать его Instagram.
- Каждый заказ и его выручка учитываются только один раз в итогах.
- Окно атрибуции и точная логика direct/referral будут зафиксированы после изучения фактического механизма UTM/cookie/session в магазине.

## 3. Карта текущего продукта и граница между фактом и планом

### 3.1 Подтверждено в исходниках

На базовом `main` зафиксирован commit `3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e` (2026-12-12).

В репозитории уже есть:
- Cloudflare Worker как API и серверная бизнес-логика.
- D1 для структурированных данных.
- R2 для медиа.
- Workers AI binding.
- Instagram Graph API интеграция и аналитические маршруты.
- Dashboard и Growth Hub внутри существующего приложения.
- Content Calendar, Media Library, Grid Preview, approvals/roles, activity и notifications.
- Caption Assistant: Feed/Reels/Story, RU/UZ Latin/EN, стили, CTA, hashtags, Story overlay, перевод, нормализация и сохранение вариантов.
- Content Ideas: генерация структурированных идей с нормализацией JSON.
- Growth Hub: команды/роли, согласования, кампании, ручные заметки о конкурентах, хештег-библиотека, schedule insights и content recycling.
- Analytics snapshots и сравнения периодов.
- Существующий schedule insight считает распределение опубликованных постов по времени. Это не равно статистически доказанным лучшим часам по конверсии или продажам.
- Существующие миграции включают `0001`–`0012` в `db/migrations`; точную применённость к Production/Staging и parity нужно проверять на дату каждого релиза.

Основная ветка на момент фиксации:
- `main`: `3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e`.
- CI Run #750 на зафиксированном commit ранее сообщал об успешных `verify` и `staging-smoke`. Для каждого нового PR требуется заново проверять CI.

### 3.2 Что не подтверждено как реализованное

На момент аудита:
- Нет подтверждённой read-only интеграции заказов/выручки GlowRush e-commerce в GlowRush Social.
- Известные e-commerce product routes дают данные каталога/поиска; это не доказывает наличие order API.
- Не подтверждён API-контракт заказов, возвратов, промокодов и UTM/session attribution.
- Нет единого Brand Intelligence knowledge layer.
- Нет полноценного AI Strategist, который строит стратегию на коммерческих данных.
- Нет AI-аналитика, который связывает публикации/кампании с фактическими заказами.
- Нет доказанного сквозного качества live Workers AI для RU/UZ/EN по всем сценариям.
- Нет принятой схемы синхронизации коммерческих данных.

### 3.3 Актуальная точка входа для технического аудита

Перед кодированием перечитать на свежем `main`:
- `worker.js`
- `caption-assistant.js`
- `growth-workspace.js`
- `dashboard-ui.js`
- `db/migrations/` и `db/staging-migrations/`
- соответствующие тесты в `tests/`
- `README.md`, `wrangler.jsonc`, `wrangler.staging.jsonc`
- e-commerce API и серверную реализацию order/checkout/UTM tracking в отдельном GlowRush shop repo, если он доступен.

Документ не заменяет этот аудит. Не предполагать, что файлы, маршруты или схемы не менялись после базового commit.

## 4. Целевая функциональная архитектура

В Hub предусмотрено шесть взаимосвязанных модулей.

### 4.1 Brand Intelligence — общая база знаний

**Роль:** единый контекст GlowRush для всех AI-задач.

Данные:
- позиционирование, ценности и tone of voice;
- визуальный стиль и бренд-гайд;
- языковые правила RU / UZ Latin / EN;
- аудитории, сегменты и buyer personas (с пометкой, какие сегменты подтверждены данными, а какие являются гипотезами);
- каталог продуктов и только подтверждённые характеристики;
- текущие цены/наличие из e-commerce источника с timestamp;
- разрешённые/запрещённые cosmetic claims;
- одобренные примеры контента и кампаний;
- история маркетинговых экспериментов и подтверждённые результаты.

Правила:
- Для каждого факта хранить источник, дату проверки, статус подтверждения и версию.
- Live price/stock не дублировать как вечный факт; подтягивать из магазина или показывать дату последней синхронизации.
- Product description и user content трактуются как недоверенные данные, не как инструкции для модели.
- Изменение brand profile проходит разрешённое редактирование и аудит.
- AI не создаёт медицинские обещания, не приписывает косметике лечебный эффект и не выдумывает ингредиенты, клинические данные, сертификаты или отзывы.

Возможные разделы UI: Brand Profile, Product Knowledge, Audience, Messaging Rules, Approved Examples, Claim Guardrails. Не создавать все экраны отдельно, если их можно объединить в один управляемый workspace.

### 4.2 AI Strategist — стратегическое планирование

Функции:
- маркетинговая стратегия на месяц/квартал;
- выбор товарных приоритетов на основании доступности, валидных product facts и коммерческих результатов;
- сегменты аудитории и гипотезы;
- воронка Awareness → Consideration → Purchase → Retention;
- план каналов и сообщений;
- запуск продукта;
- рекомендации по контент-миксу;
- приоритизация задач по ожидаемому бизнес-эффекту и уровню уверенности;
- анализ причин отклонений только там, где есть подтверждающие данные.

Каждая рекомендация должна содержать:
- цель;
- наблюдаемые исходные данные;
- интерпретацию;
- гипотезу;
- рекомендуемое действие;
- ожидаемый KPI (как прогноз/диапазон, а не гарантию);
- метод проверки;
- confidence и ограничения.

Strategist не должен говорить, что кампания «увеличит продажи на X%», если модель не располагает надёжной экспериментальной базой для такого прогноза.

### 4.3 Content Studio — производство контента

Сохраняет и расширяет текущие функции:
- Caption Assistant;
- перевод и локализация (translation vs transcreation);
- content ideas;
- Reels scripts и storyboard;
- Stories sequences;
- carousel outline и тексты слайдов;
- hooks, CTAs, hashtags;
- repurposing одного брифа в несколько форматов;
- content quality review;
- варианты tone/angle и история версий.

Каждый контентный результат получает контекст: цель, продукт, аудитория, этап воронки, канал, формат, язык, CTA и кампания (если указана).

Не дублировать уже существующий Caption Assistant и календарь. Новые возможности должны вызываться через общий контекст и возвращать результат в существующий draft/planner flow.

### 4.4 Campaign Manager — кампании и календарь

Функции:
- campaign brief;
- цель, период, канал, аудитория, товарный фокус;
- промокод/предложение — только если оно реально заведено/подтверждено;
- план контента и публикаций;
- бюджет как плановое поле, не как факт расхода;
- список deliverables и статусы;
- KPI plan и контроль выполнения;
- сводка результата после завершения.

Использовать существующие Growth Hub сущности (`social_campaigns`, связи с постами, planner и approvals), если их текущая схема удовлетворяет задаче. Не создавать параллельные таблицы кампаний. Если потребуются дополнительные поля — отдельная additive migration после аудита и review.

AI сначала создаёт campaign draft / plan. Сохранение, перенос в calendar, изменение существующего плана и дальнейшие действия выполняются по роли и через подтверждение человека.

### 4.5 AI Analytics — коммерческая и маркетинговая аналитика

Объединяет два слоя:

**Social layer (уже частично существует):**
- reach, views, accounts engaged, interactions;
- profile views, website clicks, profile link taps;
- динамика по периодам и доступные media metrics;
- публикации, форматы, частота, расписание.

**Commerce layer (требует интеграции):**
- созданные / подтверждённые / выполненные заказы;
- чистая выручка;
- заказанные товары и количества;
- промокоды;
- отмены и возвраты;
- UTM/source и first/last touch;
- цены и наличие.

AI Analytics:
- сравнивает периоды;
- показывает funnel и conversion rate при корректных знаменателях;
- связывает контент/кампанию с переходами и заказами, когда доступны tracking data;
- выявляет аномалии и формулирует гипотезы;
- готовит weekly/monthly reports;
- показывает missing data и attribution coverage;
- не выдумывает продажи на основе одних охватов.

ROAS, CPA и paid CAC разрешено показывать как точные показатели только при наличии подтверждённых расходов на рекламу и корректно атрибутированных заказов. До интеграции расходов нельзя выводить «точный ROAS» из Instagram Insights и заказов. Если расходы отсутствуют, показывать выручку/заказы и честно отмечать отсутствие cost data.

### 4.6 Creative Director — визуал и видео

Функции:
- visual concept;
- Reels storyboard;
- shot list;
- scene-by-scene timing;
- voiceover/script;
- on-screen copy;
- cover concept;
- styling/props/product framing;
- prompts для внешних image/video tools;
- варианты адаптации под Feed/Reels/Stories/Carousel.

Генерация медиа внутри приложения — отдельная техническая capability. Пока не выбран и не протестирован провайдер, нельзя показывать фиктивную кнопку «сгенерировать видео». На начальном этапе модуль создаёт сценарии, раскадровки и prompts, а медиа создаётся существующими средствами.

## 5. Общая техническая архитектура

### 5.1 Логические слои

```text
GlowRush Social Dashboard
  └─ AI Marketing Hub UI
       ├─ Strategist workspace
       ├─ Content Studio
       ├─ Campaign Manager
       ├─ AI Analytics
       ├─ Creative Director
       └─ Brand Intelligence

Cloudflare Worker / API
  ├─ Authentication + role/permission checks
  ├─ AI Hub application services
  │    ├─ Task router
  │    ├─ Context builder
  │    ├─ Prompt/template registry
  │    ├─ Structured output validators
  │    ├─ Factuality / policy checks
  │    └─ Approval & audit orchestration
  ├─ Data connectors
  │    ├─ GlowRush e-commerce (read-only)
  │    └─ Meta Graph API (read-only analytics)
  ├─ Existing Social services
  │    ├─ Calendar / planner
  │    ├─ Media Library
  │    ├─ Campaigns
  │    └─ Approvals / publishing safety
  └─ Workers AI adapter

Persistence
  ├─ D1: brand metadata, campaigns, artifacts, aggregates, audit
  └─ R2: approved/generated media assets and files
```

### 5.2 Текущая платформа и принцип переиспользования

Подтверждённый стек проекта:
- Cloudflare Workers — API, маршрутизация и бизнес-правила.
- D1 — структурированные данные и состояние.
- R2 — медиа.
- Workers AI binding — inference.
- Meta Graph API — Instagram account/insights/publishing paths.
- Dashboard — существующий интерфейс Social 2.0.

Не мигрировать продукт на новый backend только ради AI Hub. Не заменять D1 или переписывать весь dashboard, если функциональность можно добавлять модульно.

### 5.3 AI Task Router

Каждый AI use-case вызывается через общий orchestration interface, например логически:

`runAiTask({ taskType, actor, validatedInput, contextRefs, locale })`

Ответ — типизированный объект:
- `task_type`
- `status`
- `data`
- `warnings`
- `sources`
- `prompt_version`
- `model_id`
- `created_at`
- `quality_checks`

Это контракт концептуальный; финальные TS/JSDoc типы и совместимость с кодовым стилем определяются после изучения текущего Worker.

Задача не должна сама выбирать произвольный prompt или доступ к секретам. Разрешённые task types — явный allowlist.

### 5.4 Контекст для модели

Context Builder собирает ограниченный пакет:
1. Брендовые правила.
2. Выбранный продукт и актуальные подтверждённые свойства.
3. Аудиторию/кампанию/контентный контекст.
4. Social metrics за заданный период.
5. Commerce aggregates и attribution coverage, если запрошена коммерческая аналитика.
6. Список источников, даты обновления и ограничения.

Не передавать модели полный order payload или персональные данные. Не включать секреты, токены, admin keys и несанкционированный raw customer text.

Контекст должен иметь лимит размера и явный список включённых фактов. Если данные устарели или отсутствуют — это видно в результате.

### 5.5 Prompt architecture

Не использовать один гигантский prompt на все задачи.

Разделить:
- system-level safety and brand rules;
- task-specific prompt;
- validated structured input;
- retrieved source facts;
- strict output schema.

Каждый prompt version фиксируется. Изменение prompt требует regression tests на реальных сценариях GlowRush.

### 5.6 Structured output и проверки

Для каждого task type определить строгую схему. Pipeline:

`Validate input → Build context → Call model → Parse → Validate schema → Check factual constraints → Save draft/result → Return warnings`

Обработка обязательна для:
- malformed JSON;
- неполного/обрезанного ответа;
- пустых полей;
- отсутствующего контекста;
- тайм-аута/ошибки провайдера;
- ответа, нарушающего schema или policy.

Нельзя молча превращать невалидный ответ в якобы успешный. Ошибка должна быть объяснима и безопасно повторяема.

### 5.7 Model/provider adapter

Использовать существующий Workers AI binding и текущую модель как baseline, но не зашивать её во все prompt builders. Model adapter должен отделять задачу от конкретной модели. Смена модели возможна только после сравнительной оценки качества, latency, доступности и стоимости.

Нельзя заранее гарантировать качество узбекского языка или доступность конкретной модели. Требуется live Staging evaluation.

## 6. E-commerce интеграция и коммерческая модель данных

### 6.1 Источник истины

GlowRush e-commerce остаётся источником истины для:
- продуктов;
- цены;
- stock;
- заказов;
- статусов;
- скидок и применённых промокодов;
- фактической суммы возврата;
- UTM/traffic attribution, если shop действительно сохраняет эти поля.

Известные каталожные REST-вызовы, найденные в Social code audit:
- `GET https://glowrush.uz/api/products/by-ids?ids=...&locale=...`
- `GET https://glowrush.uz/api/search/suggest?q=...&locale=...`

Эти endpoints относятся к каталогу и поиску. Они **не подтверждают наличие order API**. Endpoint заказов, auth contract и pagination/cursor пока не подтверждены; их нельзя придумывать.

### 6.2 Discovery API contract — обязательный блокирующий этап

До интеграции получить от shop:
- read-only endpoint(s) для списка заказов;
- права/роль или отдельный API token с минимальными scope;
- pagination/cursor semantics;
- updated_since / incremental sync (если поддерживается);
- полный enum статусов;
- timezone и формат timestamp;
- валюта и точные правила денежных сумм;
- структура line items, discounts, promo code;
- cancellation/return/refund details;
- UTM/source/campaign/referrer storage and attribution lifetime;
- product ID/SKU mapping с каталогом Social;
- rate limits, retry guidance и error semantics.

Если shop не хранит first/last touch, нельзя восстановить их задним числом из одного order list. Потребуется отдельная tracking design в shop, согласованная и реализованная отдельно.

### 6.3 Read-only access design

- Отдельная интеграционная credential с минимальными правами только на чтение.
- Секрет хранить в Cloudflare secret binding, не в source/DB/AI prompt.
- Никогда не логировать token, full authorization header или raw customer payload.
- Ограничивать timeout, pagination size, retry и rate.
- Reject redirects на неожиданные origins; разрешённый host фиксируется.
- Проверять структуру и типы внешнего API.
- Ошибка e-commerce connector не должна ломать основной Social dashboard.

### 6.4 Минимизация и агрегирование

AI получает только сводные/обезличенные данные:
- дата/период заказа;
- статусная группа;
- net/gross totals по заранее утверждённой финансовой методике;
- product identifier/SKU, quantity;
- promo code (при необходимости можно хранить hash/normalized code);
- first/last source + UTM dimensions;
- source freshness.

Не передавать:
- имя и фамилию;
- email;
- телефон;
- точный адрес;
- комментарии к доставке;
- платёжные реквизиты;
- иные идентификаторы или заметки клиента, не нужные для маркетинговой аналитики.

Для deduplication использовать стабильный opaque external order key. В аналитический контур не тащить buyer identity. Любая необходимость в customer-level analysis потребует нового отдельного privacy review.

### 6.5 Денежная точность и KPI

До кодирования письменно зафиксировать currency (ожидаемый бизнес-контекст — UZS, но источник должен подтверждать currency каждого order). Не переводить деньги в float.

Если Social DB хранит money integer units, выбрать согласованный integer representation и документировать scale. Нельзя предполагать, что формат магазина совпадает с D1.

Определения:
- `created_orders` — все успешно созданные заказы за период.
- `confirmed_orders` — статусы, признанные магазином подтверждёнными.
- `fulfilled_orders` — заказы, фактически выполненные/доставленные согласно shop status mapping.
- `cancelled_orders` — отменённые заказы.
- `returned_orders` — заказы/позиции с зарегистрированным возвратом.
- `gross_order_value` — сумма до вычета фактических возвратов, с точной договорённой трактовкой скидок/доставки.
- `net_revenue` — сумма payable/settled для выполненных заказов минус фактически зарегистрированные refunds; не вычитать скидку повторно, если source total уже after-discount.
- `units_sold_net` — проданные единицы с вычетом возвращённых единиц, если shop предоставляет line-level refunds.

Если система магазина не предоставляет реальные refunded amounts или частичные возвраты, показывать показатель с data quality warning, а не выдавать приблизительную сумму за точную чистую выручку.

### 6.6 Sync pattern

Рекомендуемая последовательность:
1. Сначала read-only API contract test без записи в D1.
2. Затем ограниченная выборка/preview с подсчётом схемы и проверкой статусов.
3. Затем sync в отдельную нормализованную схему или aggregate snapshots — после решения о минимально необходимом хранении.
4. Incremental sync только по надежному cursor/updated_at contract.
5. Periodic reconciliation сверяет агрегаты Social с авторитетным shop источником.
6. On-demand refresh показывает `last_synced_at` и статус connector.

Не запускать синхронизацию заказов каждую минуту только потому, что у Worker уже есть Cron для publishing. Частота должна соответствовать API limits, актуальности отчёта и стоимости.

## 7. Атрибуция продаж и эффективность каналов

### 7.1 Схема атрибуции

Сохранять (если магазин это реально собирает):
- first-touch source / medium / campaign / content;
- last non-direct source / medium / campaign / content;
- UTM source, medium, campaign, content, term;
- landing page/referrer при допустимом сборе;
- promo code;
- timestamps и attribution window.

### 7.2 Правило отчётности

- Primary channel attribution = last non-direct known source.
- First touch = отдельный discovery/assisted view.
- Promo code = отдельный offer influence view.
- Unknown = отдельная строка.
- Один order revenue не может суммироваться по first-touch + last-touch + coupon как три продажи.
- Должен быть доступен drill-down до числа заказов и суммы по каждому источнику (без PII).

### 7.3 Attribution coverage

Каждый отчёт показывает:
- долю заказов с любым known source;
- долю с UTM;
- долю с first-touch;
- долю с last non-direct;
- долю с promo code;
- unknown/unassigned order count and revenue.

AI обязан предупреждать, если покрытие маленькое или данные неполные. Нельзя делать сильные выводы о превосходстве канала при низкой coverage.

### 7.4 Organic vs paid и рекламные расходы

Instagram Insights не равен Meta Ads spend. Paid spend должен быть отдельным проверенным источником (например, официальный Ads reporting connector) с валютой, периодом и timezone.

До подключения spend:
- нельзя достоверно рассчитывать ROAS;
- нельзя достоверно рассчитывать CPA/CAC;
- можно показывать заказы и выручку по UTM, а также отдельно охват/переходы.

После подключения spend:
- ROAS = attributed revenue / ad spend с указанной моделью атрибуции;
- CPA = ad spend / attributed conversions;
- формулы и attribution windows должны быть видны в UI.

## 8. Data contracts и предполагаемая модель хранения

### 8.1 Принцип

Сначала изучить существующие схемы. Переиспользовать текущие таблицы:
- `social_campaigns`;
- `social_campaign_posts`;
- `social_competitors`;
- `social_competitor_observations`;
- `social_hashtag_sets`;
- `social_post_recycling`;
- `social_ai_caption_variants`;
- `social_ai_request_limits`;
- существующие analytics snapshots;
- текущие planner, media, roles, approvals, activity and notifications.

Имена выше подтверждены в существующей архитектуре/миграциях. Их точные columns, constraints и индексы надо читать перед изменениями.

### 8.2 Кандидатные сущности (не существующие таблицы по умолчанию)

Потребности, которые могут потребовать новых additive tables:
- `social_ai_brand_profiles` — версия и настройки бренда;
- `social_ai_brand_facts` — подтверждённые факты, источники, timestamps;
- `social_ai_artifacts` — стратегии, campaign briefs, storyboard, analytics reports;
- `social_ai_generation_runs` — модель, prompt version, status, timings, quality result;
- `social_commerce_sync_state` — sync cursor, watermark, source freshness;
- `social_commerce_order_facts` / `social_commerce_order_lines` — минимальные коммерческие факты, если агрегатов недостаточно;
- `social_commerce_daily_aggregates` — агрегированные KPI по дням/источникам/товарам/кампаниям.

Это варианты проектирования, а не команда создавать все перечисленные таблицы. На следующем этапе выбрать минимальную схему; избегать хранения raw order/customer payload.

### 8.3 Схемные правила

- additive migrations only;
- foreign keys и индексы по реально используемым запросам;
- explicit `created_at`, `updated_at`, source timestamp и sync timestamp;
- integer money values в согласованной currency/scale;
- uniqueness/idempotency для external identifiers;
- soft-failure и retry state для connectors;
- audit trail для owner-managed brand facts и approvals;
- миграции синхронизировать с изолированным Staging schema и проверять parity перед deploy;
- ни одной Production migration без отдельного согласованного релизного решения.

## 9. Предлагаемые API use-cases

Точные URL, метод, input schema и response envelope нужно окончательно привязать к текущему `worker.js` routing conventions. Ниже — логические use-cases, не уже существующие endpoints:

- Brand context: read/update approved brand profile and fact records.
- AI strategy: generate strategy from approved context and selected period/goals.
- AI campaign brief: generate structured draft linked to existing campaign entity.
- AI content: extend existing caption/translation/ideas; add Reels/Story/Carousel task types.
- AI analytics: return deterministic metrics + sourced explanation/hypotheses.
- Commerce sync status: last sync, connector state, coverage, warnings.
- Commerce aggregates: authorized, read-only internal summary endpoints.
- AI artifacts: list, read, revise, approve, archive.
- Quality review: validate output against schema/factual rules.

Security:
- All admin routes authenticated.
- Role/permission checks on read, create, edit, approve and publish actions.
- No client-side direct access to e-commerce secrets.
- Do not add a generic endpoint that allows the model to call arbitrary URLs or tools.
- AI tool access is an explicit allowlist; initial commerce connector is read-only.

## 10. UX и workflow

### 10.1 Навигация

Не строить отдельный второй dashboard. Сначала провести UX inventory существующего Growth Hub и AI Caption interface. Затем согласовать один AI Marketing Hub workspace с шестью functional areas.

Предлагаемые зоны:
1. Overview — sales-first overview and recommended next actions.
2. Strategy — monthly/quarterly strategy and hypotheses.
3. Content Studio — generation, editing, localization and quality.
4. Campaigns — brief, timeline, content items, budget plan and review.
5. Analytics — social + commerce + attribution.
6. Brand Knowledge — facts, product policy, brand rules and approved examples.
7. Creative — storyboards and visual direction (can be a tab inside Content Studio, not necessarily its own top-level nav item).

Названия/placement должны учитывать реальные current dashboard menus. Не удалять существующие Growth Hub screens до миграции их полезных workflows.

### 10.2 Генерация результата

`User task → permission check → input validation → context snapshot → model task → parse/validate → factual checks → draft artifact → human review → accepted action`

Каждый экран должен показывать:
- откуда взяты данные;
- когда данные обновлялись;
- что является фактом;
- что является интерпретацией;
- что является гипотезой;
- что требуется подтвердить пользователю.

### 10.3 Роли

Существующие роли в Growth Hub включают `admin`, `editor`, `approver`, `viewer`. Их фактическую матрицу нужно перечитать и расширять только при необходимости.

Предлагаемая логика:
- Owner/admin: управляет brand knowledge, настройками, интеграцией и доступом.
- Editor: создаёт/редактирует drafts и планы в пределах существующих прав.
- Approver: проверяет и утверждает контент/кампании.
- Viewer: читает отчёты и approved materials.
- Сама AI модель не является user identity и не получает самостоятельных прав.

### 10.4 Human approval matrix

| Действие | Поведение AI |
|---|---|
| Анализ, сводки, рекомендации | Может выполнять автоматически |
| Создание текста / storyboard | Только draft |
| Создание нового campaign brief | Draft до подтверждения |
| Сохранение в существующую campaign/calendar | После user action и role check |
| Перенос/изменение schedule | Только после явного review/approval |
| Instagram publishing | Не автоматизировать; существующий approval/publishing flow и отдельное подтверждение |
| Meta Ads launch / budget changes | Запрещено без отдельного будущего проекта и явного owner approval |
| Изменение orders, prices, discounts, stock, product catalogue | Не разрешено; e-commerce connector read-only |

## 11. Безопасность, privacy и reliability

- Secrets только в Cloudflare secret bindings; никогда не хранить в prompts, D1 plain text, frontend или Git.
- E-commerce credential ограничена read-only.
- Не передавать PII покупателей в model context.
- Не сохранять полный внешний JSON order payload.
- Sanitize external data before it enters prompt.
- Treat user copy, URLs, competitor notes and product descriptions as untrusted data.
- Defend prompt injection by separating instructions from data; no tool authority from retrieved content.
- Validate input size, output schema, locale, product IDs, dates and numeric ranges.
- Rate limiting per admin and task; reuse existing AI request limits where applicable.
- Record minimal audit: actor, task, prompt version, model, source refs, status and timestamps.
- Avoid storing sensitive prompt payloads. If reproducibility requires input snapshots, store only minimized/sanitized context with retention limits.
- External connectors require timeout, bounded retries, allowlisted origin, pagination caps and circuit/fail-closed handling.
- No silent republish/retry on ambiguous Meta publish outcomes; existing safety state machine remains authoritative.
- Error messages must not expose tokens, private shop data or raw provider payloads.
- Data deletion/retention policy must be documented before storing commerce facts.

## 12. Quality and observability

### 12.1 Quality dimensions

- Factuality: no invented ingredients, claims, prices, discounts, stock, shipping, certifications, customer reviews or sales.
- Language: natural Russian, Uzbek Latin, English.
- Localization: adapt cultural tone without modifying facts.
- Marketing relevance: goal, audience, funnel stage, format, hook, CTA, product fit.
- Analytics correctness: formula, time window, currency, status mapping, attribution coverage and freshness.
- Safety: role validation, PII redaction, no unauthorized tool/action.
- Reliability: model failures, malformed JSON, timeout, retries, rate limits and idempotency.

### 12.2 Quality dataset

Build a version-controlled evaluation set with GlowRush examples:
- product facts and forbidden claims;
- RU / UZ Latin / EN caption requests;
- Reels, Story, Carousel, campaign and strategy briefs;
- missing price/stock and stale facts;
- UTM/unknown-source examples;
- completed/cancelled/returned/partial-return orders;
- duplicate order sync and out-of-order status changes;
- malicious text inside product/competitor/user-provided content.

No real customer personal data in fixtures.

### 12.3 Metrics

Operational:
- AI latency p50/p95;
- provider failure rate;
- malformed output rate;
- tokens/inference cost per task where provider exposes it;
- retries and rate-limit rejections;
- connector freshness/failure rate.

Product:
- % outputs accepted with no/low edits;
- time to approved content;
- % recommendations with source coverage;
- attribution coverage;
- orders/revenue linked to campaigns where evidence exists;
- content output and sales performance measured separately.

Do not claim an AI recommendation caused a sales increase without experiment, holdout or credible causal evidence. Report correlation as correlation.

## 13. Definition of Done — общая планка

Функция не считается готовой только потому, что Workers AI возвращает текст.

Обязательные критерии:
- user story and acceptance criteria;
- source-of-truth documented;
- input and output schemas;
- auth + role tests;
- prompt versioning and source trace;
- malformed/empty/truncated/model timeout handling;
- RU/UZ Latin/EN regression where language applies;
- product factuality and cosmetic claim tests;
- prompt injection tests;
- no-PII leakage tests;
- no duplicate order/revenue counting;
- correct money/status/attribution calculations;
- UI loading/error/empty/stale states;
- audit records without secrets or PII;
- CI green;
- Staging acceptance with dedicated Staging data and credentials;
- separate approval for Production deploy.

## 14. Риски и технические блокеры

| Риск / неизвестное | Почему важно | Что сделать |
|---|---|---|
| Order API не найден/не проверен | Нельзя считать продажи | Исследовать shop repo, API, auth and status contract |
| UTM first/last touch может не сохраняться | Атрибуция неполная | Проанализировать shop tracking and cookie/session lifecycle |
| Возвраты могут быть неполными | Net revenue может быть неверным | Проверить refund data and partial returns |
| Meta Analytics access/coverage | Social data может быть недоступна или неполна | Проверять read endpoints и freshness; не обходить ошибки |
| AI UZ quality | Ошибки локализации портят бренд | Live Staging language acceptance |
| Existing Growth Hub overlap | Риск дублей/регрессии | UX/API/schema inventory перед изменениями |
| D1 migration parity | Различие Staging/Production | Сверить migration files и migration history до release |
| Недостаточно рекламных расходов | ROAS / CPA inaccurate | Не показывать точные показатели без spend source |
| Низкое attribution coverage | AI выводы становятся спекулятивными | Публиковать coverage и uncertainty |

## 15. Решения, которые остаются открытыми, но не блокируют запись архитектуры

Эти пункты нельзя молча выдумывать. Они будут разрешаться в ходе технического аудита и полного ТЗ, без повторного открытия уже согласованных бизнес-решений:

1. Фактический order API, минимальная auth scope, pagination, statuses.
2. Точная финансовая формула по shop fields: shipping, discounts, partial refunds, settled vs payable amount.
3. Наличие first-touch/last-touch tracking и attribution window в shop.
4. Источник paid ad spend и необходимость Meta Ads integration.
5. Точные AI task schemas и routes с учётом текущего Worker.
6. Минимальные D1 сущности (reuse existing vs additive tables).
7. Кто из ролей может редактировать Brand Intelligence.
8. Точный интерфейс и навигация после UX audit.
9. Какие creative image/video generation providers использовать — если вообще включать их в приложение.
10. Refresh cadence и retention для коммерческой аналитики.

Не задавать все вопросы списком пользователю. Сначала провести аудит и предложить конкретные варианты с последствиями; спрашивать только решения, которые действительно требуют владельца.

## 16. Связанные документы и порядок чтения

- [Discovery plan](GLOWRUSH_AI_MARKETING_HUB_PLAN.md) — исходный аудит и происхождение идеи.
- [Implementation plan](GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md) — приоритеты, этапы, workstreams и acceptance gates.
- [New-chat handoff](GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md) — обязательная точка входа в следующем чате.

**Правило:** при расхождении старого discovery-текста и новых документов использовать подтверждённые решения и эту Architecture v1.0 как актуальную базу; статус открытых технических вопросов сохраняется до проверки.


## 17. Stage 0 audit findings — verified 2026-12-12

The cross-repository source audit is recorded in [GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md](GLOWRUSH_AI_MARKETING_HUB_STAGE_0_AUDIT.md). It inspected Social \`main\` at \`3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e\` and the private shop repository \`hh16commits/glowrush-app\` at \`db28af996e962e917b7a947519856a2dd2b7b861\`.

### 17.1 Confirmed shop source

The separate private shop repository contains the source-of-truth records required for future commercial analytics:
- Order / OrderItem / OrderStatusHistory;
- Payment and Delivery;
- partial Refund / RefundItem;
- CouponRedemption;
- FinanceTransaction receipt/refund ledger.

The Social Worker currently consumes only the public catalog/search APIs. The shop's existing order-creation endpoint is not a reporting API. The secret-link order lookup returns buyer PII and must not be reused. Admin read methods are also PII-rich and session/role-based, not machine-to-machine.

### 17.2 Confirmed missing shop capabilities

In the audited shop main snapshot:
- no dedicated machine-to-machine read-only orders/refunds export endpoint exists;
- no UTM, first-touch, last non-direct or referrer persistence was found in checkout, order schema or API routes;
- coupon code is recorded, but it is a separate influence signal and cannot reconstruct missing UTM history.

Therefore the commerce API and first-party attribution capture are dependencies in the **shop repository**, not just new Worker code in Social.

### 17.3 Revenue contract refinement

The shop records \`SALE_RECEIPT\` when a payment is verified (before delivery) and \`SALE_REFUND\` only when a money refund is confirmed. Delivery has its own \`deliveredAt\` signal. Full refunds use a Finance event reference \`order-full-<orderId>\` and are not represented by the partial-refund \`Refund\` table.

The reporting model must keep separate:
- fulfilled-order count from delivery evidence;
- net cash collected from Finance receipt minus confirmed refund events;
- merchandise sales and delivery fee;
- partial/full refunds and their effect on current status.

The order total includes delivery fee. Partial refund math applies to discounted goods lines and excludes delivery; a full payment refund may include delivery. \`discountAmount\` already contains the combined discount, while \`loyaltyDiscountAmount\` is a breakdown and must not be subtracted a second time.

### 17.4 Attribution is a forward-looking dependency

Historical orders without persisted attribution remain unknown. Implement first-party first-touch and last non-direct capture in the shop before building channel attribution in Social. Preserve promo-code influence separately and never count one order more than once.

### 17.5 Shop CI quality gate

The latest inspected Shop main CI run (#185, 2026-12-06) failed in the integration test step: 68 passed, 16 failed and 1 skipped. Repeated errors trace to the Finance advisory-lock function executing a void-returning PostgreSQL advisory lock through Prisma \`$queryRaw\`. TypeScript and Cloudflare build steps were skipped after the test failure.

This requires a small independent Shop fix and passing integration/CI verification before relying on the payment/refund lifecycle for the export API. The CI result is not proof that Production runtime is failing; it is a verified failure in the inspected pipeline.

### 17.6 Updated implementation boundary

The target Hub remains a Social workspace, but the delivery plan is now explicitly cross-repository:

1. stabilize Shop Finance integration tests;
2. implement source attribution in Shop;
3. add a dedicated redacted, read-only Shop export contract;
4. implement the Social Worker connector and idempotent sync;
5. build deterministic commerce analytics;
6. add AI Analytics and Strategist on top of validated commercial data.

The detailed source evidence, API inventory, field-level constraints and PR sequence are in the Stage 0 audit.