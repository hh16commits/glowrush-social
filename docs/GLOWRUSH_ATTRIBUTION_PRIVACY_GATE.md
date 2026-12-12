# GlowRush first-party attribution — privacy and data-location gate

> **Date:** 2026-12-12 (UTC+5)  
> **Status:** source audit and implementation contract only. No tracking, consent UI, database migration or production data change is implemented by this document.  
> **Scope:** hh16commits/glowrush-app (Shop) → hh16commits/glowrush-social (Marketing Hub).

## 1. Executive result

The next Marketing Hub dependency is first-party order attribution. The current Shop does not collect or persist UTM / first-touch / last-non-direct attribution. Before adding it, two gates must be resolved:

1. **Purpose and user choice:** optional marketing attribution is a different purpose from collecting the minimum information needed to fulfil an order. The consent/policy text and withdrawal path need an owner decision and legal review.
2. **Storage and cross-border processing:** the production database location and the applicable mechanism for processing personal data outside Uzbekistan have not been verified. Do not assume the Preview Hyperdrive configuration identifies the Production database region.

Until both gates are resolved, do not add UTM fields to Checkout/Order, write attribution cookies, or link an anonymous browser identifier to an order. Checkout and existing order processing must continue normally without marketing attribution.

## 2. Refreshed source state

### GlowRush Shop — current main

- Repository: hh16commits/glowrush-app (private).
- main:  e20d94645e096d581411aec4d738a60926415e3e.
- CI run [48969937608](https://github.com/hh16commits/glowrush-app/actions/runs/48969937608): success. The reviewed handoff records 86 PostgreSQL integration tests passed, 1 skipped, customer-auth HTTP tests passed, TypeScript and Cloudflare build passed.
- Preview deploy run [48969937561](https://github.com/hh16commits/glowrush-app/actions/runs/48969937561): success. This does **not** prove a Production deployment.

Source inspection on this main confirms:

- src/components/shop/CheckoutForm.tsx submits cart lines, coupon code, loyalty points, locale, order note, customer name/phone and delivery address. It does not send UTM, referrer, first-touch or last-non-direct data.
- src/server/schemas.ts createOrderSchema has no attribution fields.
- prisma/schema.prisma Order has no attribution/session fields.
- src/server/auth/session.ts defines gr_staff and gr_customer as separate authentication cookies. Staff session TTL is 8 hours; customer session TTL is 30 days. Both are HttpOnly and SameSite=Strict through the shared cookie options. **They are authentication credentials, not a marketing analytics store; do not reuse or repurpose them.**
- ShopProvider.tsx uses localStorage for cart and favourites. No marketing/session attribution store was found.
- legal.privacyBody in RU/UZ/EN currently says the Shop collects only order-fulfilment data (name, phone, delivery address and payment receipts). The legal route also visibly marks the policy as a draft requiring lawyer review.
- wrangler.jsonc names the Preview Worker glowrush-app-preview and contains a Preview Hyperdrive binding. It does not establish the Production database location. The HYPERDRIVE connection string and DATABASE_URL are secrets and were not read.

### GlowRush Social — current state

- main: 2ba066aebc68a0ac9d94bec837562027d421d037ac5b4babb5811096cfad6063.
- Production Worker #57 is active at 100% traffic from PR #47. The Instagram Grid read and reorder routes are scoped to the configured Instagram account. No Shop attribution or order connector has been added.

## 3. Uzbekistan personal-data law — current research checkpoint

This section is a technical risk checkpoint, not a legal opinion. Obtain local counsel review before enabling attribution.

### Amendment effective 27 March 2026

Law No. ЗРУ-1125 dated 26 March 2026 entered into force on 27 March 2026. It amended Article 27¹ of the Law on Personal Data and narrowed the list of personal data that must be stored in Uzbekistan to:
- biometric personal data;
- genetic personal data;
- data of individuals who use services of telecommunications operators operating in Uzbekistan.

Other personal data may be stored and processed outside Uzbekistan only when one of the conditions specified in Article 27¹ is met:
1. the foreign state is recognised as providing adequate protection;
2. the operator adopts and complies with approved standard contractual clauses or binding corporate rules; or
3. the operator complies with international standards for personal-data management and storage included in the list approved by the authorised body.

The Cabinet of Ministers establishes the list of adequate-protection countries. Do not assume that the mere use of a foreign cloud/database provider, or an end-user consent checkbox, by itself demonstrates that one of these transfer conditions has been met.

Official text:
- [Law ЗРУ-1125 of 26 March 2026](https://lex.uz/ru/docs/8104580)
- [Consolidated Law ЗРУ-547 — “On Personal Data”](https://lex.uz/ru/docs/4396428)

### Purpose, minimisation and evidence

The current consolidated law also contains relevant safeguards:
- Article 19 requires processing purposes to correspond to the purposes previously declared at collection; changing the purpose requires consent for the changed purpose. The scope and nature of processing must match its purposes and methods.
- Article 19 states processing duration must not exceed the period for which the subject's consent is valid.
- Article 21 says consent may be given in any form that allows proof that it was obtained; withdrawal is made in the same form as consent or in writing.
- Article 22 lists information a subject may request, including the purposes and methods of processing, the operator and its location, recipients, data composition/source, processing/retention periods and actual or intended cross-border transfer.

These points make a verifiable choice, purpose/version record, withdrawal process and explicit retention policy important design requirements. This document does **not** conclude that every UTM value or every browser storage mechanism has the same legal classification. If a browser/session identifier is linked to an order or a customer, treat it as potentially identifying personal data until counsel confirms the anonymisation and legal basis.

### Neon and Cloudflare region mapping — refreshed 12 December 2026

A read-only metadata audit through the connected Cloudflare and Neon account tools now identifies the GlowRush Neon project and its branches:

- Neon project: \`glowrush_cloud\`.
- Project region: \`aws-ap-southeast-1\`.
- Primary/default branch: \`production\`.
- Cloudflare Hyperdrive configuration \`glowrush-neon\` resolves to the endpoint on that \`production\` branch.
- Preview Worker \`glowrush-app-preview\` binds to the separate Cloudflare Hyperdrive configuration \`glowrush-preview-db\`; its endpoint resolves to the \`glowrush-preview\` branch of the same Neon project.
- Neon documents \`aws-ap-southeast-1\` as AWS Asia Pacific (Singapore). See [Neon region documentation](https://neon.com/docs/introduction/regions) and [how to identify a project's region from its connection endpoint](https://neon.com/docs/faq/check-neon-project-region).

This confirms that the Neon project's branch named \`production\` is in Singapore, and that Preview uses a separate branch. It does **not yet prove that the currently live public Shop deployment is connected to this production branch**:

- Cloudflare metadata for all 14 Worker scripts in the inspected account showed a Hyperdrive binding only on \`glowrush-app-preview\`, pointing to \`glowrush-preview-db\`; no Worker in that account currently showed a binding to \`glowrush-neon\`.
- The Shop repository's checked-in \`wrangler.jsonc\` is named \`glowrush-app-preview\`; the inspected GitHub deployment workflow deploys only that Preview Worker. No Shop Production deployment workflow was present in the two workflows inspected.
- The legacy Cloudflare Worker named \`glowrush\` returned no bindings in its current settings metadata.

Therefore the database project's intended production branch and region are identified, but the exact live Shop runtime/connection path still needs confirmation from the actual hosting environment or its deployment configuration. Do not use the Preview configuration as proof of Production wiring and do not read or expose any \`DATABASE_URL\`, Hyperdrive connection string, password or other secret to establish this.

### Adequate-protection country list — important legal update

Cabinet of Ministers Resolution No. **415 dated 29 July 2026**, effective **3 August 2026**, approves the list of foreign states recognised as ensuring an equivalent/adequate level of personal-data protection. The official Lex.uz publication includes the **Republic of Singapore** as item 36 of the list. See [Resolution No. 415](https://www.lex.uz/ru/docs/8371371) and the [published list in the official legal database](https://test.lex.uz/uz/docs/-8369688).

This is material: if the Shop's personal data is in fact stored/processed in the Neon \`production\` branch in Singapore, the country-list route in Article 27¹ is potentially relevant. The earlier generic statement that the region is unknown is now superseded by the Neon branch metadata above.

Do not turn this technical finding into a blanket legal-compliance claim:
- Article 15 separately defines cross-border transfers and distinguishes destinations with adequate protection from destinations without adequate protection. See [Law No. ЗРУ-547, Article 15](https://lex.uz/ru/docs/4396428).
- Resolution No. 415 also describes special treatment for automatic transfers through information systems established on the basis of international agreements, and assigns further requirements for transfers to countries outside the list. A private cloud database connection should not be assumed to qualify for every procedural simplification in that Resolution.
- The operator/controller roles, Neon contractual terms, actual data flows, subprocessors, security measures, retention, transparency and any applicable registration/notice duties still require a local-law review.
- Article 19 continues to require processing purposes to correspond to those declared at collection; a change of purpose requires consent for the changed purpose. A marketing-attribution purpose is not silently covered by the Shop's current checkout-fulfilment notice. See [the current consolidated law](https://lex.uz/ru/docs/4396428).

**Updated gate:** Singapore is on the adequate-protection list and the Neon production branch is in Singapore, but the live Shop runtime connection and the full Article 15 / Resolution No. 415 treatment of the actual vendor arrangement must be confirmed before enabling new attribution processing. The separate marketing purpose, evidence/withdrawal path and retention policy still need owner approval and counsel review.

## 4. Proposed first-party attribution contract

The design should be minimal and server-validated.

### Fields eligible for collection (proposal)

Only capture a strict allowlist:
- source
- medium
- campaign
- term
- content
- captured_at
- landing_path (pathname only, no query string)
- referrer_host (host only, not the full referrer URL)

Do not collect or forward:
- full URLs or arbitrary query parameters;
- names, phone numbers, email addresses, delivery addresses or order notes as attribution fields;
- raw IP addresses or full User-Agent strings;
- authentication cookies, buyer order tokens, staff session tokens or loyalty-wallet identifiers;
- advertising click IDs unless separately assessed and expressly approved;
- customer/order data in AI prompts.

All incoming values must be length-limited, normalised, treated as untrusted input and escaped/encoded on output. Unknown or absent values remain null/unknown; never infer Instagram from a direct or unassigned visit.

### Attribution rules

- Keep first-touch and last non-direct as separate facts.
- A direct visit must not overwrite an existing last non-direct source.
- A coupon code remains a separate influence signal. It is not an extra order or an extra conversion.
- Each order and each monetary amount is counted once.
- The existing Shop coupon field is part of checkout/pricing behaviour; it is not permission to silently add unrelated browser tracking.
- Attribution is optional. Declining it must not alter cart, quote, coupon, loyalty, payment, checkout or fulfilment behaviour.

### Persistence and linkage

Only after privacy and data-location approval:
- use a dedicated first-party marketing preference/attribution mechanism;
- never store this in gr_staff or gr_customer;
- persist the user's choice with enough evidence to establish which purpose/policy version was accepted and when;
- link attribution to an order only when the separate marketing-analytics choice is affirmative;
- preserve null/unknown attribution for users who decline or where no reliable source exists;
- provide a withdrawal path that prevents future capture and defines how previously linked attribution is handled.

The exact cookie/storage mechanism, signing scheme and schema should be selected after the Production hosting/database boundary is verified. Do not let the browser assert trusted attribution as a source of financial truth.

## 5. Decisions and evidence required before implementation

| Gate | Required evidence/decision | Current status |
|---|---|---|
| Production database location | Identify the actual live Shop runtime/connection path and establish whether it uses the `glowrush_cloud` `production` branch in Singapore | **Neon production branch/region confirmed; live Shop runtime wiring still unverified** |
| Cross-border basis | Confirm applicability of Singapore's adequate-protection listing, Article 15 / Resolution No. 415 procedures and Neon/vendor contractual safeguards | **Singapore is listed; actual arrangement still requires legal review** |
| Purpose and notice | Approve a separate, optional marketing-analytics purpose and aligned RU/UZ/EN copy | **Not approved** |
| Consent proof | Decide how consent version, timestamp, choice and withdrawal are recorded and evidenced | **Not designed/finalised** |
| Attribution window | Decide first-touch lookback and last-non-direct update/expiry rules | **Open** |
| Retention | Decide how long raw attribution is retained and when it is deleted or irreversibly aggregated | **Open** |
| Data export | Confirm the dedicated Shop GET-only export fields and ensure no PII/proofs/addresses are exposed | **Not implemented** |

Attribution window and retention are different decisions. A 30-day lookback is a possible starting proposal, not an approved constant. Do not hard-code 30 or 90 days until the owner has chosen and counsel has reviewed the relevant purpose and retention language.

## 6. Implementation sequence after the gates pass

1. **Shop PR B1 — purpose/consent foundation:** implement the approved optional choice, policy version and withdrawal/evidence mechanism. No marketing capture for a declined or unknown choice.
2. **Shop PR B2 — first-party attribution:** capture allowlisted first-touch and last-non-direct values, preserve them across direct revisits, apply the approved window/expiry, validate server-side and pass only a minimised object into order creation. Test checkout retries/idempotency and refusal/withdrawal.
3. **Shop PR C — read-only export:** dedicated machine credential; GET-only cursor/event export for orders, delivery, receipts, refunds and permitted attribution dimensions; never expose customer PII, payment proof, delivery address, staff data or buyer order tokens.
4. **Social connector:** server-side allowlisted Shop origin, dedicated secret, bounded timeouts, idempotent sync and redacted D1 facts.
5. **Deterministic analytics:** delivered orders, verified receipt/refund events, currency-separated net revenue, cancellation/refund funnel, coupon and attribution coverage. Keep unknown as unknown.
6. **AI Analytics / Strategist:** only after deterministic facts and provenance are reliable.

## 7. Safety boundaries

- No tracking, consent UI or attribution code was added by this audit.
- No Shop or Social database was queried or modified for this audit.
- No database connection string, production secret or credential was read.
- No customer records, orders, proofs, names, phones, addresses or live order payloads were accessed.
- No migration, Production deployment, order change, Meta action or Instagram publication was performed.
- No cookie-consent or cross-border compliance claim is made; legal review remains required.
