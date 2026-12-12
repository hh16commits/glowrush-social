# GlowRush public Shop — Production topology and legacy API audit

> **Date:** 2026-12-12 (UTC+5)  
> **Status:** read-only infrastructure/source audit. No Worker, DNS record, D1 database, Shop data or secret was modified.  
> **Scope:** public \`glowrush.uz\`, Cloudflare Workers, legacy order API, and current \`hh16commits/glowrush-app\` deployment repository.

## 1. Executive finding

The live public hostname and the new Next.js Shop repository are not currently shown as the same runtime:

- Cloudflare maps \`glowrush.uz\` and \`www.glowrush.uz\` to a Worker named \`glowrush\`.
- The active \`glowrush\` Worker is version **#5**, last deployed **28 August 2026**. Its version metadata identifies it as an asset-serving Worker (\`serve_directly=true\`), with no script handlers and no database/storage bindings.
- The current Shop repository \`glowrush-app\` has a Preview Worker \`glowrush-app-preview\`; its inspected GitHub workflow explicitly deploys that Preview Worker only. The repo's checked-in \`wrangler.jsonc\` also names \`glowrush-app-preview\`.
- A separate Worker \`glowrush-api\` has a D1 binding and contains legacy \`/api/orders\` code. It is **not currently connected to a public hostname, workers.dev subdomain, Worker route, or another Worker by service binding in the inspected Cloudflare account**.
- The Neon project \`glowrush_cloud\` and its \`production\` branch in Singapore exist, but no Worker in the inspected Cloudflare account currently binds to its Hyperdrive config \`glowrush-neon\`.

**Conclusion:** the connected metadata does not prove that the current Next.js Shop is serving the public domain or using the Neon \`production\` branch. Do not assume that a successful Shop Preview deployment is a Production deployment. A controlled Shop Production cutover and an explicit database binding are still separate, unresolved release tasks.

## 2. Public hostname mapping

Cloudflare account metadata (read-only):

| Hostname | Cloudflare service | Environment | Enabled |
|---|---|---|---|
| \`glowrush.uz\` | \`glowrush\` | production | yes |
| \`www.glowrush.uz\` | \`glowrush\` | production | yes |
| \`old.glowrush.uz\` | \`glowrush-arcade\` | production | yes |

The Cloudflare zone \`glowrush.uz\` is active. The zone Worker Routes listing was empty; the hostnames above are configured as Worker Domains.

The DNS record inventory for \`glowrush.uz\` contained the apex, \`www\`, \`old\` and mail-related hostnames. **No \`api.glowrush.uz\` DNS record was present.**

## 3. Current public Worker — \`glowrush\`

Read-only deployment metadata:

- Latest deployment: \`343cc7e8-62c3-47c9-ba7b-1fe329ec06b3\`.
- Version: **#5**, ID \`9e5ed4c9-8031-4e2c-a87d-37bba38ed5d9\`.
- Created/deployed: \`2026-08-28T09:14:48Z\`.
- Traffic: **100%**.
- Runtime metadata: \`assets.serve_directly=true\`.
- Script handlers: none in returned version metadata.
- Bindings: none (no D1, R2, Hyperdrive or service binding).

This is consistent with an asset-serving/static Worker, not the new Next.js Shop Worker. It does not prove what exact HTML/product data a browser receives, because no live page crawl or route request was performed as part of this audit.

## 4. Current Shop repository and Preview boundary

Repository: \`hh16commits/glowrush-app\` (private).

Verified repository configuration:

- \`wrangler.jsonc\` names \`glowrush-app-preview\`.
- It defines Preview-only R2 bucket \`glowrush-payment-proofs-feature-preview\`.
- Its \`HYPERDRIVE\` binding points to \`glowrush-preview-db\`.
- \`.github/workflows/deploy-preview.yml\` checks \`PREVIEW_DATABASE_URL\`, applies Prisma migrations to the Preview DB, builds and deploys only \`glowrush-app-preview\`, then checks the Preview URL.
- The inspected GitHub workflow directory contains \`build-cloudflare.yml\` and \`deploy-preview.yml\`; no Shop Production deployment workflow was present in that directory at audit time.
- Current Shop main: \`e20d94645e096d581411aec4d738a60926415e3e\`.
- Shop CI run \`48969937608\` and Preview Deploy run \`48969937561\` succeeded. They establish CI/Preview only, not Production cutover.

Cloudflare confirms \`glowrush-app-preview\` has a Hyperdrive binding to \`glowrush-preview-db\` and R2 bucket \`glowrush-payment-proofs-feature-preview\`. The Worker \`glowrush\` that owns the public hostname has no bindings.

## 5. Neon Production and Preview branch mapping

Read-only Neon metadata resolves the Cloudflare Hyperdrive endpoints:

| Cloudflare Hyperdrive | Neon project | Neon branch | Region |
|---|---|---|---|
| \`glowrush-neon\` | \`glowrush_cloud\` | \`production\` (primary/default) | \`aws-ap-southeast-1\` |
| \`glowrush-preview-db\` | \`glowrush_cloud\` | \`glowrush-preview\` | \`aws-ap-southeast-1\` |

Neon documents \`aws-ap-southeast-1\` as Singapore. Official documentation:
- https://neon.com/docs/introduction/regions
- https://neon.com/docs/faq/check-neon-project-region

The Preview Worker is bound to the Preview branch. A Worker binding to \`glowrush-neon\` was not found among the 14 scripts inspected in the connected Cloudflare account. This confirms the existence/location of the Neon branch named \`production\`, but **not that the current public Shop runtime uses it**.

No Neon SQL was run. No connection string, password, GitHub secret or Cloudflare Worker secret was accessed.

## 6. Legacy Worker \`glowrush-api\` — latent PII exposure risk

Read-only metadata for a separate Worker named \`glowrush-api\`:

- Latest deployment: \`19ebae86-2a77-4033-84ec-2eb9c8a39eb1\`.
- Version **#10**, ID \`9da44abd-6096-4af3-8906-07bea119eeb9\`.
- Deployed: \`2026-08-28T08:56:00Z\`.
- Traffic: **100%** within that Worker's deployment history.
- Bindings: D1 \`DB\` (database ID \`11473a38-655f-44b6-96c0-547b5ccbc4e2\`) and Secrets Store binding \`ORDER_API_KEY\`.
- \`workers.dev\` subdomain: \`enabled=false\`, \`previews_enabled=false\`.
- No Worker Domain was listed for \`glowrush-api\`.
- No Worker Route was configured for \`glowrush-api\` in zone \`glowrush.uz\`.
- A settings scan across all 14 Worker scripts found no service binding targeting \`glowrush-api\`.
- The zone DNS record inventory contained no \`api.glowrush.uz\` record.

### Source-level risk

The deployed Worker source contains routes:
- \`GET /api/products\`;
- \`GET /api/orders\`;
- \`POST /api/orders\`.

The \`GET /api/orders\` handler queries D1 table \`orders\` and returns customer name, phone, city, delivery address, delivery/payment method, total, items, status and creation timestamp. The function has no authentication/authorisation guard in its source. The configured \`ORDER_API_KEY\` binding is not referenced in the inspected source.

The endpoint was **not called**. No D1 table, order row or customer record was read.

### Reachability assessment

This is a **latent high-risk handler if it is exposed again**, not a confirmed public leak at audit time. The current Cloudflare configuration shows the Worker has no workers.dev subdomain, custom domain, DNS record, route or service binding. Do not call or route this Worker just to test it.

Before any future exposure or reuse:
1. remove or protect the unauthenticated \`GET /api/orders\` path;
2. use a dedicated server-to-server credential with constant-time validation and rotation;
3. enforce field-level minimisation and never return names/phones/addresses to Marketing Hub;
4. add explicit route, role, CORS and rate-limit tests;
5. keep the old D1 API separate from the new Shop/Postgres Neon contract unless a reviewed migration plan says otherwise.

Do not simply attach \`api.glowrush.uz\`, add a service binding, or expose \`workers.dev\`. Do not use this legacy API for the Marketing Hub order export.

## 7. Unresolved product/release decisions

| Item | Evidence status | Next required action |
|---|---|---|
| Public Shop runtime | Public host maps to old asset Worker \`glowrush\` v5 | Confirm intended public app and plan a controlled cutover |
| New Shop Production Worker | Preview only in repo workflow; no Production workflow found | Design a separate Production deployment pipeline with rollback and explicit approval |
| Shop DB binding | Neon \`production\` branch identified, not bound in inspected Worker config | Bind only through reviewed production config/pipeline after confirming ownership and operational readiness |
| Legacy order API | Dormant/unrouted Worker; PII-returning GET lacks auth | Secure or retire in source-controlled work before any exposure |
| Marketing Hub export | No safe Shop export endpoint yet | Build a dedicated GET-only, PII-minimised event export after Shop Production topology is resolved |
| Attribution | Absent from Checkout/Order; purpose and policy unresolved | Follow \`GLOWRUSH_ATTRIBUTION_PRIVACY_GATE.md\`; no tracking until approvals and legal review |

## 8. Safety boundaries observed

- No request was sent to \`GET /api/orders\`; no customer/order rows were read.
- No SQL was executed against either Cloudflare D1 or Neon.
- No Worker source was changed, deployed, detached or deleted.
- No DNS, Worker Domain, Worker Route or workers.dev setting was changed.
- No secret values or database connection strings were read, printed, rotated or copied.
- No Shop code, migration, checkout, order, product, price or inventory record was changed.
- No Instagram content, schedule or Meta Ads action was performed.

## 9. Governing implementation sequence

1. Confirm the intended public Shop deployment target and the actual Production database binding.
2. Decide whether to replace the old static \`glowrush\` site with the new Next.js Shop and prepare an explicit rollback plan.
3. Secure/retire legacy \`glowrush-api\` before any exposure; do not re-expose its current orders route.
4. After the new Shop Production architecture is stable, implement the privacy-approved first-party attribution foundation.
5. Add a separate PII-free read-only Shop export; then implement the Social connector and deterministic sales analytics.
6. Build AI Analytics/Strategist only after deterministic commerce facts and attribution coverage are reliable.

No public-site cutover or Production deployment is authorised by this audit document.
