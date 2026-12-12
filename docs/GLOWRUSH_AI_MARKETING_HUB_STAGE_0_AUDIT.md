# GlowRush AI Marketing Hub — Stage 0 technical audit

> **Дата аудита:** 2026-12-12 (UTC+5)  
> **Статус:** Stage 0 audit completed for the accessible source snapshots; implementation is not started.  
> **Social repository:** `hh16commits/glowrush-social` — public  
> **Shop repository:** `hh16commits/glowrush-app` — private; accessible through the connected GitHub account  
> **Назначение:** зафиксировать фактическое состояние двух репозиториев, проверить коммерческие данные и определить безопасный порядок следующих PR.

## 1. Executive result

**Главный результат:** полноценный источник коммерческих данных в GlowRush уже существует в отдельном приложении-магазине, но GlowRush Social пока не имеет права и технического интерфейса для чтения этих данных.

Подтверждены следующие факты:

1. GlowRush Social уже обращается к магазину за публичными данными каталога через `GET /api/products/by-ids` и `GET /api/search/suggest`. Это только каталог/поиск, не интеграция заказов.
2. В приватном `glowrush-app` уже есть полноценные сущности заказов, строк заказа, статусов, подтверждённых платежей, частичных возвратов, промокодов и финансового ledger.
3. В текущем shop API нет отдельного machine-to-machine read-only endpoint для списка заказов, возвратов или финансовых событий.
4. Существующий публичный read endpoint одного заказа защищён секретным токеном заказа и возвращает персональные данные и адрес доставки. **Его нельзя повторно использовать как Marketing API.**
5. В текущем checkout, create-order payload и модели `Order` не обнаружен сбор/сохранение UTM, first-touch, last non-direct или referrer attribution. Промокоды хранятся и доступны как отдельный сигнал.
6. Для точной аналитики важно учитывать две разные модели событий: заказ становится оплаченным при ручной проверке перевода, а факт доставки фиксируется позднее; финансовый ledger записывает receipt/refund отдельно от статуса доставки.
7. Последний найденный CI run магазина на зафиксированном main завершился ошибкой: 68 tests passed, 16 failed, 1 skipped. Основной повторяющийся стек указывает на чтение PostgreSQL advisory lock, возвращающего тип `void`, через Prisma `$queryRaw`. Это отдельный технический блокер, который следует устранить и проверить до построения коммерческой интеграции.

**Рекомендация:** не добавлять order API в Social и не строить аналитику на обходных публичных маршрутах. Сначала устранить CI blocker в shop, затем согласовать и реализовать отдельный экспортный read-only контракт в `glowrush-app`, после чего подключить его в Social через отдельный Worker Secret и идемпотентную синхронизацию.

---

## 2. Точные снимки репозиториев

### 2.1 GlowRush Social

- Repository: [hh16commits/glowrush-social](https://github.com/hh16commits/glowrush-social)
- Visibility: public.
- Branch: `main`.
- Audited HEAD: `3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e`.
- Commit date: 2026-12-12 04:03:49 UTC.
- Commit message: `fix: harden Meta publish diagnostics and scheduler tests`.
- Main CI for this commit: success (run #750 recorded in the repository’s current project state).
- Documentation PR #34 remains separate from main and contains the current planning documents.

Useful source files:
- [worker.js](https://github.com/hh16commits/glowrush-social/blob/3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e/worker.js)
- [growth-workspace.js](https://github.com/hh16commits/glowrush-social/blob/3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e/growth-workspace.js)
- [caption-assistant.js](https://github.com/hh16commits/glowrush-social/blob/3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e/caption-assistant.js)
- [dashboard-ui.js](https://github.com/hh16commits/glowrush-social/blob/3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e/dashboard-ui.js)
- [Growth Hub migration 0006](https://github.com/hh16commits/glowrush-social/blob/3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e/db/migrations/0006_growth_workspace.sql)
- [Analytics snapshot migration 0005](https://github.com/hh16commits/glowrush-social/blob/3766173c94f85d46416b712e5ac88864800e14e7c0091a3f84a5238a62e7098e/db/migrations/0005_analytics_snapshots.sql)

### 2.2 GlowRush e-commerce / shop

- Repository: `hh16commits/glowrush-app`.
- Visibility: private.
- Branch: `main`.
- Audited HEAD: `db28af996e962e917b7a947519856a2dd2b7b861`.
- Commit date: 2026-12-06 08:49:44 UTC.
- Last visible merged PR at this snapshot: PR #16, `Deploy main to Preview and verify Finance auth`.
- This repository is accessible through the linked GitHub account; there is no need to infer its structure from the public Social code.

Useful source files:
- [Shop README](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/README.md)
- [Prisma schema](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/prisma/schema.prisma)
- [Order creation service](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/src/server/services/order.service.ts)
- [Order read service](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/src/server/services/order-read.service.ts)
- [Refund service](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/src/server/services/refund.service.ts)
- [Finance service](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/src/server/services/finance.service.ts)
- [Checkout form](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/src/components/shop/CheckoutForm.tsx)
- [Orders create API](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/src/app/api/orders/route.ts)
- [Public single-order API](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/src/app/api/orders/%5Bnumber%5D/route.ts)
- [Partial-refund migration](https://github.com/hh16commits/glowrush-app/blob/db28af996e962e917b7a947519856a2dd2b7b861/prisma/migrations/20261117120000_partial_refunds/migration.sql)

The source snapshot must be refreshed before implementation; this document does not imply that either HEAD remains unchanged in a future session.

---

## 3. Existing commercial data in GlowRush shop

### 3.1 Order model — present

The Prisma `Order` model already stores:
- internal order ID and public order number (`GR-XXXXXXXX`);
- current `OrderStatus`;
- order locale and currency (`UZS` or `USD`);
- customer name, phone and delivery address fields;
- subtotal, discount amount, loyalty-point redemption and loyalty discount amount;
- delivery fee and total;
- coupon code;
- created/updated timestamps;
- relations to items, status history, payment, delivery, coupon redemption and refunds.

**Critical privacy note:** the Order row contains personal data. The Marketing Hub does not need name, phone, city, district, street, house, apartment or delivery note. None of these fields should cross the integration boundary.

### 3.2 Order items — present

`OrderItem` stores:
- product ID;
- SKU and product-name snapshots;
- quantity;
- integer unit price and line total;
- returned quantity.

This is enough to produce SKU/product-level quantity and sales analysis without exposing customer identity. Only the minimal marketing fields should be exported.

### 3.3 Lifecycle and timestamps — present

The current order state machine includes:

`PENDING → AWAITING_PAYMENT → PAYMENT_PROOF_SUBMITTED → PAID → CONFIRMED → PICKING → PACKING → READY_FOR_DELIVERY → COURIER_ASSIGNED → IN_TRANSIT → DELIVERED`

Additional paths include cancellation and refund transitions. The shop also stores `OrderStatusHistory` with the from/to status and transition timestamp. `Delivery` stores `deliveredAt`.

This distinction matters:
- order creation is not payment;
- payment verification is not delivery;
- delivery is not the same event as a full refund;
- a fully refunded order may have reached delivery, or it may have been cancelled before delivery.

A report must not infer historical fulfillment only from current `Order.status`. Use `Delivery.deliveredAt` and/or the transition history to establish whether delivery occurred.

### 3.4 Payments — present

The current integrated payment method is manual card transfer. There is no implemented Click, Payme, Uzum, Uzcard or Humo payment gateway in this snapshot.

The Payment record stores:
- payment status;
- amount and currency through the related order;
- verification timestamp;
- payment creation/update timestamps.

Payment becomes `PAID` after staff verifies submitted payment proof. That transition calls `recordSaleReceipt` in Finance.

### 3.5 Refunds — present, with two different paths

**Partial refunds**
- The `Refund` model stores amount, status (`REQUESTED`, `COMPLETED`, `REJECTED`), creation and completion timestamps.
- `RefundItem` stores the order item, quantity and refund amount.
- Completion updates returned quantities, Payment status and Finance ledger.
- Only `COMPLETED` refunds represent confirmed money returned. `REQUESTED` must not reduce net collected revenue.

**Full refunds**
- The full-refund transition uses the order/payment state machine and records a Finance `SALE_REFUND` transaction.
- The full-refund path uses a synthetic source refund reference `order-full-<orderId>`; it does not create a row in the partial-refund `Refund` table.
- Therefore, exporting only the `Refund` table would miss full refunds.

**Integration implication:** the marketing export must read the financial refund event source as well as order status and partial-refund item facts. Do not use `Refund` as the sole refund source.

### 3.6 Finance ledger — present and important

The Finance service provides idempotent online-shop money events:

- `SALE_RECEIPT` — confirmed order payment, keyed by unique `sourceOrderId`.
- `SALE_REFUND` — confirmed money refund, keyed by unique `sourceRefundId`.
- The ledger stores amount, currency, signed cash delta, `occurredAt` and source references.
- A partial refund creates a separate `SALE_REFUND` event when completed.
- A full refund creates a `SALE_REFUND` event with the synthetic full-refund source reference.
- If a refund is processed without a prior receipt entry, the service can create an unallocated historical receipt before the refund event.

The Finance ledger is a useful source for **actual cash receipt/refund events**, but it is not a replacement for order lifecycle data. A receipt is recorded at payment verification, before the order is delivered.

Avoid double counting: do not add online order totals from `Order` to the same website receipts from `FinanceTransaction`. Use one financial-event source for cash-in/cash-out and Order/Delivery for order and fulfillment counts.

### 3.7 Coupons and loyalty discounts — present

- `Order.couponCode` stores a snapshot of the coupon code used.
- `CouponRedemption` stores the order, coupon, discount and also `customerPhone`.
- The coupon code and discount can be included in the marketing export; `customerPhone` must not.
- Loyalty redemption is stored separately from the coupon. The order's `discountAmount` is already the combined discount amount produced by `priceCart`, while `loyaltyDiscountAmount` is a breakdown field. Do not subtract both values from subtotal; that would double-count the loyalty discount.

### 3.8 Money semantics — must be kept explicit

The shop uses integer minor units and avoids floating point money arithmetic. Its README documents UZS tiyin (`1 sum = 100 tiyin`). Currency is also represented explicitly on Order/Finance records and currently includes UZS and USD.

Current total calculation:

`total = subtotal - discountAmount + deliveryFee`

The order's payment amount is set from this total. Therefore:
- `total` / `SALE_RECEIPT` include the delivery fee;
- partial-refund amounts are calculated against discounted goods lines and do not include the delivery fee;
- the full-refund path refunds the payment amount, which can include delivery;
- gross merchandise value and customer cash collected are not identical measures.

**Recommended reporting split:**

1. **Fulfilled orders** — distinct orders that actually reached `DELIVERED`, measured from `deliveredAt`/status history. Keep fully refunded delivered orders visible as fulfilled history plus refunded status; do not erase the fulfillment event.
2. **Net cash collected** — confirmed `SALE_RECEIPT` less confirmed `SALE_REFUND`, by currency. This includes whatever delivery fee was collected/refunded.
3. **Net merchandise sales** — goods subtotal less the recorded discount and goods refunds, with delivery separated. This must use the shop's line-level refund allocation and explicit full-refund semantics.
4. **Cancelled / paid-not-delivered / refund-requested / partially-refunded / fully-refunded** — separate lifecycle groups.

The owner approved net revenue as the main KPI, but did not yet approve a final accounting definition for whether delivery is included in that KPI. The UI should initially show the split above with clear labels; the final primary figure can be chosen after reviewing real dashboard examples. Never silently combine cash receipts, product subtotal and delivery.

---

## 4. Existing API boundary in GlowRush shop

### 4.1 Catalog API — already integrated

Current route:
- `GET /api/products/by-ids`
- rate limited by client IP;
- validates IDs and locale;
- calls `getProductCards`;
- returns public catalog product cards.

Social calls this route from `getGlowRushProduct()` and normalizes product name, brand, short description, image, stock and availability. Social also calls `GET /api/search/suggest`.

This confirms **catalog integration only**. It does not provide orders, payment events, refund events, customer attribution or revenue history.

### 4.2 Order creation API — not an analytics API

Current `POST /api/orders` creates an order. It is not a list/export endpoint.

### 4.3 Public order lookup — do not reuse

Current `GET /api/orders/[number]` requires the buyer's order access token. The resulting public order DTO includes customer name, delivery address, order totals, coupon details, item details, payment and delivery data, timeline and conditional payment instructions.

It is intended for the buyer's secret order link, not service-to-service analytics. It exposes far more information than Marketing Hub needs and is not suitable as a bulk export.

### 4.4 Admin order reads — do not expose directly

Admin order pages use authenticated staff permissions such as `orders.read`. The underlying `listOrdersAdmin` returns customer name, phone and city; `getOrderAdmin` loads payment proofs, delivery data, stock reservations, warehouse and refunds.

These server-side methods are appropriate for the admin panel. They are not a machine-to-machine integration contract and should not be exposed to Social as-is.

### 4.5 API route inventory

The current `src/app/api` tree contains:
- account/loyalty;
- admin session and payment proof reads;
- auth/session endpoints;
- cart quote;
- health;
- orders create, single-order lookup and payment proof upload;
- product by-IDs;
- quiz recommendation;
- reviews;
- search suggestions.

No dedicated `/api/integrations/*`, marketing export, orders list, refund export or service-account endpoint exists in the audited main snapshot.

---

## 5. UTM and attribution audit

### 5.1 Current state — absent in the audited shop snapshot

The following were checked:
- full current API route inventory;
- `CheckoutForm.tsx`;
- `createOrderSchema` in `src/server/schemas.ts`;
- `createOrder()` / `createOrderTx()`;
- Prisma `Order` model and migrations;
- GitHub code searches for `utm_source`, `utmSource`, `firstTouch`, `lastTouch`, `referrer`, `source`, `medium` and `campaign`.

Findings:
- checkout submits products, coupon, loyalty points, locale, customer data, address and note;
- checkout does not submit UTM or referrer values;
- the server-side order creation schema does not accept attribution fields;
- Order has no first/last touch columns or relation;
- no attribution/session table or marketing tracking route was found.

This is a confirmed gap in the inspected source, not merely an unknown API contract.

### 5.2 What is available today

- Promo code: yes, stored as `Order.couponCode` and `CouponRedemption`.
- Product attribution: order line items hold product ID/SKU snapshot and quantity.
- First touch: not stored in the inspected source.
- Last non-direct touch: not stored in the inspected source.
- UTM source/medium/campaign/content/term: not stored in the inspected source.
- Referrer/landing page: not stored in the inspected source.

Historical orders cannot be retrospectively assigned reliable UTM attribution if the shop did not persist those events. Such orders must remain `unknown / unassigned`; promo codes remain a separate influence signal.

### 5.3 Recommended attribution implementation in shop

Before Social attribution reports are built:
1. Capture approved first-party campaign parameters at landing/session entry.
2. Keep first-touch values immutable for that attribution window.
3. Update last non-direct only when a new non-direct campaign/referrer is observed; a direct revisit must not erase a known campaign source.
4. Store only marketing dimensions and timestamps — not customer identity.
5. Persist attribution at order creation from a server-validated/signed first-party session context; do not trust arbitrary browser-supplied JSON.
6. Define attribution window and cookie/consent behavior after reviewing the shop's privacy notice and any existing consent UI.
7. For old orders with no evidence, return null attribution and classify as unknown.

The exact cookie/session mechanism, attribution window and privacy text require code/legal review before implementation.

### 5.4 Cookie, session and consent review

A targeted source review was also performed before specifying the attribution implementation:

- `src/middleware.ts` performs locale redirects only; it contains no campaign attribution or consent handling.
- The shop layout composes the existing ShopProvider, Header, Footer and navigation/cart UI. No cookie-consent manager or marketing-consent banner was found in the inspected application components.
- `src/server/auth/session.ts` defines two purpose-specific authentication cookies: `gr_staff` and `gr_customer`. They are HMAC-signed, `HttpOnly`, `SameSite=Strict`, `Secure` in production, and use separate purposes and lifetimes. These are authentication cookies, not marketing attribution storage.
- The localized legal page at `src/app/[locale]/(shop)/legal/[kind]/page.tsx` explicitly displays the `legal.draft` warning. The Shop README states that legal pages are drafts and must be reviewed by a lawyer.
- No existing persisted first-party marketing attribution/session record was found in the inspected source.

**Implementation consequence:** do not repurpose staff/customer auth cookies for attribution, and do not add advertising pixels or third-party trackers as part of the UTM work. The next attribution PR must explicitly define the minimum first-party fields, retention period, direct-visit behavior, consent/choice requirements and how users can exercise those choices. Legal text must be reviewed/approved before representing the collection policy as final. No jurisdiction-specific consent conclusion is assumed by this source audit.



---

## 6. GlowRush Social current-state matrix

| Capability | Status | Evidence / explanation |
|---|---|---|
| AI Caption Assistant | **Implemented** | Caption generation for Feed/Reels/Story; RU, UZ Latin, EN; styles, CTA, hashtags, Story overlay |
| AI translation | **Implemented** | Separate translation task with normalized output |
| Content Ideas | **Implemented** | Six structured ideas with output normalization |
| Live product context | **Implemented, limited** | Public catalog route; name, brand, short description, stock/availability. Not commerce history |
| Brand Intelligence | **Missing** | No common, versioned and sourced brand knowledge layer |
| AI Strategist | **Missing** | No AI plan generated from commercial sales and conversion data |
| Campaign records | **Partially implemented** | Growth Hub stores name, goal, dates, UZS budget, status and linked posts |
| Campaign performance by orders | **Missing** | No order/campaign join, UTM or shop export |
| Content calendar/planner | **Implemented, scoped** | Existing calendar, planner, post conversion and approvals |
| Reels/Story/Carousel AI storyboard | **Not verified / largely missing** | Existing publishing/planner is not a creative-director storyboard generator |
| AI Analytics Assistant | **Missing** | Instagram analytics exists; AI reasoning on analytics and commerce is absent |
| Instagram Insights | **Implemented, source-dependent** | Current metric read paths and snapshots; real Meta access/data acceptance remains a separate operational gate |
| Sales/order analytics | **Missing** | No shop order connector in Social |
| Revenue/refund analytics | **Missing** | No finance-event connector in Social |
| UTM first/last touch | **Missing** | Shop does not currently persist attribution |
| Promo code analytics | **Available at shop source, not integrated** | Order snapshot and redemption records exist; not exported to Social |
| Paid ad spend / ROAS | **Missing** | No verified Meta Ads spend connector; no exact ROAS without spend data |
| Competitor observations | **Partially implemented** | Manual notes/observations, not automatic validated market intelligence |
| Scheduling insight | **Implemented, limited** | Counts published posts by weekday/hour; not proven best time by engagement or sales |
| Approvals/team roles | **Implemented** | Existing Growth Hub roles and approval workflow |
| Shared AI task orchestration | **Missing** | Current AI calls are task-specific; common Brand Context/task router is planned |

### 6.1 Existing Growth Hub schema

Migration `0006_growth_workspace.sql` creates:
- `social_campaigns`;
- `social_campaign_posts`;
- `social_competitors`;
- `social_competitor_observations`;
- `social_hashtag_sets`;
- `social_post_recycling`;
- admin identity and approval tables.

Reuse these campaign and approval concepts. Do not create a second campaign manager or a duplicate calendar.

### 6.2 Existing Social analytics schema

Migration `0005_analytics_snapshots.sql` creates `social_analytics_daily_snapshots` with Instagram daily metrics. It does not hold orders, order lines, refunds, UTM dimensions or revenue. The Social analytics module must stay explicit about which metrics came from Meta and which would come from the shop.

### 6.3 Schedule insight limitation

The current `scheduleInsights()` query groups already-published posts by weekday/hour and ranks them by volume. The source labels this as `published_post_volume`. This is a sample-volume observation, not a performance-derived optimal publication time and not a sales conversion signal.

---

## 7. Read-only integration design — recommended contract

### 7.1 Boundary

Add a dedicated service-to-service endpoint in `glowrush-app`. Social should call it from the Cloudflare Worker only.

Candidate route (proposed, not implemented):
- `GET /api/integrations/marketing/v1/events`

This endpoint must have:
- GET-only scope;
- a dedicated rotatable integration credential, separate from admin session, staff keys, buyer order tokens and Meta token;
- authentication checked server-side using constant-time comparison or a signed-request scheme;
- bounded rate limits, response size and page size;
- opaque cursor/incremental sync;
- no public browser/CORS exposure requirement;
- explicit response schema version;
- auditable key rotation and access logs without secret values.

Do not make an admin key or the buyer order access token double as the marketing integration credential.

### 7.2 Suggested export content

The export should contain only what Social requires:

**Order facts**
- opaque stable order reference for deduplication;
- public order number only if operationally useful;
- created timestamp and delivered timestamp;
- normalized lifecycle status and relevant status event timestamps;
- currency;
- subtotal, total discount, delivery fee, total and verified payment amount (integer minor units);
- coupon code;
- item product ID/SKU, quantity, unit price/line total and returned quantity.

**Financial events**
- stable event reference;
- `SALE_RECEIPT` / confirmed payment event;
- `SALE_REFUND` / confirmed refund event;
- amount, currency, occurred timestamp;
- full/partial refund classification;
- partial returned line quantities/amounts when available.

**Attribution**
- first-touch UTM dimensions and timestamp;
- last non-direct UTM dimensions and timestamp;
- promo code as separate signal;
- explicit unknown/null state when unavailable.

Do not return customer name, phone, email, user ID, address, apartment, delivery note, payment proof, card data, courier phone, staff identifiers, loyalty wallet identity or raw audit notes.

### 7.3 Cursor and correctness

A simple query by Order.updatedAt alone is not sufficient unless all payment/refund updates also move the order timestamp. Partial refund completion updates related refund/payment/line entities; the design must ensure these changes are not missed.

Preferred approach: an append-only export/outbox event stream written in the same database transaction as:
- order creation;
- meaningful order status changes (especially DELIVERED, CANCELLED and REFUNDED);
- verified payment receipt;
- confirmed full or partial refund;
- order attribution persistence.

Each event should have a stable unique ID and monotonic cursor/sequence. Retries must return the same event identity and must not create duplicate facts.

An alternative multi-table watermark approach is possible, but it must prove coverage of Order, Delivery, Payment, Refund and FinanceTransaction updates and pass replay/reconciliation tests. Do not implement a fragile single `updated_since` filter.

### 7.4 Social-side persistence

Prefer storing the smallest redacted commerce facts needed for analysis:
- external order reference;
- normalized lifecycle facts;
- monetary values in integer minor units with currency;
- SKU/product and quantity facts;
- coupon and attribution dimensions;
- separate append-only receipt/refund events;
- source timestamps and sync watermarks.

Do not replicate the customer table, addresses or payment proofs into D1. Do not persist raw order JSON. The shop remains the source of truth.

---

## 8. Revenue and attribution reporting rules after Stage 0

The owner-approved business rules remain:
- fulfilled orders and net revenue are the main business KPIs;
- created/confirmed/cancelled/refunded remain separate funnel states;
- UTM, first-touch, last non-direct and promo-code signals are distinct;
- unknown attribution remains unknown;
- one order is counted once.

Stage 0 uncovered details that require the implementation to be precise:
- report fulfilled count using actual delivery evidence, not `PAID` and not current order status alone;
- use Finance `SALE_RECEIPT` / `SALE_REFUND` for verified cash events, not duplicate Order.total sums;
- show currency separately; never add UZS and USD without a disclosed FX source/rate;
- keep delivery fee separate from merchandise sales;
- count refunds only when confirmed/completed;
- do not subtract loyalty discount twice;
- a full refund can be linked to a cancelled-before-delivery order or a delivered order, so status history is needed;
- use coupon as a separate influence signal, not a second conversion;
- historical orders without UTM stay unassigned.

Do not display ROAS, CPA or CAC as exact metrics until a verified paid spend source and attribution policy exist.

---

## 9. Shop CI blocker discovered during Stage 0

Workflow:
- [GlowRush CI run #185 / ID 47629887917](https://github.com/hh16commits/glowrush-app/actions/runs/47629887917)
- Commit: `db28af996e962e917b7a947519856a2dd2b7b861`
- Date: 2026-12-06.
- Job: `Tests, TypeScript and Cloudflare build`.
- Result: failed at `Run tests`; customer-auth HTTP, TypeScript and Cloudflare build steps were skipped because the test step failed.
- Reported totals: 85 tests, 68 pass, 16 fail, 1 skipped.

Repeated stack evidence:
- Prisma `$queryRaw()` failed to deserialize a PostgreSQL column of type `void`.
- Stack points to `lockDefaultSalesCurrency()` in `src/server/services/finance.service.ts` around line 92.
- Current code executes `SELECT pg_advisory_xact_lock(...)` through `$queryRaw`.
- The lock is called while creating the default sales account during `recordSaleReceipt`, itself called during the order's PAID transition.
- Additional test failures in order/refund/concurrency paths follow this shared failure; the integration suite reports 16 failing subtests.

**Assessment:** the observable failure is a void-returning advisory-lock query being consumed via Prisma's row-returning API. The likely targeted fix is to use the appropriate execute/raw-command API for this void-returning lock or otherwise produce a supported scalar result, while preserving transaction-scoped locking. Do not blindly change lock behavior: review Prisma adapter semantics and add a focused test before rerunning the full integration suite.

**Priority:** create a small independent Shop PR to fix and verify this before adding the Marketing export endpoint. The integration depends on trustworthy payment/refund state, and the current run did not reach TypeScript or Cloudflare build checks.

This is a CI/test finding. It does not by itself establish whether Production runtime is currently affected; do not extrapolate beyond the logs.

---

## 10. Confirmed current-state matrix

| Area | Finding | Confidence |
|---|---|---|
| Social catalog read integration | Exists, public product/search routes | Confirmed |
| Social order/revenue integration | No route/service found in audited Social main | Confirmed absent |
| Shop order schema and lifecycle | Exists in Prisma/PostgreSQL | Confirmed |
| Shop partial refund data | Exists with Refund/RefundItem | Confirmed |
| Shop full refund event | Written to Finance ledger with synthetic source ref | Confirmed |
| Shop cash receipt/refund ledger | Exists and is idempotent by source refs | Confirmed |
| Shop machine read-only export API | No such API route in current API tree | Confirmed absent |
| Shop UTM and first/last touch | No fields, schema, checkout payload or tracking routes found | Confirmed absent in inspected snapshot |
| Promo code on order | Present | Confirmed |
| Customer PII in order source | Present; must be excluded from integration | Confirmed |
| Product-level order data | Present in OrderItem | Confirmed |
| AI Brand Intelligence | Not implemented in Social | Confirmed absent |
| AI Strategist on sales data | Not implemented in Social | Confirmed absent |
| AI Analytics commerce join | Not implemented in Social | Confirmed absent |
| Shop test pipeline | Latest inspected workflow failed | Confirmed |
| Live Production/Preview state | Not checked as part of this source-only Stage 0 audit | Not verified |

---

## 11. Recommended next PR sequence

### PR A — Shop CI hardening (first)

**Implementation status — 2026-12-12:** implemented in [Shop PR #17](https://github.com/hh16commits/glowrush-app/pull/17), branch `fix/finance-advisory-lock-prisma-void`. The PR changes only `src/server/services/finance.service.ts` and `tests/integration.test.ts`; no migration.

The current helper `lockFinanceKey()` preserves transaction-scoped advisory locking while projecting a scalar integer to Prisma. Both default-sales and historical-suspense locks use it. Regression tests cover concurrent default-account creation and concurrent historical refund fallback with idempotent replay.

CI tracking:
- Run #48933707061: intermediate commit `9304cd2be36ecd044f8d89cb7a2755adec92973e`; passed dependency install and test DB migration, was running tests at the last status check.
- Run #48933797241: current PR HEAD `31dde1baf24cbbf4e35baf1fa7e332df6c1c073a`; pending behind the shared test database workflow concurrency group at the last status check.

**Do not treat PR A as complete yet.** Verify that the run for current HEAD passes the PostgreSQL integration suite, auth HTTP tests, TypeScript and Cloudflare build. PR #17 remains open and unmerged until normal review/release decision.

Repository: `hh16commits/glowrush-app`.

Scope:
- fix the void-returning `pg_advisory_xact_lock` call in Finance safely;
- add a focused regression test for lock acquisition and default sales-account creation;
- rerun integration tests with real PostgreSQL;
- verify race/idempotency tests for payment receipt and refund;
- ensure TypeScript and Cloudflare build steps execute and pass.

Do not combine this fix with Marketing API changes.

### PR B — Shop first-party attribution capture

Repository: `hh16commits/glowrush-app`.

Scope:
- define first-touch and last non-direct UTM/referrer model;
- decide signed first-party session/cookie handling and attribution window;
- review privacy/cookie notice and consent behavior;
- persist only marketing dimensions with the order;
- keep existing order create/idempotency semantics intact;
- test direct revisit, multiple campaign touches, missing UTM, expired session and checkout retry.

Historical orders remain unknown where no evidence exists.

### PR C — Shop read-only Marketing export

Repository: `hh16commits/glowrush-app`.

Scope:
- dedicated rotatable machine credential;
- read-only export route with strict field whitelist;
- event/cursor semantics that capture Order, Delivery, Payment, Refund and FinanceTransaction changes;
- no PII, proof files, staff data or buyer access tokens;
- schema versioning, rate limits, idempotency and audit;
- contract tests for pagination, replay, full refund, partial refund, cancellation and duplicate events.

### PR D — Social commerce connector foundation

Repository: `hh16commits/glowrush-social`.

Scope:
- dedicated Worker secret for shop read-only credential;
- server-side connector to allowlisted shop origin;
- strict external response validation and timeouts;
- cursor/watermark storage, replay safety and sync status;
- only redacted order facts and financial events in D1;
- no client-side credential exposure and no writes to shop.

### PR E — Sales-first deterministic analytics

Repository: `hh16commits/glowrush-social`.

Scope:
- fulfilled order counts;
- payment receipt/refund totals by currency;
- merchandise vs delivery split;
- cancellation/refund funnel;
- coupon and UTM attribution with coverage;
- deterministic calculations outside AI;
- golden tests for money/status/refund/cursor rules.

### PR F — AI Analytics and Strategist

After reliable commerce data:
- facts vs interpretations vs hypotheses;
- citations/source timestamps for metrics;
- confidence based on attribution coverage;
- recommendations tied to real sales objectives;
- prompt and output regression tests RU/UZ Latin/EN.

Content/creative modules continue through existing Social workflows; no second dashboard or calendar should be created.

---

## 12. Safety boundaries during Stage 0

- No shop or Social application code was changed.
- No database was queried or modified.
- No production or Preview secrets were read, printed, rotated or copied.
- No customer records, names, contacts, addresses, receipts or live order payloads were accessed.
- No migration or deployment was run.
- No post, Reel, Story, advertisement, schedule or media asset was created or changed.
- Only repository source, schemas, migration files, API route inventory, GitHub Actions metadata and the relevant CI log were inspected.

## 13. Exact continuation state

Stage 0 source audit is complete for the two currently accessible GitHub repositories.

**Do not restart discovery and do not ask the owner to repeat decisions D1–D4.**

Next work should:
1. fix the Shop CI/Finance advisory-lock test failure in a separate PR;
2. design the Shop attribution persistence contract;
3. design the Shop read-only event export contract;
4. only then implement the Social connector and commercial analytics.

Architecture/roadmap documents remain the governing product specification:
- [Architecture](GLOWRUSH_AI_MARKETING_HUB_ARCHITECTURE.md)
- [Implementation plan](GLOWRUSH_AI_MARKETING_HUB_IMPLEMENTATION_PLAN.md)
- [New-chat handoff](GLOWRUSH_AI_MARKETING_HUB_HANDOFF.md)
