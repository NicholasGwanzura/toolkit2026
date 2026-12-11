# UNFIXED01 — Known Gaps and Unfinished Work

_Updated 2026-10-28. This is a punch list of what is deliberately incomplete, not a wishlist._

## Product/workflow gaps

- **Exams are incomplete end-to-end.** The certifications page's "Start Exam" is a local
  simulation, and there is no student exam-submission UI, so the trainer gradebook stays empty.
  Either build the submission flow or hide both halves until it exists.
- **Field images and installation photos: R2 backfill must be run once in production.**
  Installations and annotated field images are server-backed (`/api/installations`,
  `/api/field-images`) with an IndexedDB offline queue; nothing new is written to localStorage,
  and a one-time client migration (`lib/legacy-local-migration.ts`) uploads and clears any old
  localStorage copies. With the `R2_*` variables set, new images go to R2 (`object_key` /
  `image_keys`) and are served by short-lived signed URLs. Existing base64 rows keep working until
  migrated: run `npx tsx scripts/migrate-field-images-to-r2.ts` (dry run) then `--apply`. Not yet
  exercised against a real bucket. `coc_requests.evidence_images` still stores base64 copies.
- **Vendor ledger attestations are self-reported.** "Reported to NOU" and "shared with client"
  have no counter-signature.

## Not built or not exercised

- **Gemini Live API (Phase 2 voice) not started.** The voice assistant uses a Gemini text
  round-trip (browser STT → Gemini → browser TTS). Realtime/interruptible audio was deferred
  on cost and patchy-connectivity grounds.
- **R2 course-material uploads have never been exercised end-to-end.** Code and credentials
  are in place, but no real upload has been verified against the bucket.
- **End-to-end coverage is a smoke suite, not exhaustive.** Playwright (`npm run test:e2e`, also
  the `e2e` CI job) runs a production build against a real Postgres and covers sign-in per role,
  route protection, the invite flow, the public registry search, the COC request/approve/verify
  flow, technician sign-up, and the two-stage supplier reorder approval. Everything else (admin
  user editing, courses, field toolkit, voice assistant, other sign-up paths) has no browser tests.
- **Rate limiting is in-memory unless Upstash Redis is configured.** Set
  `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to share limits across replicas and
  deploys; without them (or if Redis errors or times out, ~500ms) it falls back to the
  per-instance in-memory store. The Redis path has only been tested against a mocked fetch.
- **No APM/error tracking.** Uptime is checked hourly through `/api/health`, but there is no
  Sentry-style exception tracking or latency metrics.

## Never verified in a browser

Covered by the Playwright suite (no longer manual): the invite flow up to the shown/copyable link
(`/admin/invites` → `/accept-invite` → login; the emailed copy needs a real Resend key), and the COC
flow (`/jobs/request-coc` → `/admin/coc-requests` approve → PDF download event → `/verify-coc`). The PDF
contents and QR code are not inspected. A manual click-through is still worth doing for:

- `/admin/users` role and status editing
- Course material upload/download against the real R2 bucket
- The Gemini voice assistant answering a refrigerant-safety question
- The CSP and protective headers across the main dashboards (check the browser console)
- Deployed migration startup (`npm run start`) against a staging database

## Confirmed fine, not gaps

- `ENABLE_DEMO_LOGIN` quick login and the dashboard demo banner are correctly gated (disabled
  in production; the banner only appears for rows explicitly flagged `isDemo`).
- Payments are intentionally absent. No checkout, gateway, or payment fields are wired.
- No hardcoded/mock data remains in production paths that was found in the last sweep.

## Operational dependencies (action needed outside the code)

- **Resend**: domain verification is done, but a real invite send-and-receive has not been
  confirmed.
- **Cloudflare R2**: credentials are set on Railway; the bucket has not been exercised.
- **Gemini**: `GEMINI_API_KEY` is set; the voice assistant is live.
- **DeepSeek**: set `DEEPSEEK_API_KEY`; without it, sizing advice returns a graceful
  "unavailable" message.
- **Scheduled jobs**: set the GitHub `APP_URL` repository variable and `CRON_SECRET` secret (see
  `.github/workflows/cron.yml`). Without them the scheduled workflows fail loudly.
