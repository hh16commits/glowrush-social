# GlowRush Social

Cloudflare Worker powering the GlowRush Instagram publishing studio and PWA.

## Production resources
- Worker: `glowrush-social`
- URL: `https://glowrush-social.hh1676443.workers.dev`
- D1 binding: `DB` → `glowrush-social-db`
- R2 binding: `MEDIA` → `glowrush-social-media`
- Cron: every minute (`* * * * *`)

## Secrets
Never commit secret values. Configure these in Cloudflare or with Wrangler:
- `MEDIA_SIGNING_KEY`
- `META_SYSTEM_USER_ACCESS_TOKEN`
- `SOCIAL_ADMIN_API_KEY`

PowerShell examples (run separately):
```powershell
npx wrangler secret put MEDIA_SIGNING_KEY
npx wrangler secret put META_SYSTEM_USER_ACCESS_TOKEN
npx wrangler secret put SOCIAL_ADMIN_API_KEY
```

## Local verification
Requires Node.js 22+.
```powershell
npm run check
npm test
```

## Deployment
Review the diff and CI before deploying. Production already has live D1/R2 bindings and secrets. Do not apply the baseline D1 schema to the existing database. Verify bindings before any deployment.

## Reels upload flow
1. Browser creates an upload session.
2. Browser uploads 16 MiB multipart parts.
3. Worker validates exact part sizes and checks the first part's ISO-BMFF `ftyp` signature against MP4/MOV MIME.
4. R2 completes the multipart upload and metadata is recorded in D1.
5. Worker creates a Meta media container, polls its status, and publishes when Meta reports `FINISHED`.

### Validation boundary
The Worker validates the container signature only. It does not decode the complete video or verify H.264/AAC codecs, frame rate, duration, dimensions, or rotation metadata. The browser checks duration and dimensions for user feedback, but these checks are not authoritative. Server-grade inspection requires a dedicated media inspection/transcoding service.

### Reliability safeguards
- Browser retries each failed chunk up to three times.
- Failed browser uploads request multipart abort.
- Stale multipart sessions older than 24 hours are cleaned during scheduled invocations.
- Meta container polling can resume by retrying the same post because the container ID is persisted.
- A conditional D1 lease prevents simultaneous publish attempts from the dashboard and Cron.
- If the `/media_publish` request has an ambiguous network outcome, the target is marked `publish_unknown`; automatic retries are blocked to avoid duplicate posts. Reconcile the Instagram account before any manual recovery.
- Attempt count and outcome history are recorded in `social_publish_attempts`.

### D1 migration
The dedicated Wrangler migration directory is `db/migrations` (the historical schema snapshot in `migrations/` is documentation only). Review and back up the live D1 database before applying:
```powershell
npx wrangler d1 migrations list glowrush-social-db --remote
npx wrangler d1 migrations apply glowrush-social-db --remote
```
Do not deploy the Worker until the migration has been reviewed and applied to the intended database.

## Security
This repository is currently public. It contains application source and infrastructure identifiers, but must never contain credentials, access tokens, admin keys, `.dev.vars`, or production data. Change repository visibility to private if source confidentiality is required.