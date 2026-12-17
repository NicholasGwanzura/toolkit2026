# CODE_STATE — CoolPro (HEVACRAZ technician registry and field toolkit)

| Item | Value |
|---|---|
| Project name | coolpro (package.json `name`) |
| Repository | NicholasGwanzura/toolkit2026 (mirrored to NicholasGwanzura/hevacraz) |
| Commit documented | `1b06a565500f644be86be49275fef547674e1d93` |
| Commit date | 2026-12-16 15:04:09 +0200 |
| Version (package.json) | 0.1.0 |
| Document written | 2026-12-17 |
| Previous version of this document | commit `0db0978` (2026-12-11) |

This document describes the code at the commit above, read together with the uncommitted working tree on 2026-12-17. The working tree differs from the commit: `git status` shows many modified source files under `app/`, `components/` and `lib/`, most `docs/screens` screenshots deleted and a few re-added (the screenshot set is mid-regeneration), and untracked `.claude/` and `eng.traineddata`. The one uncommitted change this document depends on is the accent colour: committed HEAD uses a taupe accent (`#7A6A54` in the `app/globals.css` focus outline), the working tree restores the sage accent `#5A7D5A` with off-white `#FAFAF9` (88 files under `app/`, `components/`, `lib/` contain `#5A7D5A`, none contain the taupe values). This document describes the sage palette. Test and lint results in section 10 were run on the working tree. Statements are taken from the code; "NOT FOUND" means the code does not contain it and "UNCLEAR" means the code does not settle it. No passwords, keys, tokens or secret values are included; environment variables are listed by name and purpose only.

### Last 20 commits

| Commit | Date | Message |
|---|---|---|
| `1b06a56` | 2026-12-16 | Role pages, technician directory, GasCard refrigerant data and app polish |
| `608cff7` | 2026-12-16 | Two-step HEVACRAZ/NOU approvals, review modal, CoC sector rules, trainer plans |
| `1a32cba` | 2026-12-14 | App-wide redesign: drawers, 3-step flows, list/card views, form fields |
| `7002167` | 2026-12-12 | Standardise ministry name to Ministry of Environment, Climate and Wildlife |
| `2046ce5` | 2026-12-12 | Sourced Zimbabwe climate data, admin supplier compliance review |
| `c05b68d` | 2026-12-12 | Upgrade Next.js to 16.5.1, rebuild sizing tool, verifiable certificates and site-wide design pass |
| `cf2b35b` | 2026-12-12 | UX audit fixes, new admin/supplier/safety components and seeded screen captures |
| `27057dc` | 2026-12-12 | Add public Resources page with installation field guide, CODE_STATE handover doc, await login rate-limit calls |
| `d3f8c83` | 2026-12-11 | Add script that screenshots every screen with seeded fake data |
| `34df0a8` | 2026-12-11 | Fix supplier sale logging, invite sign-in and Verify Buyer data exposure |
| `0db0978` | 2026-12-11 | Add NOU officer role, R2 image storage, shared rate limiting, paging and e2e tests |
| `d532c56` | 2026-12-11 | Merge remote-tracking branch 'hevacraz/main' |
| `800b866` | 2026-12-11 | Close audit gaps across security, backend, UI and ops |
| `be21e83` | 2026-11-16 | Install optional native build dependencies |
| `65d242f` | 2026-11-03 | Hide Technician Skills on sign-up and in the registry filter |
| `6dd7c0f` | 2026-11-03 | Rename to Public Verification Portal and remove the hero slide buttons |
| `b7a9824` | 2026-11-03 | Split commercial refrigeration into assembly and service sub-sectors |
| `f988389` | 2026-11-03 | Add Technician Skills and rename specialisation to RAC Sub-sector |
| `d3764f8` | 2026-11-03 | Rename the verification portal and a specialisation, and fix the headline |
| `fdfc796` | 2026-11-02 | Optimise images, make Emergency Mode work offline, and reorder the menus |

### Changes since the previous version (0db0978 to 1b06a56)

10 commits, 870 files changed (`git diff --stat 0db0978..HEAD`, which includes 218 files under `docs/screens` and 10 under `db/migrations/meta`). Details are in the sections named in brackets and in section 12.

- Next.js 16.5.1, React 19.3.1; `qrcode` added; fonts are now Public Sans and JetBrains Mono, self-hosted (section 2).
- Migrations 0048 to 0056 added: 57 SQL files, 39 tables, 42 enums, 9 foreign keys (section 4).
- 160 route files under `app/api` (was 141): 23 new handlers, `/api/sizing-advice` and `/api/voice-assistant` removed (section 5).
- 88 pages (was 82). New: `/nou/applications`, `/admin/trainings`, `/admin/supplier-compliance`, five role pages under `/for-*`. `/library`, `/for-businesses`, `/emergency-mode` and `/whatgas` are redirects (section 6).
- National Certificate of Competency and Technician ID Card, issued, replaced and revoked, with QR verification (sections 5, 6, 9).
- Two-step approvals: HEVACRAZ recommends, the National Ozone Unit decides, with a shared 3-step review modal and a supplier site-visit gate (sections 4, 5, 6).
- Sizing tool rebuilt as `components/sizing/*` with sourced Zimbabwe climate data; the AI review and `app/api/sizing-advice` were removed (section 7).
- Voice assistant, Gemini, Emergency Mode and the offline emergency scripts were removed in 1b06a56; `GEMINI_API_KEY` is no longer read (sections 3.4, 5, 11).
- Certificates of Conformity now require a commercial or industrial sector, refrigerant, charge and a photo (sections 4, 5, 6).
- Tests: 139 vitest files and 1005 tests (was 74 and 526); 8 Playwright specs with 22 tests (was 6 and 14) (section 10).


## 1. Purpose and users

The application ("coolpro", package name `coolpro`) is a single Next.js codebase that combines two things, both visible in the route tree under `app/`:

- **A technician and supplier registry / compliance platform** (Zimbabwe refrigeration and air-conditioning sector). Evidence: routes `/technician-registry`, `/admin` (compliance report, COC requests, accidents), `/suppliers`, `/supplier-compliance`, `/supplier-onboarding`, `/nou-dashboard`, `/certifications`, `/certificate-verification`, `/verify-technician`, `/verify-coc`, `/supplier-register`, `/contractor-onboarding`, `/rewards`; public pages `/join`, `/membership`, `/for-technicians`, `/for-students`, `/for-technicians-and-students`, `/for-suppliers`, `/for-contractors`, `/for-suppliers-and-contractors` (`/for-businesses` now redirects to the last one); `/nou/applications` (NOU final approvals), `/admin/supplier-compliance` and `/admin/trainings` (admin review queues). The default site URL in code is `zimhvacregistry.org` (`lib/site-url.ts`).
- **A field toolkit for technicians**: `/sizing-tool` (labelled "Commercial Refrigeration Sizing Tool"), `/field-toolkit`, `/field-operations` and `/job-planner` (job planner), `/refrigerants` (labelled Refrigerant Database in the menus; `/whatgas` now permanently redirects to it), `/safety-center` (`/emergency-mode` now permanently redirects to it), `/health-safety`, `/resources`, plus a nameplate OCR scanner (tesseract.js, assets copied to `public/ocr` by `scripts/copy-ocr-assets.mjs`) with an optional DeepSeek text cross-check (`/api/ocr-scans/ai-check`). The sizing tool no longer calls any AI service, and the voice assistant and Emergency Mode were removed in commit 1b06a56.
- **A learning hub (LMS)**: `/learn`, `/learn/manage`, `/learn/approvals`, with course materials stored in Cloudflare R2, plus `/events`.

The sidebar names the dashboard "My Dashboard" for technicians and contractors, and uses "My" labels on their own tools (My Job Planner, My Field Toolkit, My Sizing Tool, My Certifications, My Rewards) (`components/layout/sidebar-nav.ts`).

### User roles

Defined in three places that agree: `db/schema/users.ts` (Postgres enum `user_role`), `types/index.ts` (`UserRole` union), `lib/roles.ts` (`ROLES`, `ROLE_LABELS`; `VALID_ROLES` is derived from the DB enum). Migration `0003_drop_regulator_role.sql` removed an earlier `regulator` role; `0046_nou_officer_role.sql` added `nou_officer`. Role-to-route rules are in `lib/route-access.ts` (`ROUTE_ROLE_RULES`, longest-prefix match); menus in `components/layout/sidebar-nav.ts`. Descriptions below are inferred from that access.

| Role (code value) | Label | Inferred purpose (from route access / menus) |
|---|---|---|
| `technician` | Technician | Field user. Dashboard/toolkit, sizing tool, field toolkit, job planner, field operations, COC requests (`/jobs/request-coc`, commercial and industrial installations only), learning, refrigerant database, certifications, rewards, resources, safety and incident reports. |
| `contractor` | Contractor | Same access as technician, plus `/contractor-onboarding`. |
| `trainer` | Trainer/Assessor | Learning hub (menu label "Training Sessions"), manage courses (`/learn/manage`), plan training sessions (these go live only after HEVACRAZ approval), read access to Technician Registry, certifications, resources, safety. No sizing tool or job planner. |
| `lecturer` | Lecturer | Same route access as trainer in the rules reviewed. |
| `student` | Student | Learning hub, certifications, safety and incident reports, events, refrigerant catalogue. No registry, sizing tool or job tools. |
| `vendor` | Vendor/Supplier | Supplier area: supply reports, gas reorders, verify buyer, supplier compliance and onboarding; also rewards, events, refrigerant catalogue. |
| `org_admin` | Organization Admin | Everything under `/admin` (reporting, refrigerants, contractors, COC requests, accidents, supplier compliance, training approvals), course approvals, technician registry (including issuing National Certificates and ID cards), NOU dashboard, HEVACRAZ recommendation step for applications, supplier approvals, plus most toolkit pages. Has its own menu (`ADMIN_NAV_SECTIONS`). |
| `nou_officer` | NOU Officer | National Ozone Unit reviewer: NOU Dashboard, Registration Approvals (`/nou/applications`, final decision on technician, contractor and supplier applications), Reorder Approvals (`/suppliers/approvals`), dashboard and refrigerant catalogue. Menu group is labelled "Ozone Unit". |

Notes: `ROUTE_ROLE_RULES` is the enforcement list; `proxy.ts` and API handlers (`requireRole` in `lib/server/auth.ts`) were not audited in full for this section. A demo login switch exists (`ENABLE_DEMO_LOGIN`, see section 11). `ROUTE_ROLE_RULES` changes since the last version: `/emergency-mode` rule and protected prefix removed; `/admin/supplier-compliance` and `/nou/applications` rules added (`/nou` added to the protected prefixes); `/suppliers/reorder` now also allows `org_admin`; `/certificate-verification` no longer lists `technician` or `student`.

## 2. Tech stack and hosting

Versions: "package.json" is the declared range; "installed" is read from `node_modules/<pkg>/package.json` in the working copy.

| Component | Technology | package.json | Installed | Where used |
|---|---|---|---|---|
| Framework | Next.js (App Router) | ^16.5.1 | 16.5.1 | `app/`, `proxy.ts`, `instrumentation.ts`, `next.config.ts` (CSP and security headers) |
| UI runtime | React / React DOM | ^19.3.1 | 19.3.1 / 19.3.1 | all pages |
| Language | TypeScript | ^5 | 5.9.3 | whole repo |
| Styling | Tailwind CSS 4 (+ `@tailwindcss/postcss`) | ^4 | 4.1.18 | `app/globals.css`, `styles/` |
| UI libraries | react-aria-components; lucide-react; @remixicon/react; clsx; tailwind-merge. `geist` is still a dependency (^1.7.0, installed 1.7.0) but no file under `app`, `components` or `lib` imports it | ^1.22.1; ^0.574.0; ^4.9.0 | 1.22.1; 0.574.0; not checked | components |
| Fonts | Public Sans (variable, normal and italic) and JetBrains Mono (variable), self-hosted woff2 under `app/fonts` through `next/font/local`; HONOR Sans removed (c05b68d). `app/fonts/instrument-sans.ts` and `perfect-corporate.ts` still exist but nothing imports them | n/a | n/a | `app/layout.tsx`, `app/fonts/public-sans.ts`, `app/fonts/jetbrains-mono.ts`; Tailwind `font-sans` and `font-mono` (JetBrains Mono is used for metadata: IDs, registration numbers, dates, emails, phones, counts); the server-side PDFs read the TTFs in `public/fonts/public-sans` |
| Data fetching / charts | swr; recharts | ^2.4.1; ^3.7.0 | 2.4.1; 3.7.0 | client pages and dashboards |
| PDF / QR / barcode | jspdf (+ jspdf-autotable), html2canvas, canvg, qrcode.react, qrcode (+ @types/qrcode), @zxing/library | jspdf ^4.1.0; qrcode ^1.5.4; @zxing/library ^0.23.0 | jspdf 4.2.1; qrcode 1.5.4; @zxing/library 0.23.0 | certificates, exports, QR, scanning; `qrcode` is imported by `lib/server/national-certificate-pdf.ts` and `components/CocPdfButton.tsx` |
| OCR | tesseract.js (+ `@tesseract.js-data/eng`) | ^7.0.0 | 7.0.0 | nameplate scanner (`lib/ocr-engine.ts`, `lib/nameplateScan.ts`); engine files copied to `public/ocr` in `prebuild` |
| Validation | zod | ^4.6.7 | 4.6.7 | API input validation |
| Database | PostgreSQL (README says Neon) | n/a | n/a | connection via `DATABASE_URL` |
| DB driver (app) | `pg` (node-postgres `Pool`, max 10, 30 s statement timeout) | ^8.23.0 | 8.23.0 | `db/client.ts`, `scripts/migrate.mjs` |
| DB driver (seed only) | `@neondatabase/serverless` | ^1.1.0 | 1.1.0 | `db/seed.ts` only (grep found no other use) |
| ORM / migrations | drizzle-orm; drizzle-kit | ^0.45.2; ^0.31.10 | 0.45.2; 0.31.11 | `db/schema/*`, `db/migrations/` (57 SQL files, 0000 to 0056), `drizzle.config.ts` |
| Auth | Custom (no NextAuth/Clerk). Signed session token `base64url(JSON payload).HMAC-SHA256` in cookie `coolpro_session` (HttpOnly, SameSite=Lax, Secure in production, 15-minute max age). Edge-compatible verify in `lib/server/auth-edge.ts` (Web Crypto). Session also checks user status and a `sessionVersion` against the DB. Passwords hashed with bcryptjs. | bcryptjs ^3.0.3 | 3.0.3 | `lib/server/auth.ts`, `auth-edge.ts`, `password.ts`, `session-secret.ts`, `proxy.ts` |
| Rate limiting | In-memory per process, or Upstash Redis REST (fixed window) if configured | n/a (plain `fetch`) | n/a | `lib/server/rate-limit.ts` |
| Email | Resend | ^6.16.0 | 6.16.0 | `lib/server/email.ts`; delivery-status webhook `POST /api/webhooks/resend` |
| Object storage | Cloudflare R2 via S3 API (`@aws-sdk/client-s3`, `s3-request-presigner`) | ^3.1079.0 | client-s3 3.1079.0 | course materials and field images (`lib/server/r2.ts`, `field-image-storage.ts`) |
| AI | Google Gemini: NOT USED any more. `services/gemini.ts` and the voice assistant were deleted in 1b06a56; `@google/genai` ^2.10.0 (installed 2.10.0) is still in package.json but no file under `app`, `components`, `lib`, `services`, `db` or `scripts` imports it | ^2.10.0 | 2.10.0 | none |
| AI | DeepSeek (plain HTTPS to `api.deepseek.com/chat/completions`) | n/a | n/a | `services/deepseek.ts`; `app/api/ocr-scans/ai-check` (the `app/api/sizing-advice` route was removed in 1a32cba) |
| External data | WhatGas / OzonAction trade-names service, base URL `https://services.ozonaction.org/TradeNamesServiceV2/WhatODSSvc.svc` | n/a | n/a | `lib/whatgas/client.ts`, `lib/whatgas/auto-sync.ts`, `/api/cron/whatgas-sync` |
| Unit tests | vitest | ^3.2.4 | 3.2.7 | `*.test.ts`, `npm test` |
| E2E tests | Playwright (chromium) | ^1.66.0 | 1.66.0 | `e2e/`, `playwright.config.ts` (port 3100, production build, real Postgres) |
| Lint | eslint 9, eslint-config-next ^16.5.1 | ^9 | eslint-config-next 16.5.1; eslint not checked | `eslint.config.mjs` |
| Node.js | Node 22 | none (`engines` field NOT FOUND) | local machine has v24.22.1 | `nixpacks.toml` uses `nodejs_22`; CI uses Node 22 |

### Hosting and domain

| Item | Finding |
|---|---|
| Intended host | Railway via Nixpacks (`nixpacks.toml`; `README.md` and `.env.example` say Railway). No `railway.json`/`railway.toml` found in the repo. Whether Railway is actually in use in production is UNCLEAR (code cannot show it). |
| Alternative | `vercel.json` exists with only `{"framework": "nextjs"}`; README says it is kept but Railway is the current target. |
| Database host | README and `.env.example` say Neon Postgres. Code only requires a Postgres connection string; CI/e2e use plain `postgres:16`. |
| Domain | Fallback in `lib/site-url.ts`: `process.env.NEXT_PUBLIC_SITE_URL ?? 'https://zimhvacregistry.org'`. The actual production domain is UNCLEAR (set via env var). |
| CI | `.github/workflows/ci.yml` (typecheck, lint, vitest, build, `npm audit --omit=dev --audit-level=high`, then a Playwright e2e job on a Postgres 16 service). `cron.yml` and `health-check.yml` are scheduled callers (section 11). |
| Image host | `next.config.ts` allows remote images from `images.unsplash.com`. |
| Security headers | `next.config.ts` sets a Content-Security-Policy (self-only plus `https:` for images/connect). |

## 3. Architecture

### 3.1 Folder structure

Next.js 16.5.1 (App Router), Drizzle ORM 0.45 over `pg` (node-postgres), SWR for client fetching.

```
coolpro2026/
  app/                  Next.js App Router
    (app)/              Signed-in application pages (dashboard, learn, admin, field-toolkit, whatgas, job-planner,
                        jobs, certifications, rewards, suppliers, supplier-compliance, supplier-onboarding,
                        technician-registry, refrigerants, sizing-tool, safety, safety-center, health-safety,
                        field-operations, events, resources, nou-dashboard, nou/applications, contractor-onboarding,
                        certificate-verification; whatgas and emergency-mode are redirect-only pages);
                        has shared layout with Sidebar/Topbar
    (auth)/             login, activate-account, forgot-password, reset-password
    (marketing)/        Public site: about, contact, faq, for-technicians, for-students, for-technicians-and-students,
                        for-suppliers, for-contractors, for-suppliers-and-contractors, join, membership, privacy,
                        terms, training, verify-email; for-businesses and library are redirects
    accept-invite/      Invite acceptance page
    supplier-register/  Public supplier registration
    verify-coc/         Public Certificate of Conformity verification
    verify-technician/  Public technician verification
    api/                Route handlers (45 top-level groups, e.g. auth, users, technicians, national-certificates, courses,
                        gas-logs, installations, field-images, nou, cron, webhooks/resend, public, admin)
    fonts/              Local font files (Public Sans, JetBrains Mono; unused Instrument Sans and Perfect Corporate)
  components/           React UI (top-level components plus subfolders admin, base, certifications, coc,
                        course-management, dashboard, events, field-toolkit, foundations, job-planner, layout, learn,
                        marketing, refrigerant, registry, rewards, safety, sizing, student, supplier, technician,
                        training, ui, verify)
  lib/                  Shared logic (client hooks, pure domain logic, unit tests *.test.ts)
  lib/server/           Server-only helpers (auth, email, rate limit, R2, audit, validation)
  lib/whatgas/          WhatGas (UNEP refrigerant catalogue) client, mapper, repository, sync, auto-sync, analytics
  lib/gascard/          UNEP OzonAction Gas Card parser (used by scripts/import-gascard.ts)
  services/             Third-party AI client: deepseek.ts (gemini.ts removed)
  db/                   client.ts (pool), schema/*.ts (28 files plus index.ts), migrations/ (57 .sql + meta/), seed.ts
  scripts/              migrate.mjs, copy-ocr-assets.mjs, seed-free-courses.ts, remove-demo-training.ts,
                        migrate-field-images-to-r2.ts, import-gascard.ts
  capture_screens.ts,   Screenshot every screen from seeded fake data into docs/screens (settings in .env.screens,
  capture_screens.seed.ts  template .env.screens.example)
  constants/, types/, utils/, styles/   Static data (refrigerants, registry, rewards, job planner), shared TS types, helpers
  public/               sw.js, offline.html, manifest.webmanifest, icons, fonts (public-sans), images, logos,
                        ocr (tesseract worker/lang data), downloads (installation field guide PDF and cover)
  e2e/                  Playwright specs (auth, coc, invite, join-technician, national-certificate, registry,
                        reorder-approval, supplier-compliance-review)
  docs/                 role-dashboard-fact-sheets, UX_AUDIT.md, screens (screenshots and INDEX.md)
  .github/workflows/    ci.yml, cron.yml, health-check.yml
  proxy.ts              Page-gating (Next 16 "proxy", formerly middleware)
  instrumentation.ts    Server start hook
```

### 3.2 Main modules

| Area | Contents (verified from files) |
|---|---|
| `lib/api.ts` | Client-side API layer ("use client"): `fetcher`, `post`, `sendJson`, `ApiError`, and SWR hooks (`useSWR`, `useSWRInfinite`) per resource; `revalidateList` calls SWR `mutate` after writes. Handles 401 via `handleUnauthorized` (lib/session-expiry.ts). |
| `lib/auth.tsx`, `lib/useClientSession.ts` | Client session context; caches the user object in localStorage (`coolpro_user`); logout deletes `coolpro-pages-*` Cache Storage entries. |
| `lib/route-access.ts`, `lib/roles.ts` | Route prefix lists and role rules used by `proxy.ts`. |
| `lib/server/auth.ts`, `auth-edge.ts`, `session-secret.ts` | HMAC-SHA256 signed session cookie `coolpro_session`; `requireRole(req, roles)`; edge-safe parser used by proxy. |
| `lib/server/*` (other) | email (Resend) and email-log, rate-limit (Upstash Redis REST with in-memory fallback), r2 (Cloudflare R2 via AWS S3 SDK, presigned URLs), field-image storage, audit, notifications, password and reset, invites/activation, validators (registration, ledger, LMS, reorder), file-signatures, cron-auth, env-check, membership/registration number generators. |
| `lib/whatgas/` | WhatGas client, mapper, repository, sync, freshness, cache, analytics, auto-sync. |
| `lib/` domain logic | exam, course-progress/journey/readiness, planner-* (charge, conflicts, lifecycle), expiry-reminders, equipment-*, nameplate-* (OCR post-processing, AI suggestions, electrical and extra plate fields), recovery-emissions and recovery-analytics, sizing-* and zimbabwe-climate (sizing tool, section 7), national-certificate and certificate-eligibility, registration-number and verification-status (public verification rules), review-modal, training-approval, coc-eligibility, site-visits and supplier-kyc, action-queue, reporting-summary, compliance-stats, PDF helpers (checklist-pdf, gas-log-pdf, sizing-report-pdf, field-image-pdf, pdf-brand), i18n. Server-only counterparts are in `lib/server` (`two-step-review.ts`, `national-certificates.ts`, `national-certificate-pdf.ts`, `certificate-token.ts`, `site-visits.ts`, `supplier-kyc.ts`, `nou-queue.ts`). |
| `lib/offline-queue.ts`, `gas-log-queue.ts`, `offline-record.ts`, `legacy-local-migration.ts`, `useOnlineStatus.ts`, `pwa.ts` | Offline support (see 3.4). |
| `services/deepseek.ts` | Server-side DeepSeek call used by `/api/ocr-scans/ai-check` (advisory second read of nameplate OCR text). Key read from environment. `services/gemini.ts` was deleted in 1b06a56. |
| `db/client.ts` | Lazily creates a `pg` Pool (max 10, 30 s statement timeout, 10 s connect timeout) and a Drizzle instance exposed through a Proxy; `DATABASE_URL` required. |
| `scripts/migrate.mjs` | Runs Drizzle migrations from `db/migrations`; wired as `prestart` in package.json. |
| `components/` | Feature panels (FieldToolkit, LMS, JobPlanner, SupplierManagement, NouDashboard, ImageAnnotationWorkbench, OcrNameplateScanner, `components/sizing/*`, `components/ui/*`, etc.; the Emergency Mode panel and voice UI were removed) and shared UI. |

### 3.3 Data flow, browser to database

1. A client component calls a hook or function in `lib/api.ts`. Reads use SWR with `fetch(url, { credentials: 'include' })`; writes use `fetch` POST/PATCH/PUT and then revalidate SWR keys.
2. The request reaches a route handler under `app/api/**/route.ts`. 131 route files reference `requireRole`; the national-certificate read routes use `authoriseViewer` (a session check, `lib/server/national-certificate-access.ts`); public routes (login, public verification, contact, cron, webhooks) do not use it.
3. Authentication and authorisation: `requireRole(req, allowedRoles)` in `lib/server/auth.ts` reads the `coolpro_session` cookie, verifies the HMAC signature and expiry, then queries the `users` table to confirm the user is `active` and that the token's `sessionVersion` equals `users.session_version`. It throws a `Response` 401 (no valid session) or 403 (role not allowed). Cookie flags: HttpOnly, SameSite=Lax, Secure in production.
4. Handlers use Drizzle (`db` from `db/client.ts`) which uses the shared `pg` Pool to query PostgreSQL. Roles are enforced in application code (no database-level RLS, see section 4).
5. Page gating, `proxy.ts` (matcher excludes `/api`, `/_next/static`, `/_next/image`, `favicon.ico`): reads the `coolpro_session` cookie and parses it without verifying the signature (`parseSessionUnsafe`, from `lib/server/auth-edge.ts`). Behaviour:
   - Path in `PROTECTED_ROUTE_PREFIXES` and no session: redirect to `/login?next=<path>`.
   - `/login` while signed in (unless `flow=supplier`): redirect to `/dashboard`.
   - Role `org_admin`: allowed everywhere.
   - Otherwise the longest-prefix rule in `ROUTE_ROLE_RULES` is applied; a role not in the rule is redirected to `/dashboard`.
   The proxy is only a UI gate (signature not checked there); API routes do the authoritative check.
6. Binary/object data: course materials and field images use Cloudflare R2 through `lib/server/r2.ts` (presigned URLs). Applicant and technician documents are stored as `bytea` in Postgres.

### 3.4 Offline and sync

| Mechanism | File | Detail |
|---|---|---|
| Service worker | `public/sw.js` (cache version `v6`), registered by `components/ServiceWorkerRegistrar.tsx` in `app/layout.tsx`, production only | Pages `/field-toolkit`, `/safety-center`, `/sizing-tool`, `/whatgas` and `/resources` (`SAVED_PAGES`) are saved after a successful load and served from the saved copy only when the network fails (network first); a page never saved shows `/offline.html`. `/_next/static/` and `/ocr/` (tesseract engine) are cache-first. Precached: `/offline.html` and `/manifest.webmanifest`. Requests to `/api/` and non-GET requests are never intercepted or cached. A `warm-offline-pages` message (sent once per browser session from `app/(app)/layout.tsx` when online) makes the worker pre-fetch the saved pages and their `_next/static` assets; a response that was redirected (signed out) is not saved. Saved pages are deleted on logout (`lib/auth.tsx`). The `/emergency-safety/*.json` scripts and the Emergency Mode page were removed in 1b06a56 (`/whatgas` now only redirects to `/refrigerants`, so that saved entry is effectively a redirect). |
| Web manifest | `public/manifest.webmanifest` | Standalone display, name and short name "HEVACRAZ", icons 192/512. |
| Online status | `lib/useOnlineStatus.ts` (`useSyncExternalStore` on `online`/`offline` events), `lib/pwa.ts` (`usePWA`), `components/OfflineBanner.tsx`, `components/Topbar.tsx` | UI indicator only. |
| IndexedDB queue | `lib/offline-queue.ts` `useOfflineQueue(kind, userId, send)` | DB `coolpro-offline`, object store `queues`, key `<kind>:<userId>`. Used for `installations` (components/field-toolkit/InstallationsTab.tsx) and `field-images` (components/ImageAnnotationWorkbench.tsx). Each item has a client UUID `ref`, payload and `savedAt`. |
| localStorage queue | `lib/gas-log-queue.ts` `useGasLogQueue(userId)` | Key `field_toolkit_pending_sync:<userId>` (from `STORAGE_KEYS.fieldToolkitPendingSync`). Used for refrigerant gas logs (components/field-toolkit/GasRegisterTab.tsx). |
| Server idempotency and time checks | `lib/offline-record.ts`; routes `app/api/installations`, `app/api/field-images`, `app/api/gas-logs` | `validClientRef` accepts UUIDs; a repeated send is matched on `client_ref` (installations, field_image_records) or `client_log_id` (gas_usage_logs) and stored once. `recordedTime` trusts the device `savedAt` only if within 90 days in the past and 1 day in the future, else uses server time. |
| Legacy migration | `lib/legacy-local-migration.ts` `migrateLegacyLocalImages()` | One-time drain of old localStorage keys (annotated images, installations with base64 photos) to the API; invoked from InstallationsTab and ImageAnnotationWorkbench. Records the server permanently refuses (4xx) are dropped; network failures stay for next visit. |

Sync trigger: items are saved on the device first. Sync runs (a) when the queue hook loads for a signed-in user, (b) immediately after `submit`, (c) on the browser `online` event, and (d) on manual `retry`/`retryFailed`. Items send one at a time. `isRetryable` (TypeError, HTTP 401/408/429/5xx) stops the loop and keeps items queued; other errors mark the item `failed` with the message (user can retry or discard). There is no Background Sync API usage and no periodic sync in the service worker.

What works offline: the saved pages listed above (if previously visited or warmed, including the Sizing Tool, whose calculations need no network), OCR engine files if cached, and creating gas logs, installations and annotated field images (queued). Everything else needs the network (all data reads come from `/api`). Other `STORAGE_KEYS` entries in `lib/platformStore.ts` (e.g. language) are localStorage preferences. Only the pages in `SAVED_PAGES` in sw.js are warmed for offline use.

### 3.5 Background jobs

| Job | Trigger | Code |
|---|---|---|
| Start-up env check | Server start | `instrumentation.ts` calls `checkStartupEnv()` (lib/server/env-check.ts). |
| WhatGas in-process auto-sync | `instrumentation.ts` starts it on Node runtime unless `WHATGAS_AUTO_SYNC=off` or no `DATABASE_URL` | `lib/whatgas/auto-sync.ts`: first check 60 s after start, then every hour; runs `runWhatGasSync('daily-incremental','auto-sync')` only if `whatGasSyncDue` (based on sync log) says so. Timers are `unref`ed. |
| Scheduled endpoints | `.github/workflows/cron.yml` (GitHub Actions) | `POST $APP_URL<path>` with `Authorization: Bearer $CRON_SECRET` (secret held in GitHub, value not shown). Schedules (UTC): `0 2 * * *` calls `/api/cron/whatgas-sync?type=daily-incremental`; `0 3 * * 0` calls `...?type=weekly-full`; `0 6 * * *` calls `/api/cron/expiry-reminders`. Also `workflow_dispatch` with a job choice. |
| `/api/cron/whatgas-sync` | Cron route | Auth via `isAuthorizedCronRequest` (constant-time Bearer compare); returns 500 if `CRON_SECRET` unset; runs `runWhatGasSync(type,'scheduled')`; 502 if status failed. |
| `/api/cron/expiry-reminders` | Cron route | Finds active technicians and active memberships whose `expiry_date` is between (now minus `EXPIRED_REMINDER_WINDOW_DAYS`) and +30 days; reminder stages 30 days, 7 days, expired (per `lib/expiry-reminders.ts`); deduplicated via `email_log` rows of type `expiry_reminder` with status `sent` and `related_label`; skips undeliverable placeholder addresses; max 200 per run; sends email (Resend) and an in-app notification; returns counts `{checked, due, sent, failed}`. |
| Other workflows | `.github/workflows/ci.yml`, `health-check.yml` | NOT READ in detail (CI and health check). |
| `vercel.json` | Only `{"framework":"nextjs"}`; no Vercel cron defined. |

Note: the code comments in the cron routes describe the app as self-hosted/with an external scheduler; GitHub Actions is the scheduler present in the repo.

---

## 4. Database schema

Engine: PostgreSQL via Drizzle ORM (`db/schema/*.ts`, `db/schema/index.ts` re-exports all 28 files). 39 tables and 42 pgEnums. Conventions: primary keys are `uuid` with `defaultRandom()` unless stated; timestamps are `timestamp with time zone`. Many cross-table links are soft references (no FK constraint). Only 9 foreign keys exist in the schema (listed per table).

### 4.1 Enums (pgEnum)

| Enum (db name) | Values | File |
|---|---|---|
| user_role | technician, trainer, lecturer, vendor, org_admin, student, contractor, nou_officer | users.ts |
| user_status | active, inactive, suspended, pending | users.ts |
| technician_status | active, inactive, suspended, pending | technicians.ts |
| employment_status | employed, self-employed, unemployed | technicians.ts |
| certification_status | valid, expired, pending | technicians.ts |
| membership_status | active, expired, suspended, revoked | memberships.ts |
| student_application_status | submitted, under-review, approved, rejected | registrations.ts |
| technician_application_status | submitted, under-review, pending-nou, approved, rejected | registrations.ts |
| registration_applicant_role | trainer, lecturer, contractor | registration-applications.ts |
| registration_application_status | submitted, under-review, pending-nou, approved, rejected | registration-applications.ts |
| contractor_application_status | invited, submitted, under-review, approved, rejected | contractors.ts |
| supplier_application_status | submitted, under-review, pending-nou, approved, rejected | supplier-ops.ts |
| site_visit_outcome | satisfactory, issues-found, failed | supplier-ops.ts |
| supplier_compliance_status | draft, submitted, under-review, approved, rejected | supplier-ops.ts |
| supplier_ledger_direction | purchase, sale | supplier-ops.ts |
| counterparty_type | importer, distributor, technician, contractor, retailer, cold-chain-client | supplier-ops.ts |
| supplier_type | importer, wholesaler, distributor, manufacturer, service-partner | supplier-ops.ts |
| certificate_type | distribution-compliance, nou-reporting, traceability-audit | supplier-ops.ts |
| reorder_status | pending_hevacraz, pending_nou, approved, rejected | suppliers.ts |
| rejected_by | hevacraz, nou | suppliers.ts |
| verification_method | reg_number, qr, name | suppliers.ts |
| verification_result | valid, expired, revoked, not_found, not_verified | suppliers.ts |
| course_status | draft, pending_nou, approved, rejected | courses.ts |
| exam_submission_status | pending, graded | courses.ts |
| invite_status | pending, accepted, revoked, expired | invites.ts |
| planner_job_status | scheduled, in-progress, completed, follow-up, cancelled | planner.ts |
| equipment_status | normal, due-soon, overdue | field-scheduling.ts |
| training_session_status | scheduled, open, completed, full, pending_approval, rejected, cancelled | training.ts |
| training_type | course, practical, online, exam, awareness | training.ts |
| event_host | hevacraz, nou, partner | training.ts |
| trainer_certificate_status | draft, submitted-for-admin-approval, admin-approved, rejected, issued | certificate-requests.ts |
| whatgas_sync_status | running, success, partial, failed | whatgas.ts |
| whatgas_sync_type | manual, daily-incremental, weekly-full | whatgas.ts |
| coc_request_status | submitted, approved, rejected | coc-requests.ts |
| installation_status | pending, approved, rejected | installations.ts |
| job_type | COLD_ROOM, C40_FREEZER, C60_FREEZER, C90_FREEZER, FREEZER_ROOM | installations.ts |
| installation_sector | domestic, commercial, industrial | installations.ts |
| reward_redemption_status | requested, fulfilled, rejected | rewards.ts |
| accident_severity | Critical, High, Medium, Low | accidents.ts |
| accident_investigation_status | Open, Under Investigation, Closed | accidents.ts |
| email_log_status | sent, failed, delivered, bounced, complained, delayed | email-log.ts |
| national_certificate_kind | certificate, id_card | national-certificates.ts |

Legend for tables below: "NN" = NOT NULL (nullable column marked "yes"). `ts` = timestamptz. `now` = `defaultNow()`. `rand` = `defaultRandom()` uuid.

### 4.2 Tables

#### users (users.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| name | text | no | | |
| email | text | no | | unique |
| password_hash | text | yes | | bcrypt hash (app uses bcryptjs) |
| role | user_role | no | | |
| region | text | no | | |
| registration_no | text | yes | | |
| qr_token | text | yes | | |
| status | user_status | no | 'active' | |
| session_version | integer | no | 0 | compared with session cookie to revoke sessions |
| is_demo | boolean | no | false | |
| last_login_at | ts | yes | | added by migration 0032 |
| created_at | ts | no | now | |
| updated_at | ts | no | now | |
PK id. FKs: none. Unique: email. Indexes: none declared.

#### password_reset_tokens (password-reset.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| user_id | uuid | no | | FK users.id ON DELETE CASCADE |
| token_hash | text | no | | unique (hash only) |
| expires_at | ts | no | | |
| used_at | ts | yes | | |
| created_at | ts | no | now | |
PK id. FK user_id -> users.id (cascade). Unique token_hash. Index password_reset_tokens_user_id_idx (user_id).

#### technicians (technicians.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| name | text | no | | |
| national_id | text | no | | personal identifier (not shown here) |
| registration_number | text | no | | unique |
| region, province, district | text | no | | |
| contact_number | text | no | | |
| email | text | yes | | |
| specialization | text | no | | |
| technician_skills | text | yes | | migration 0043 |
| certifications | jsonb | no | [] | |
| training_history | jsonb | no | [] | |
| employment_status | employment_status | no | 'employed' | |
| employer | text | yes | | |
| refrigerants_handled | jsonb | no | [] | |
| supplier_id | uuid | yes | | soft link, no FK |
| registration_date | text | no | | date stored as text |
| expiry_date | text | no | | date stored as text |
| status | technician_status | no | 'active' | |
| last_renewal_date, next_renewal_date | text | yes | | |
| qr_token | text | yes | | |
| photo_key | text | yes | | R2 object key |
| survey_data | jsonb | yes | | sector survey answers |
| created_at, updated_at | ts | no | now | |
PK id. FKs: none. Unique registration_number. Indexes technicians_status_idx (status), technicians_expiry_date_idx (expiry_date).

#### technician_documents (technician-documents.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| technician_id | uuid | no | | FK technicians.id CASCADE |
| uploaded_by_user_id | uuid | yes | | FK users.id SET NULL |
| file_name, file_type | text | no | | |
| size_bytes | integer | no | | |
| data | bytea | no | | file stored in database |
| uploaded_at | ts | no | now | |
PK id. FKs as noted. Index technician_documents_technician_idx (technician_id).

#### national_certificates (national-certificates.ts)
Added by migration 0049. One table for both documents a registered technician can be issued: the National Certificate of Competency (`certificate`) and the Technician ID Card (`id_card`). They share issue, reissue, revoke, the numbering scheme and the public verification path (section 5, "National certificates").
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| kind | national_certificate_kind | no | | certificate or id_card |
| technician_id | uuid | no | | FK technicians.id (no cascade) |
| certificate_number | text | no | | unique; server generated `HEVACRAZ-NC-YYYY-NNNNNN` (certificate) or `HEVACRAZ-ID-YYYY-NNNNNN` (ID card serial) |
| verification_token | text | no | | unique; 256-bit random secret carried by the QR code, stored as issued (not hashed) and compared in constant time |
| holder_name, registration_number | text | no | | fixed at issue so a later rename cannot alter a printed document |
| scope | text | no | '' | the technician's specialisation at issue |
| licence_classes | jsonb (string[]) | no | [] | classes held at issue |
| issued_at | ts | no | now | |
| expires_at | ts | no | | the technician's registration expiry at issue (end of that day in Zimbabwe time) |
| issued_by | text | no | | |
| revoked_at | ts | yes | | |
| revoked_reason, revoked_by | text | yes | | |
| superseded_at | ts | yes | | set when a newer document replaces this one |
| superseded_by | uuid | yes | | soft |
PK id. FK technician_id -> technicians.id. Unique certificate_number and verification_token. Index national_certificates_technician_idx (technician_id, kind); partial unique index national_certificates_current_idx (technician_id, kind) WHERE superseded_at IS NULL, so there is at most one current document per technician and kind.

#### memberships (memberships.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| technician_id | uuid | no | | soft link to technicians.id |
| application_id | uuid | yes | | soft link |
| membership_number | text | no | | unique |
| membership_type | text | no | 'standard' | |
| province | text | no | | |
| status | membership_status | no | 'active' | |
| start_date, expiry_date | text | no | | |
| approved_by | text | yes | | |
| approved_at | ts | yes | | |
| created_at, updated_at | ts | no | now | |
PK id. FKs: none. Unique membership_number. Indexes memberships_technician_id_idx, memberships_expiry_date_idx.

#### student_applications (registrations.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| first_name, last_name, email, phone | text | no | | |
| password_hash | text | yes | | |
| polytech, field_of_study, student_id_number | text | no | | |
| enrolment_year | integer | no | | |
| id_document_name | text | yes | | |
| survey_data | jsonb | yes | | |
| status | student_application_status | no | 'submitted' | |
| reviewed_at | ts | yes | | |
| reviewed_by, review_note | text | yes | | |
| submitted_at, created_at | ts | no | now | |
PK id. FKs: none. Partial unique index student_applications_active_email_idx (email) WHERE status in ('submitted','under-review').

#### technician_applications (registrations.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| name, national_id, registration_number, email | text | no | | |
| password_hash | text | yes | | |
| contact_number, province, district, region, specialization | text | no | | |
| technician_skills | text | yes | | migration 0043 |
| employment_status | text | no | 'employed' | text, not the enum |
| employer | text | yes | | |
| years_experience | integer | no | 0 | |
| certifications, refrigerants_handled | jsonb | no | [] | |
| survey_data | jsonb | yes | | |
| status | technician_application_status | no | 'submitted' | `pending-nou` added by migration 0050 |
| reviewed_at | ts | yes | | |
| reviewed_by, review_note | text | yes | | |
| hevacraz_recommended_by_id | uuid | yes | | migration 0050; soft, who recommended |
| hevacraz_recommended_by, hevacraz_reason | text | yes | | migration 0050 |
| hevacraz_recommended_at | ts | yes | | migration 0050 |
| hevacraz_link_to_existing | boolean | yes | | migration 0050; recommendation to link to an existing registry record |
| nou_decided_by_id | uuid | yes | | migration 0050; soft |
| nou_decided_by, nou_decision_reason, nou_return_note | text | yes | | migration 0050 |
| nou_decided_at, nou_returned_at | ts | yes | | migration 0050 |
| approved_technician_id | uuid | yes | | soft link to technicians.id |
| submitted_at, created_at | ts | no | now | |
PK id. FKs: none. Partial unique index technician_applications_active_email_idx (email) WHERE status not in ('approved','rejected') (was `in ('submitted','under-review')` before migration 0050, so a `pending-nou` application still blocks a second one).

#### registration_applications (registration-applications.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| role | registration_applicant_role | no | | trainer / lecturer / contractor |
| first_name, last_name, email, phone, region | text | no | | |
| password_hash | text | yes | | |
| organisation | text | yes | | |
| experience_summary | text | no | | |
| details | jsonb | yes | | role specific answers |
| id_document_name | text | yes | | |
| status | registration_application_status | no | 'submitted' | `pending-nou` added by migration 0050 |
| review_note, reviewed_by | text | yes | | |
| reviewed_at | ts | yes | | |
| hevacraz_recommended_by_id | uuid | yes | | migration 0050; soft, who recommended |
| hevacraz_recommended_by, hevacraz_reason | text | yes | | migration 0050 |
| hevacraz_recommended_at | ts | yes | | migration 0050 |
| nou_decided_by_id | uuid | yes | | migration 0050; soft |
| nou_decided_by, nou_decision_reason, nou_return_note | text | yes | | migration 0050 |
| nou_decided_at, nou_returned_at | ts | yes | | migration 0050 |
| submitted_at | ts | no | now | |
PK id. FKs: none. Index registration_applications_email_idx (email).

#### email_verifications (registration-applications.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| entity_type | text | no | | soft reference |
| entity_id | uuid | no | | soft reference |
| email | text | no | | |
| token_hash | text | no | | hash only |
| expires_at | ts | no | | |
| verified_at | ts | yes | | |
| created_at | ts | no | now | |
PK id. FKs: none. Unique index email_verifications_token_hash_idx (token_hash); index email_verifications_entity_idx (entity_type, entity_id).

#### application_documents (registration-applications.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| entity_type | text | no | | soft reference |
| entity_id | uuid | no | | soft reference |
| file_name, file_type | text | no | | |
| size_bytes | integer | no | | |
| data | bytea | no | | file stored in database |
| doc_type | text | yes | | migration 0051; what the file is (supplier KYC document type) |
| uploaded_at | ts | no | now | |
PK id. FKs: none. Index application_documents_entity_idx (entity_type, entity_id).

#### contractor_applications (contractors.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| email | text | no | | unique |
| company_name, contact_name, phone | text | yes | | |
| region | text | no | | |
| trade_specialization, years_in_operation, team_size | text | yes | | |
| services_offered | jsonb (string[]) | yes | [] | |
| has_safety_certification, biggest_challenge | text | yes | | |
| invited_by | text | no | | |
| status | contractor_application_status | no | 'invited' | |
| reviewed_at | ts | yes | | |
| reviewed_by, review_note | text | yes | | |
| submitted_at | ts | yes | | |
| created_at | ts | no | now | |
PK id. FKs: none. Unique email. No other indexes.

#### invites (invites.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| email | text | no | | |
| role | user_role | no | | |
| region | text | no | | |
| token | text | no | | unique |
| status | invite_status | no | 'pending' | |
| invited_by | text | no | | |
| accepted_at | ts | yes | | |
| expires_at | ts | no | | |
| created_at | ts | no | now | |
PK id. FKs: none. Unique token. Partial unique index invites_pending_email_idx (email) WHERE status = 'pending'.

#### supplier_applications (supplier-ops.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| company_name | text | no | | |
| trading_name | text | yes | | |
| registration_number | text | no | '' | |
| supplier_type | supplier_type | no | 'distributor' | |
| contact_name, email | text | no | | |
| password_hash | text | yes | | |
| import_quota_kg | numeric(12,3) | yes | | migration 0025; null = no quota set |
| phone, province, city, address | text | no | '' | |
| refrigerants_supplied | jsonb (string[]) | no | [] | |
| tax_number, website, notes | text | yes | | |
| survey_data | jsonb | yes | | |
| status | supplier_application_status | no | 'submitted' | `pending-nou` added by migration 0050 |
| reviewed_at | ts | yes | | |
| reviewed_by, review_note | text | yes | | |
| hevacraz_recommended_by_id | uuid | yes | | migration 0050; soft, who recommended |
| hevacraz_recommended_by, hevacraz_reason | text | yes | | migration 0050 |
| hevacraz_recommended_at | ts | yes | | migration 0050 |
| nou_decided_by_id | uuid | yes | | migration 0050; soft |
| nou_decided_by, nou_decision_reason, nou_return_note | text | yes | | migration 0050 |
| nou_decided_at, nou_returned_at | ts | yes | | migration 0050 |
| submitted_at, created_at | ts | no | now | |
PK id. FKs: none. Partial unique index supplier_applications_active_email_idx (email) WHERE status not in ('approved','rejected') (changed by migration 0050).

#### supplier_site_visits (supplier-ops.ts)
Added by migration 0051. HEVACRAZ site visits to a registering supplier; several may exist and the latest one counts for the recommendation gate (`checkSiteVisitGate` in `lib/server/two-step-review.ts`: a supplier cannot be recommended to the NOU without a recorded visit, and not when the latest visit failed).
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| supplier_application_id | uuid | no | | FK supplier_applications.id ON DELETE CASCADE |
| visit_date | date | no | | |
| officer_name | text | no | | |
| recorded_by_id | uuid | yes | | soft |
| recorded_by | text | no | | |
| outcome | site_visit_outcome | no | | satisfactory, issues-found, failed |
| notes | text | no | | |
| files | jsonb (SiteVisitFileRef[]) | no | [] | references to `application_documents` rows (entity type `supplier_site_visit`): id, fileName, fileType, sizeBytes |
| created_at | ts | no | now | |
PK id. FK supplier_application_id -> supplier_applications.id (cascade). Index supplier_site_visits_application_idx (supplier_application_id).

#### supplier_compliance_applications (supplier-ops.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| supplier_email, supplier_name | text | no | | |
| certificate_type | certificate_type | no | | |
| month_coverage | text | no | | |
| sites_covered | numeric | no | '1' | |
| contact_person, supporting_summary | text | no | '' | |
| status | supplier_compliance_status | no | 'submitted' | |
| notes | text | yes | | |
| submitted_at, created_at | ts | no | now | |
PK id. FKs: none. Index supplier_compliance_applications_supplier_email_idx (supplier_email).

#### supplier_ledger (supplier-ops.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| supplier_id | text | yes | | soft |
| supplier_email, supplier_name | text | no | | |
| direction | supplier_ledger_direction | no | | |
| technician_id, technician_registration_number | text | yes | | |
| counterparty_name | text | no | | |
| counterparty_company | text | yes | | |
| counterparty_type | counterparty_type | no | | |
| province | text | no | '' | |
| refrigerant | text | no | | |
| quantity_kg | numeric(10,3) | no | | |
| unit_price_usd | numeric(10,2) | no | | |
| total_value_usd | numeric(12,2) | no | | |
| invoice_number | text | no | | |
| transaction_date | ts | no | | |
| reference_month | text | no | | |
| reported_to_nou, client_reported | boolean | no | false | |
| notes | text | yes | | |
| created_at | ts | no | now | |
PK id. FKs: none. Index supplier_ledger_supplier_email_transaction_date_idx (supplier_email, transaction_date).

#### supplier_reorders (suppliers.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| vendor_id | uuid | no | | soft link to users.id |
| vendor_name, gas_type | text | no | | |
| quantity_kg | numeric(10,3) | no | | |
| purpose | text | no | | |
| reorder_type | text | no | 'purchase' | 'purchase' or 'recovery' (migration 0025) |
| supplier_notes | text | no | '' | |
| status | reorder_status | no | 'pending_hevacraz' | two-step approval (HEVACRAZ then NOU) |
| hevacraz_reviewer_id, nou_reviewer_id | uuid | yes | | |
| hevacraz_reviewed_at, nou_reviewed_at | ts | yes | | |
| rejection_reason | text | yes | | |
| rejected_by | rejected_by | yes | | |
| created_at | ts | no | now | |
PK id. FKs: none. Indexes supplier_reorders_vendor_id_idx, supplier_reorders_status_idx.

#### technician_verifications (suppliers.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| vendor_id | uuid | no | | soft |
| vendor_name | text | no | | |
| method | verification_method | no | | |
| query | text | no | | |
| technician_id | uuid | yes | | soft |
| result | verification_result | no | | |
| created_at | ts | no | now | |
PK id. FKs: none. No indexes.

#### courses (courses.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| lecturer_id | uuid | no | | soft link to users.id |
| lecturer_name, title, description | text | no | | |
| modules | jsonb | no | [] | |
| exam_questions | jsonb | no | [] | contains answer key (migration 0029) |
| status | course_status | no | 'draft' | |
| rejection_reason | text | yes | | |
| pass_mark | integer | no | 70 | |
| cpd_credits | integer | no | 12 | |
| created_at, updated_at | ts | no | now | |
PK id. FKs: none. Indexes courses_status_idx, courses_lecturer_id_idx.

#### course_enrollments (courses.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| course_id | uuid | no | | FK courses.id CASCADE |
| user_id | uuid | no | | soft link to users.id |
| enrolled_at | ts | no | now | |
| exam_attempts_reset_at | ts | yes | | migration 0037 |
PK id. FK course_id -> courses.id (cascade). Unique course_enrollments_course_user_unique (course_id, user_id).

#### exam_submissions (courses.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| course_id | uuid | no | | FK courses.id (no ON DELETE action) |
| course_title | text | no | | |
| student_id | uuid | no | | soft link to users.id |
| student_name | text | no | | |
| answers | jsonb | no | [] | |
| score | numeric(5,2) | yes | | |
| passed | boolean | yes | | |
| feedback | text | yes | | |
| status | exam_submission_status | no | 'pending' | |
| submitted_at | ts | no | now | |
| graded_at | ts | yes | | |
PK id. FK course_id -> courses.id. Indexes exam_submissions_course_id_idx, _student_id_idx, _status_idx.

#### course_progress (notifications.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| user_id | uuid | no | | soft |
| course_id | uuid | no | | FK courses.id CASCADE |
| completed_modules | jsonb (number[]) | no | [] | |
| started_at, updated_at | ts | no | now | |
| module_count | integer | no | 0 | |
PK id. FK course_id -> courses.id (cascade). Unique course_progress_user_course_unique (user_id, course_id).

#### notifications (notifications.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| user_id | uuid | no | | soft |
| kind, title, body | text | no | | |
| link | text | yes | | in-app path |
| created_at | ts | no | now | |
| read_at | ts | yes | | |
PK id. FKs: none. Index notifications_user_idx (user_id, read_at, created_at).

#### trainer_certificate_requests (certificate-requests.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| technician_id | uuid | no | | soft |
| exam_submission_id | uuid | yes | | soft; null = manually entered scores |
| technician_name, technician_registration_number, technician_company | text | no | | |
| trainer_name, trainer_email, course_title, exam_date | text | no | | |
| theory_score, practical_score, overall_score | integer | no | | |
| notes | text | yes | | |
| status | trainer_certificate_status | no | 'submitted-for-admin-approval' | |
| submitted_at | ts | no | now | |
| reviewed_at | ts | yes | | |
| admin_reviewer, certificate_number, verification_token | text | yes | | |
| issued_at | ts | yes | | |
| expires_at | ts | yes | | migration 0048; fixed at issue (issue date + 2 years for rows issued before the migration) |
| revoked_at | ts | yes | | migration 0048 |
| revoked_reason, revoked_by | text | yes | | migration 0048 |
| cpd_credits | integer | yes | | |
PK id. FKs: none. No indexes or unique constraints.

#### coc_requests (coc-requests.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| certificate_number | text | no | | unique |
| planner_job_id, installation_id | uuid | yes | | soft |
| technician_id | uuid | no | | soft |
| technician_name, client_name, location, equipment_type | text | no | | |
| serial_number, details | text | yes | | |
| sector | installation_sector | yes | | migration 0053; null on requests made before it |
| refrigerant_code | text | yes | | migration 0053 |
| refrigerant_id | integer | yes | | migration 0053; soft |
| charge_kg | numeric(8,2) | yes | | migration 0053 |
| installation_date | text | no | | |
| checklist_snapshot | jsonb | yes | | |
| evidence_images | jsonb (string[]) | no | [] | |
| compliance_check | boolean | no | false | |
| status | coc_request_status | no | 'submitted' | |
| verification_token, reviewed_by, review_note, issued_date | text | yes | | |
| reviewed_at | ts | yes | | |
| submitted_at, created_at | ts | no | now | |
PK id. FKs: none. Unique certificate_number. Indexes coc_requests_technician_id_idx, coc_requests_status_idx; partial unique coc_requests_installation_id_unique (installation_id) WHERE installation_id IS NOT NULL (migration 0031).

#### installations (installations.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| technician_id | uuid | no | | soft |
| technician_name, client_name | text | no | | |
| location | text | yes | | |
| job_details | text | no | | |
| floor_space | text | yes | | |
| job_type | job_type | no | | |
| installation_date | ts | no | now | |
| equipment_id | uuid | yes | | soft |
| sector | installation_sector | yes | | migration 0053; null on installations recorded before it |
| status | installation_status | no | 'pending' | |
| images | jsonb (string[]) | no | [] | legacy base64 photos |
| image_keys | jsonb (string[]) | no | [] | R2 keys (migration 0047) |
| checklist_snapshot | jsonb | yes | | |
| coc_requested, coc_approved | boolean | no | false | |
| coc_request_id | uuid | yes | | soft |
| coc_approval_date | ts | yes | | |
| notes | text | yes | | |
| client_ref | text | yes | | unique, offline idempotency (migration 0041) |
| created_at, updated_at | ts | no | now | |
PK id. FKs: none. Unique installations_client_ref_idx (client_ref). Index installations_technician_id_idx.

#### field_image_records (field-images.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| technician_id | uuid | no | | FK users.id CASCADE |
| job_id | text | no | | |
| before_after | text | no | | |
| annotations_json | jsonb | no | [] | |
| gps_tag | text | yes | | location data |
| image_data_url | text | yes | | legacy base64; made nullable by 0047 |
| object_key | text | yes | | R2 key (0047) |
| client_ref | text | yes | | unique (0041) |
| created_at | ts | no | now | |
PK id. FK technician_id -> users.id (cascade). Unique field_image_records_client_ref_idx. Index field_image_records_technician_created_idx (technician_id, created_at).

#### gas_usage_logs (gas-logs.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| client_log_id | text | yes | | unique, offline idempotency (0021) |
| technician_id | uuid | no | | soft |
| technician_name, client_name | text | no | | |
| location | text | no | '' | |
| planner_job_id | uuid | yes | | soft |
| job_type | text | no | | |
| refrigerant_id | integer | yes | | soft link to refrigerants.id |
| refrigerant_type | text | no | | |
| refrigerant_class | text | yes | | |
| amount | numeric(10,3) | no | | |
| action_type | text | no | | |
| first_charge | boolean | no | false | migration 0040 |
| timestamp | ts | no | | |
| approved_supplier_id, approved_supplier_name | text | yes | | |
| supplier_verified | boolean | yes | false | |
| odp | numeric(5,2) | yes | | |
| gwp | numeric(8,2) | yes | | |
| co2_eq_emissions | numeric(12,3) | yes | | |
| ashrae_safety_class, supplier_id | text | yes | | |
| created_at | ts | no | now | |
PK id. FKs: none. Unique gas_usage_logs_client_log_id_idx; indexes gas_usage_logs_technician_id_timestamp_idx (technician_id, timestamp), gas_usage_logs_timestamp_idx (timestamp).

#### planner_jobs (planner.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| client_id, client_name | text | no | | |
| equipment_id | text | yes | | migration 0027 |
| new_system | boolean | no | false | migration 0034 |
| location, province | text | no | | |
| district | text | yes | | |
| technician_id | uuid | no | | soft |
| technician_name, job_type, refrigerant_class | text | no | | |
| refrigerant_id | integer | yes | | |
| refrigerant_type | text | yes | | |
| amount | numeric(10,3) | yes | | |
| scheduled_date | text | no | | |
| status | planner_job_status | no | 'scheduled' | |
| pre_job_checklist_complete | boolean | no | false | |
| checklist_items | jsonb | no | [] | |
| notes | text | yes | | |
| created_at, updated_at | ts | no | now | |
PK id. FKs: none. Indexes planner_jobs_technician_id_scheduled_date_idx (technician_id, scheduled_date), planner_jobs_status_idx.

#### equipment_records (field-scheduling.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| equipment_id | text | no | | register id |
| client_id | text | yes | | |
| client_name | text | no | | |
| manufacturer, model | text | yes | | |
| province | text | no | | |
| refrigerant_id | integer | yes | | |
| refrigerant_type | text | no | '' | migration 0054 added the default; empty string = none recorded |
| refrigerant_class | text | yes | | |
| ashrae_safety_class | text | yes | | nullable since migration 0054 |
| serial_number, health_status | text | yes | | |
| charge_kg, rated_power_kw, voltage_v, cooling_capacity_kw | double precision | yes | | migration 0054; optional nameplate figures |
| phase | text | yes | | migration 0054 |
| last_service_date, next_service_due | text | no | | |
| status | equipment_status | no | 'normal' | |
| technician_id | uuid | yes | | soft (migration 0039) |
| technician_name | text | no | | |
| archived_at | ts | yes | | migration 0039 |
| service_history | jsonb | no | [] | |
| predicted_failure_reason, recommended_action | text | yes | | |
| created_at, updated_at | ts | no | now | |
PK id. FKs: none. Index equipment_records_equipment_id_idx. Note: migration 0039 also created equipment_records_technician_id_idx on technician_id; it is NOT declared in the Drizzle schema file (UNCLEAR whether schema and DB differ; snapshot not checked).

#### training_sessions (training.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| title, summary, venue, province | text | no | | |
| start_date, end_date | ts | no | | |
| fee_usd | numeric(10,2) | no | | kept for history; the API writes '0' ('training is free', `app/api/training-sessions/route.ts`) and `feeUsd` is no longer in the `TrainingSession` type |
| seats, seats_remaining | integer | no | | |
| trainer_name, trainer_email | text | no | | |
| status | training_session_status | no | 'scheduled' | pending_approval, rejected, cancelled added by migration 0052 |
| training_type | training_type | no | 'course' | migration 0055 |
| host | event_host | no | 'hevacraz' | migration 0055 |
| created_by | uuid | yes | | migration 0052; soft, the planning user |
| submitted_at, reviewed_at | ts | yes | | migration 0052 |
| reviewed_by, review_note | text | yes | | migration 0052 |
| edited_after_approval | boolean | no | false | migration 0052; set when an approved session is edited and returned for approval |
| created_at | ts | no | now | |
PK id. FKs: none. No indexes.

#### reward_redemptions (rewards.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| user_id | uuid | no | | soft |
| user_name, user_email | text | no | | |
| user_role | user_role | no | | |
| reward_id, reward_title | text | no | | |
| points_cost | integer | no | | |
| status | reward_redemption_status | no | 'requested' | |
| requested_at | ts | no | now | |
| resolved_at | ts | yes | | |
| resolved_by, notes | text | yes | | |
PK id. FKs: none. Index reward_redemptions_user_id_idx. Points earned are computed on the fly, not stored (per code comment).

#### occupational_accidents (accidents.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| technician_id | uuid | no | | soft |
| technician_name | text | no | | |
| date | text | no | | |
| job_site, client_name | text | no | | |
| severity | accident_severity | no | | |
| description | text | no | | |
| refrigerant_involved | text | yes | | |
| near_miss_flag, nou_notified | boolean | no | false | |
| root_cause, investigation_date, investigator_name, corrective_actions, preventive_measures | text | yes | | |
| status | accident_investigation_status | no | 'Open' | |
| created_at, updated_at | ts | no | now | |
PK id. FKs: none. Indexes occupational_accidents_technician_id_idx, occupational_accidents_status_idx.

#### application_audit_log (audit.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| entity_type | text | no | | soft ref |
| entity_id | uuid | no | | soft ref |
| action | text | no | | |
| previous_status, new_status | text | yes | | |
| performed_by | text | no | | |
| performed_by_role, notes | text | yes | | |
| created_at | ts | no | now | |
PK id. FKs: none. Indexes application_audit_log_entity_id_idx, application_audit_log_created_at_idx (0028).

#### email_log (email-log.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| email_type, recipient_email | text | no | | |
| subject | text | yes | | |
| related_entity_type | text | yes | | |
| related_entity_id | uuid | yes | | |
| related_label | text | yes | | |
| status | email_log_status | no | | |
| error_message, provider_message_id | text | yes | | |
| sent_at | ts | no | now | |
| status_updated_at | ts | yes | | |
PK id. FKs: none. Indexes email_log_sent_at_idx, email_log_provider_id_idx (provider_message_id), email_log_recipient_idx (recipient_email).

#### ocr_scans (ocr-scans.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| technician_id | uuid | no | | soft |
| technician_name, raw_text | text | no | | |
| refrigerant_code, manufacturer, model, serial_number | text | yes | | |
| match_confidence | numeric(4,3) | yes | | |
| whatgas_refrigerant_id | integer | yes | | soft link to refrigerants.id |
| created_at | ts | no | now | |
PK id. FKs: none. No indexes.

#### refrigerants (whatgas.ts)
PK is the upstream WhatGas integer id (not generated). Columns:
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | integer | no | | PK, upstream WhatGas id |
| ods_name, ashrae_code, ashrae_type_name, chemical_type, cas_code | text | yes | | |
| ashrae_type_id, annex_group_id | integer | yes | | |
| formula_list, alternative_formula_list, chemical_name_list, alternative_chemical_name_list, common_trade_name_list, real_applications, danger_symbol, images | jsonb | no | [] | |
| gwp, gwp_source, gwp_note, odp, odp_source, odp_note, mp_value, mp_source, mp_note, kigali_gwp_value, kigali_gwp_source | text | yes | | |
| ashrae_safety_group, flammability, toxicity | text | yes | | |
| annex_group_name | text | yes | | |
| is_ctrl_montreal_protocol | boolean | yes | | |
| hs_code, hs_code_2017, hs_code_2022, un_code | text | yes | | |
| is_hfc, is_hcfc, is_cfc, is_odp, is_gwp, is_single, has_icon | boolean | no | false | |
| search_text | text | no | '' | lowercased concatenation for ILIKE search |
| components | jsonb | no | [] | migration 0056; UNEP OzonAction Gas Card enrichment (written by `scripts/import-gascard.ts`, never by the WhatGas sync) |
| montreal_controls, main_usage, temperature_range, temperature_glide, dangers | text | yes | | migration 0056; Gas Card |
| gascard_logos | jsonb | no | [] | migration 0056 |
| gascard_synced_at | ts | yes | | migration 0056 |
| detail_fetched_at, last_updated | ts | yes | | |
| raw | jsonb | no | | full upstream payload |
| created_at, updated_at | ts | no | now | |
PK id. FKs: none. Indexes refrigerants_search_text_idx (search_text), refrigerants_ashrae_code_idx (ashrae_code).

#### whatgas_sync_logs (whatgas.ts)
| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | rand | PK |
| sync_type | whatgas_sync_type | no | | |
| status | whatgas_sync_status | no | 'running' | |
| total_records, created_records, updated_records, failed_records | integer | no | 0 | |
| failures | jsonb | no | [] | |
| duration_ms | integer | yes | | |
| triggered_by | text | yes | | e.g. 'auto-sync', 'scheduled' |
| started_at | ts | no | now | |
| finished_at | ts | yes | | |
PK id. FKs: none. No indexes.

### 4.3 Relationships summary
Declared foreign keys (9): password_reset_tokens.user_id -> users; field_image_records.technician_id -> users (cascade); technician_documents.technician_id -> technicians (cascade); technician_documents.uploaded_by_user_id -> users (set null); course_enrollments.course_id -> courses (cascade); exam_submissions.course_id -> courses; course_progress.course_id -> courses (cascade); national_certificates.technician_id -> technicians; supplier_site_visits.supplier_application_id -> supplier_applications (cascade). All other links (technician_id, vendor_id, user_id, entity_type/entity_id, refrigerant_id, etc.) are soft references enforced only in application code.

### 4.4 Row level security
`grep` of `db/migrations/*.sql` for "ROW LEVEL SECURITY" and "CREATE POLICY" returned no matches. RLS is not used. Access control is enforced in API route code (`requireRole`, ownership checks in handlers) and by the `proxy.ts` page gate. The application connects with one `DATABASE_URL` role through a shared pool.

### 4.5 Migrations
Total: 57 SQL files (`0000` to `0056`), matching 57 entries in `db/migrations/meta/_journal.json`. Run by `scripts/migrate.mjs` (`prestart`, `db:migrate:prod`) using Drizzle's migrator. Dates below are git commit dates (author date) of the commit that added the file; 0048 to 0056 are from commits c05b68d, 608cff7 and 1b06a56. Migrations 0000 to 0019 predate the window (not listed). Migration 0019 appears in a commit on 2026-10-28 only as a deletion of a differently named file (`0019_field_coc_audit_trail.sql`); the file `0019_flaky_madame_hydra.sql` still exists (history rename not investigated).

Migrations added since 2026-09-11:

| File | Date | What the SQL does |
|---|---|---|
| 0020_password_reset_tokens | 2026-10-07 | Creates password_reset_tokens with unique token_hash and user index. |
| 0021_gas_log_client_idempotency | 2026-10-07 | Adds gas_usage_logs.client_log_id and a unique index. |
| 0022_lms_policy_enrollment | 2026-10-09 | Creates course_enrollments (FK to courses, unique course+user); back-fills enrolments from existing exam_submissions. |
| 0023_self_registration | 2026-10-09 | Creates enums registration_applicant_role and registration_application_status; creates email_verifications and registration_applications (email index). |
| 0024_application_documents | 2026-10-10 | Creates application_documents (bytea file storage) with entity index. |
| 0025_dashboards_notifications_progress_quota | 2026-10-10 | Creates course_progress and notifications; adds supplier_reorders.reorder_type and supplier_applications.import_quota_kg; back-fills reorder_type = 'recovery' where purpose mentions recover. |
| 0026_email_activity | 2026-10-10 | Adds email_log columns subject, related_label, provider_message_id, status_updated_at; adds recipient index. |
| 0027_planner_cancel_and_equipment_link | 2026-10-10 | Adds planner_jobs.equipment_id. |
| 0028_production_indexes | 2026-10-11 | Adds index on application_audit_log.created_at. |
| 0029_course_exam_questions | 2026-10-13 | Adds courses.exam_questions jsonb. |
| 0030_field_image_records | 2026-10-26 | Creates field_image_records (FK to users, cascade) and technician/created index. |
| 0031_coc_installation_unique | 2026-10-28 | Partial unique index on coc_requests.installation_id. |
| 0032_user_last_login | 2026-10-28 | Adds users.last_login_at. |
| 0033_technician_documents | 2026-10-28 | Creates technician_documents (FKs to technicians and users) with index. |
| 0034_planner_job_new_system | 2026-11-01 | Adds planner_jobs.new_system boolean. |
| 0035_meps_course_exam | 2026-11-01 | Data update: fills exam questions of the "Energy Efficiency & MEPS Framework" course if empty. |
| 0036_meps_course_sources | 2026-11-01 | Data update: appends a sources list to that course's last module (once). |
| 0037_exam_attempts_reset | 2026-11-01 | Adds course_enrollments.exam_attempts_reset_at. |
| 0038_meps_exam_modules | 2026-11-01 | Data update: tags MEPS exam questions with moduleIndex. |
| 0039_equipment_owner_and_archive | 2026-11-01 | Adds equipment_records.technician_id and archived_at, technician index; back-fills technician_id by unique name match against users. |
| 0040_gas_log_first_charge | 2026-11-02 | Adds gas_usage_logs.first_charge; back-fills true for charges from new-system jobs. |
| 0041_offline_client_refs | 2026-11-02 | Adds client_ref to installations and field_image_records with unique indexes. |
| 0042_industrial_commercial_refrigeration | 2026-11-03 | Data update: renames specialization 'Industrial Refrigeration' to 'Industrial Commercial Refrigeration' in technicians and technician_applications. |
| 0043_technician_skills | 2026-11-03 | Adds technician_skills to technicians and technician_applications. |
| 0044_commercial_refrigeration_assembly_installation | 2026-11-03 | Data update: 'Commercial Refrigeration' renamed to 'Commercial Refrigeration Assembly and Installation'. |
| 0045_industrial_to_commercial_refrigeration | 2026-11-03 | Data update: 'Industrial Commercial Refrigeration' renamed to 'Commercial Refrigeration Service Sector'. |
| 0046_nou_officer_role | 2026-12-11 | `ALTER TYPE user_role ADD VALUE 'nou_officer'`. |
| 0047_field_images_r2 | 2026-12-11 | Makes field_image_records.image_data_url nullable; adds field_image_records.object_key and installations.image_keys (jsonb, default []). |
| 0048_certificate_revocation | 2026-12-12 | Adds `not_verified` to enum verification_result; adds trainer_certificate_requests.expires_at, revoked_at, revoked_reason, revoked_by; back-fills expires_at as issued_at + 2 years for issued rows. |
| 0049_national_certificates | 2026-12-12 | Creates enum national_certificate_kind and table national_certificates (FK to technicians; unique number and token; index on technician and kind; partial unique index for one current document per technician and kind). |
| 0050_two_step_approval | 2026-12-16 | Adds `pending-nou` to the three application status enums (supplier, technician, registration); adds the hevacraz_* recommendation and nou_* decision/return columns to supplier_applications, technician_applications (plus hevacraz_link_to_existing) and registration_applications; recreates the active-email unique indexes on supplier and technician applications as `status not in ('approved','rejected')`. |
| 0051_supplier_kyc_site_visits | 2026-12-16 | Creates enum site_visit_outcome and table supplier_site_visits (FK to supplier_applications, cascade); adds application_documents.doc_type. |
| 0052_tranquil_agent_zero | 2026-12-16 | Adds `pending_approval`, `rejected`, `cancelled` to training_session_status; adds training_sessions.created_by, submitted_at, reviewed_by, reviewed_at, review_note, edited_after_approval. |
| 0053_chemical_viper | 2026-12-16 | Creates enum installation_sector; adds coc_requests.sector, refrigerant_code, refrigerant_id, charge_kg and installations.sector. |
| 0054_light_jackpot | 2026-12-16 | equipment_records: refrigerant_type default '', ashrae_safety_class nullable; adds charge_kg, rated_power_kw, voltage_v, phase, cooling_capacity_kw. |
| 0055_pretty_martin_li | 2026-12-16 | Creates enums event_host and training_type; adds training_sessions.training_type (default 'course') and host (default 'hevacraz'). |
| 0056_high_killraven | 2026-12-16 | Adds the UNEP Gas Card columns to refrigerants: components, montreal_controls, main_usage, temperature_range, temperature_glide, dangers, gascard_logos, gascard_synced_at. |

Note: `meta/0045_snapshot.json` was added in a separate commit on 2026-12-11 (snapshot only). Several migrations are hand-written SQL (data updates), and snapshot files exist only for some migrations (0048 to 0056 each have a `meta/00NN_snapshot.json` in the working tree: 43 files in `db/migrations/meta` including `_journal.json`); not verified for all earlier ones.

## 5. API routes and integrations

160 route files exist under `app/api` (`find app/api -name route.ts`; 141 in the previous version: 23 handlers added, `sizing-advice` and `voice-assistant` removed). Every exported handler is listed below. Auth wording follows the helpers in `lib/server/auth` (`requireRole`, `readSessionFromRequest`, `requireApprovedSupplier`). The test `lib/api-auth-coverage.test.ts` requires every handler to contain one of `requireRole`, `readSessionFromRequest`, `requireApprovedSupplier`, `requireSession`, `authoriseViewer`, `CRON_SECRET`, `verifySvixSignature`, `verifyWebhookSignature`, `RESEND_WEBHOOK_SECRET`, unless the route (or `METHOD route`) is on its `PUBLIC_ROUTES` list. That list holds 26 entries: `POST exam-submissions`, `POST registration-applications`, `POST student-applications`, `POST supplier-applications`, `POST technician-applications`, `GET training-sessions`, `auth/login`, `auth/logout`, `auth/activate-account`, `auth/password-reset/request`, `auth/password-reset/complete`, `contact`, `invites/[token]`, `invites/[token]/accept`, `applications/verify-email`, `applications/resend-verification`, `applications/documents`, `applications/documents/list`, `applications/documents/remove`, `public/certificates`, `public/coc-requests`, `public/refrigerants`, `public/refrigerants/common`, `public/technicians`, `public/technicians/areas`, `health` (the previous version of this document said 25 but listed 24). Cross-check: each of these is marked "public" below; no other route is public. The test only checks for the presence of a marker string in the handler, not that the check is correct.

Conventions: "roles [..]" = `requireRole(req, [...])` (401 if no valid session, 403 if role not listed; the exact error shapes are in `lib/server/auth`, not re-read here). "session-only" = `readSessionFromRequest` with no role list (any signed-in user, role logic inside the handler). `nou_officer` is the NOU officer role. Role `vendor` = supplier accounts. Dynamic-route params are `[id]` etc. Error bodies are generally `{ error: string }`. Rate limits use `checkRateLimit(key, limit, windowMs)` from `lib/server/rate-limit.ts` (Upstash Redis when configured, otherwise per-process memory; see integrations). `publicLookupLimit(req, name)` defaults to 60 requests per 60 s per client IP and returns a 429 with `Retry-After`; unlike other limits, an unknown client address gets the normal limit here, not the lenient one. Public verification lookups also use `failedLookupBlocked` / `recordFailedLookup`: a separate allowance of 10 lookups that found nothing (unknown number, wrong token) per 10 minutes per IP and lookup name, checked before the lookup, which cuts off number or token guessing long before the general limit.

Input/output columns are terse and based on grepping each handler (query params, body type annotations, status codes). Where "fields not itemised" appears, the body is validated inside the handler or a helper and was not enumerated here.

### Routes

#### Auth and account
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/auth/login | POST | Email/password sign-in, sets session cookie | public; RL per IP `login:` 30 per window, plus per-account failure counter (limit 8) | JSON email, password | 200 user JSON + Set-Cookie; 400, 401, 403 (inactive / applicant-state with `code`), 429 (Retry-After), 500 |
| /api/auth/logout | POST | Clears the session cookie | public | none | 204 |
| /api/auth/session | GET | Returns current session user (and refreshes cookie via `signSession`) | session-only (readSessionFromRequest) | none | session user JSON (unauthenticated handling inside handler) |
| /api/auth/change-password | POST | Change own password | roles [technician, trainer, lecturer, vendor, org_admin, student] (note: contractor and nou_officer are not in this list) | currentPassword, newPassword | 200; 400, 401 (wrong current), 404 |
| /api/auth/password-reset/request | POST | Request reset email | public; RL ip 10 and email 3 (window `RATE_WINDOW_MS`) | email | generic response (same answer regardless of account) |
| /api/auth/password-reset/complete | POST | Set new password from emailed token | public (token); RL ip 10 per 15 min | token, newPassword (8 to 72 UTF-8 bytes) | 200; 400 (invalid/expired), 429, 500 |
| /api/auth/activate-account | POST | Registry technician asks for an activation link | public; RL per IP and per email (`PER_VISITOR_LIMIT`, `PER_EMAIL_LIMIT`) | registrationNumber, email | same answer every time; 400, 429 (Retry-After 900) |
| /api/me/profile | PATCH | Update own profile; reissues cookie | session-only | profile fields (validateProfile) | `{ user }` + Set-Cookie; 400, 401, 403 |
| /api/me/standing | GET | Own compliance/standing | roles [technician, contractor] | none | JSON |
| /api/me/certification-documents | GET | List own certification documents | roles [technician] | none | list; 404 |
| /api/me/certification-documents | POST | Upload own certification document | roles [technician]; RL ip 20 per 15 min | multipart file (fields not itemised) | 201; 400, 404, 413, 429 |
| /api/me/certification-documents/[id] | DELETE | Remove own certification document | roles [technician]; RL ip 30 per 15 min | id | 404, 429 |
| /api/notifications | GET | Own notifications | session-only | none | list; 401 |
| /api/notifications/read | POST | Mark notifications read | session-only | all, ids | 400, 401 |
| /api/users/[id] | GET | Read a user record | session-only; org_admin may read anyone, others only themselves | id | user fields (role etc.); 401, 403, 404 |
| /api/users | GET | List users | roles [org_admin] | not itemised | list |

#### Invites and public sign-up flows
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/invites/[token] | GET | Look up an invitation | public (token in link) | token | invite details; 404, 410 |
| /api/invites/[token]/accept | POST | Accept invite, create account | public (token) | name, password | 201; 400, 404, 409, 410 |
| /api/applications/verify-email | POST | Verify applicant email token | public; RL ip 30 per 15 min | token | 200; 429 |
| /api/applications/resend-verification | POST | Resend verification email | public; RL ip 5 per 15 min, email 3 per hour | email | generic; 429 |
| /api/applications/documents | POST | Applicant uploads a supporting document | public, protected by application token; RL ip 20 per 15 min | multipart file + token | 201 document; 400, 413, 429 |
| /api/applications/documents/list | POST | List applicant's documents | public, application token; RL ip 60 per 15 min | token | list; 429 |
| /api/applications/documents/remove | POST | Remove an applicant document | public, application token; RL ip 30 per 15 min | token, id | `{ removed: true }`; 400, 404, 429 |
| /api/contact | POST | Public contact form, emails via Resend | public; RL ip 5 per window (`CONTACT_RATE_WINDOW_MS`) | name, email, subject, message | 200; 400, 413, 429, 503 (email unavailable) |

#### Technicians and registry
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/technicians | GET | Registry list (admin view has extra fields; vendors get public fields only) | roles [technician, contractor, trainer, lecturer, org_admin, nou_officer, vendor]; vendors must also pass `requireApprovedSupplier` | filter and paging query params (`parseTechnicianFilters`, `parsePaging`) | array of technicians (extra headers set for paging) |
| /api/technicians | POST | Create registry technician | roles [trainer, lecturer, org_admin] | name, nationalId, registrationNumber, region, specialization etc. | 201; 400 |
| /api/technicians/[id] | GET | Read one technician | roles [technician, contractor, trainer, lecturer, org_admin] | id | technician; 404 |
| /api/technicians/[id] | PATCH | Update technician (incl. photo key in R2) | roles [trainer, lecturer, org_admin] | fields not itemised | technician; 403, 404 |
| /api/technicians/[id] | DELETE | Delete technician | roles [org_admin] | id | 204; 404 |
| /api/technicians/[id]/photo-upload-url | POST | Presigned R2 upload URL for photo | roles [trainer, lecturer, org_admin] | fileName, fileType, sizeBytes | `{ url, key }`-style presigned data; 400, 404 |
| /api/technicians/[id]/send-certificate | POST | Email the technician's CURRENT stored National Certificate as a PDF drawn on the server from the stored record | roles [trainer, lecturer, org_admin] (`ISSUER_ROLES`) | optional certificateNumber (must equal the current one) | 200; 400 (no email on file), 404, 409 (not eligible, none issued, not the current number, or not valid), 502 (email failed) |
| /api/technicians/[id]/national-certificate | GET | The technician's current and earlier National Certificate and ID card, plus `blockedReason` (why issuing is blocked, if it is) | session (`authoriseViewer`): staff roles [trainer, lecturer, org_admin, nou_officer], or a technician reading the record whose email matches their own | id | `{ certificate: { current, history }, idCard: { current, history }, blockedReason }`; 401, 403, 404 |
| /api/technicians/[id]/national-certificate | POST | Issue a National Certificate or ID card; a current one is replaced and then shows as replaced when checked | roles [trainer, lecturer, org_admin] (`ISSUER_ROLES`) | kind: `certificate` or `id_card` | 201 serialised document; 400, or the status carried by `IssueBlockedError` (holder not eligible) |
| /api/technicians/[id]/national-certificate/pdf | GET | PDF of the CURRENT stored document (the ID card includes the photo when one exists in R2) | session (`authoriseViewer`), same rule as above | q: kind (`certificate` default, or `id_card`) | PDF; 400, 404 (none issued), 409 (holder not in good standing, or the document is revoked, expired or replaced) |
| /api/national-certificates/[id]/revoke | POST | Withdraw a certificate or ID card; the public check then shows Revoked with date and reason | roles [org_admin] | reason (required, max `MAX_REASON_LENGTH`) | 400, 404 |
| /api/technicians/[id]/certification-documents | GET | List a technician's uploaded documents | roles [trainer, lecturer, org_admin] | id | list; 404 |
| /api/technicians/[id]/certification-documents/[documentId] | GET | Download one document | roles [trainer, lecturer, org_admin] | id, documentId | file; 404 |
| /api/memberships | GET | List memberships | roles [org_admin] | q: province, q, status | list |
| /api/memberships | POST | Create membership | roles [org_admin] | technicianId, membershipType | 201; 400, 404, 409 |
| /api/memberships/[id] | GET | Read membership | roles [org_admin] | id | membership; 404 |
| /api/memberships/[id] | PATCH | Update status / renew | roles [org_admin] | status, renew | 400, 404 |
| /api/technician-verifications | GET | Supplier's/admin's verification history | roles [vendor, org_admin, nou_officer] | none | list |
| /api/technician-verifications | POST | Verify a technician by reg number, QR token or name | requireApprovedSupplier | method (reg_number, qr, name), query | 201 verification record |

#### Applications (registration, technician, student, contractor)
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/registration-applications | GET | List registration applications | roles [org_admin, nou_officer] | none | list |
| /api/registration-applications | POST | Public self sign-up | public; RL ip 5 per 15 min | application fields | 201; 400, 403, 409, 429 |
| /api/registration-applications/[id]/recommend | POST | HEVACRAZ step: recommend a contractor application to the NOU (status becomes `pending-nou`) | roles [org_admin] | reason (at least 5 characters, `isReasonValid`) | 404, 409 (not open, already with NOU, or a single-step role), 400 |
| /api/registration-applications/[id]/return | POST | NOU step: send the application back to HEVACRAZ with a note (status `under-review`) | roles [nou_officer] | reason or note | 400, 404, 409 |
| /api/registration-applications/[id]/approve | POST | Approve. Contractor applications are two-step: the NOU officer approves once the status is `pending-nou`, and cannot be the person who recommended it. Trainer and lecturer applications stay single-step and only `org_admin` may approve them (`checkTwoStepAction`, `lib/server/two-step-review.ts`) | roles [org_admin, nou_officer] | reason (required for the NOU decision, at least 5 characters) | 400, 403, 404, 409 |
| /api/registration-applications/[id]/reject | POST | Reject (HEVACRAZ before the NOU step, NOU while `pending-nou`) | roles [org_admin, nou_officer] | applicantMessage, internalNotes, reason | 404, 409 |
| /api/technician-applications | GET | List | roles [org_admin, nou_officer] | none | list |
| /api/technician-applications | POST | Public self sign-up | public; RL ip 5 per 15 min | Partial TechnicianApplication | 201; 400, 403, 409, 429 |
| /api/technician-applications/[id]/recommend | POST | HEVACRAZ step: recommend to the NOU (optionally to link to an existing registry record; duplicate check) | roles [org_admin] | reason, linkToExisting | 400, 404, 409 |
| /api/technician-applications/[id]/return | POST | NOU step: send back to HEVACRAZ with a note | roles [nou_officer] | reason or note | 400, 404, 409 |
| /api/technician-applications/[id]/approve | POST | NOU final approval (optionally link to existing registry record) | roles [nou_officer] | linkToExisting, reason | 404, 409 |
| /api/technician-applications/[id]/reject | POST | Reject | roles [org_admin, nou_officer] | notes, reason, internalNotes, applicantMessage | 404, 409 |
| /api/student-applications | GET | List | roles [org_admin] | none | list |
| /api/student-applications | POST | Public self sign-up | public; RL ip 5 per 15 min | Partial StudentApplication | 201; 400, 403, 409, 429 |
| /api/student-applications/admin-create | POST | Admin creates a student application | roles [org_admin] | Partial StudentApplication | 201; 400, 409 |
| /api/student-applications/[id]/approve | POST | Approve | roles [org_admin] | id | 404, 409 |
| /api/student-applications/[id]/reject | POST | Reject | roles [org_admin] | notes, applicantMessage, internalNotes | 404, 409 |
| /api/contractor-applications | GET | List | roles [org_admin] | none | list |
| /api/contractor-applications | PATCH | Invited contractor completes own application | session-only | Partial ContractorApplication (required keys checked, at least one service) | 400, 401, 404 |
| /api/contractor-applications/admin-create | POST | Admin creates contractor invite | roles [org_admin] | email, region | 201; 400, 409 |

#### Training, courses, exams
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/courses | GET | List courses (visibility depends on role) | roles [lecturer, trainer, org_admin, student, technician, contractor, nou_officer] | none | list |
| /api/courses | POST | Create draft course | roles [lecturer, trainer, org_admin] | course fields | 201; 400 |
| /api/courses/stats | GET | Course statistics | roles [trainer, lecturer, org_admin] | none | stats |
| /api/courses/[id] | GET | Read course (learners only if approved) | roles [lecturer, trainer, org_admin, student, technician, contractor] | id | course; 403, 404 |
| /api/courses/[id] | PATCH | Edit draft/rejected course | roles [lecturer, trainer, org_admin]; owner or admin | course fields | 400, 403, 404, 409 |
| /api/courses/[id] | DELETE | Delete course | roles [lecturer, trainer, org_admin] | id | 403, 404, 409 |
| /api/courses/[id]/submit | POST | Submit course for approval | roles [lecturer, trainer, org_admin] | id | 400, 403, 404, 409, 502 |
| /api/courses/[id]/approve | POST | Approve (requires exam questions and valid modules) | roles [org_admin] | id | 400, 404, 409 |
| /api/courses/[id]/reject | POST | Reject with reason | roles [org_admin] | reason | 400, 404, 409 |
| /api/courses/[id]/unpublish | POST | Unpublish approved course | roles [org_admin] | reason | 400, 404, 409 |
| /api/courses/[id]/enroll | POST | Enrol in approved course | roles [student, technician, contractor] | id | 404, 409 |
| /api/courses/[id]/progress | PUT | Save completed modules | roles [student, technician, contractor] | completedModules | 403, 404, 409 |
| /api/courses/[id]/exam | GET | Exam questions for enrolled learner | roles [student, technician, contractor] | id | questions/attempt state |
| /api/courses/[id]/exam | POST | Submit exam answers (attempt cap `MAX_EXAM_ATTEMPTS`) | roles [student, technician, contractor] | answers | 201; 400, 409 |
| /api/courses/[id]/exam/reset | POST | Reset learner's exam attempts | roles [trainer, lecturer, org_admin]; owner or admin | studentId | 400, 403, 404 |
| /api/courses/[id]/materials/upload-url | POST | Presigned R2 upload URL for course material | roles [lecturer, trainer, org_admin]; owner or admin; draft/rejected only | fileName, fileType, sizeBytes (max 500 MB) | presigned data; 400, 403, 404, 409 |
| /api/courses/[id]/materials/download-url | POST | Presigned R2 download URL | session-only; learners must be enrolled | r2Key | presigned URL; 400, 401, 403, 404 |
| /api/courses/[id]/materials/delete | POST | Delete material from R2 | roles [trainer, lecturer, org_admin] | r2Key | 400, 403, 404, 409, 500 |
| /api/course-progress | GET | Own progress across courses | roles [student, technician, contractor] | none | list |
| /api/enrollments | GET | Own enrolments | roles [student, technician, contractor] | none | list |
| /api/exam-submissions | GET | List submissions | roles [technician, contractor, student, trainer, lecturer, org_admin] | none | list |
| /api/exam-submissions | POST | Retired endpoint | public (allowlisted) | none | always 410 |
| /api/exam-submissions/[id]/grade | POST | Grade a submission | roles [trainer, lecturer]; course owner | grade payload (validateGrade, uses course pass mark) | 400, 403, 404 |
| /api/training-sessions | GET | Training schedule (trainerEmail only returned to staff) | public (allowlisted); session read optionally | none | list |
| /api/training-sessions | POST | Create session. A session planned by a trainer or lecturer starts as `pending_approval` and notifies admins; an `org_admin` session goes straight to `scheduled` (`initialStatusFor`). Fee is not accepted (stored as 0). | roles [trainer, lecturer, org_admin] | title, summary, venue, province, startDate, endDate, seats, trainingType, host (host honoured for org_admin only) | 201; 400 |
| /api/training-sessions/[id] | PATCH | Update session; editing an approved session's title, dates, venue or seats returns it for approval (`edited_after_approval`) | roles [trainer, lecturer, org_admin] | fields | 400, 403, 404, 409 |
| /api/training-sessions/[id]/approve | POST | HEVACRAZ approves a session awaiting approval (status `scheduled`; trainer notified) | roles [org_admin] | reason (required) | 400, 404, 409 |
| /api/training-sessions/[id]/reject | POST | HEVACRAZ rejects a session awaiting approval | roles [org_admin] | reason (required) | 400, 404, 409 |
| /api/training-sessions/[id] | DELETE | Delete session | roles [trainer, lecturer, org_admin] | id | 403, 404 |

#### Field toolkit (installations, gas logs, equipment, images, OCR, planner, AI)
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/installations | GET | Own (admin: all) installations | roles [technician, contractor, org_admin] | none | list |
| /api/installations | POST | Save installation (idempotent client id) | roles [technician, contractor, org_admin] | Partial Installation | 201; 400, 409 |
| /api/installations/[id] | PATCH | Update installation | roles [technician, contractor, org_admin] | Partial Installation | 400, 403, 404, 409 |
| /api/installations/[id]/images | GET | Installation images (signed R2 URLs plus legacy inline images) | roles [technician, contractor, org_admin] | id | `{ images }`; 400, 403, 404 |
| /api/gas-logs | GET | Refrigerant log entries | roles [technician, contractor, org_admin, nou_officer] | q: from, to, limit | list; 400 |
| /api/gas-logs | POST | Record batch of gas logs | roles [technician, contractor] | batch (zod gasLogBatchSchema; supplier must be approved) | 201 logs; 400, 409 |
| /api/jobs/gas-usage | GET | Gas usage by job | roles [technician, contractor, org_admin] | q: from, to | usage; 400 |
| /api/equipment-records | GET | Equipment register | roles [technician, contractor, org_admin] | none | list |
| /api/equipment-records | POST | Add equipment | roles [technician, contractor, org_admin] | validateNewEquipment | 201; 400, 409 |
| /api/equipment-records/[id] | PATCH | Update equipment | roles [technician, contractor, org_admin] | fields | 400, 404, 409 |
| /api/equipment-records/[id] | DELETE | Delete equipment | roles [technician, contractor, org_admin] | id | 404 |
| /api/planner-jobs | GET | Planner jobs | roles [technician, contractor, org_admin] | none | list |
| /api/planner-jobs | POST | Create job | roles [technician, contractor, org_admin] | Partial PlannerJob (required keys, refrigerantId) | 201; 400 |
| /api/planner-jobs/[id] | PATCH | Update job | roles [technician, contractor, org_admin] | Partial PlannerJob | 400, 403, 404 |
| /api/field-images | GET | Field images (signed URLs) | roles [technician, contractor, org_admin] | q: limit | list; 400 |
| /api/field-images | POST | Save an image record (R2 if configured, otherwise stored inline as data URL) | roles [technician, contractor, org_admin] | zod imageRecordSchema incl. imageDataUrl, clientRef | 400, 409 (see code for success status) |
| /api/field-images/[id] | DELETE | Delete image | roles [technician, contractor, org_admin] | id | 400, 403, 404, 502 |
| /api/field-images/[id]/image | GET | Bytes of one field image from this origin (from R2 or the stored data URL) so the browser can draw it into a PDF; owner or admin only | roles [technician, contractor, org_admin] | id | image (`Cache-Control: private, no-store`); 400, 403, 404, 502 |
| /api/ocr-scans | GET | Saved nameplate scans | roles [technician, contractor, org_admin] | none | list |
| /api/ocr-scans | POST | Save a scan | roles [technician, contractor, org_admin] | rawText, refrigerantCode, manufacturer, model, serialNumber, matchConfidence, whatGasRefrigerantId | 201; 400 |
| /api/ocr-scans/ai-check | POST | AI second read of OCR text (DeepSeek) | roles [technician, contractor, org_admin]; RL per user 15 per 15 min | rawText | suggestions; 400, 429, 503 (AI unavailable) |
| /api/refrigerants | GET | Refrigerant catalogue (WhatGas data in DB) | roles [technician, contractor, trainer, lecturer, vendor, org_admin, student, nou_officer] | q: q, page, pageSize, highGwp, isCFC, isHCFC, isHFC, isODP, isSingle, kigali, montreal | paged list |
| /api/refrigerants/[id] | GET | One refrigerant | roles [technician, contractor, trainer, lecturer, vendor, org_admin, student] (no nou_officer) | id | refrigerant; 400, 404 |
| /api/occupational-accidents | GET | Accident reports | roles [technician, contractor, trainer, lecturer, student, org_admin] | none | list |
| /api/occupational-accidents | POST | Report accident | same roles | Partial OccupationalAccident | 201; 400 |
| /api/occupational-accidents/[id]/investigate | POST | Record investigation | roles [org_admin] | Partial OccupationalAccident | 400, 404 |

#### COC and certificates
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/coc-requests | GET | List COC requests | roles [technician, contractor, org_admin] | none | list |
| /api/coc-requests | POST | Request Certificate of Conformity for a saved installation. Only commercial or industrial installations qualify; the request must carry the refrigerant and charge (kg, up to 5000) and at least one evidence photo (`validateCocRequest`, `lib/coc-eligibility.ts`) | roles [technician, contractor] | installation reference, explicit compliance confirmation, refrigerantCode, chargeKg, photos | 201; 400 (sector missing or domestic, no refrigerant, bad charge, no photo), 404, 409 |
| /api/coc-requests/[id]/approve | POST | Approve COC | roles [org_admin] | id | 400, 404, 409 |
| /api/coc-requests/[id]/reject | POST | Reject COC (note required) | roles [org_admin] | notes | 400, 404, 409 |
| /api/certificate-requests | GET | List certificate requests | roles [trainer, lecturer, org_admin, technician, contractor, student] | none | list |
| /api/certificate-requests | POST | Trainer submits a certificate request from a passed exam | roles [trainer, lecturer] | validateCertificateRequest | 201; 400, 404, 409 |
| /api/certificate-requests/[id]/approve | POST | Approve | roles [org_admin] | id | 404, 409 |
| /api/certificate-requests/[id]/reject | POST | Reject | roles [org_admin] | id | 404, 409 |
| /api/certificate-requests/[id]/issue | POST | Issue certificate (expiry fixed at issue) | roles [org_admin] | id | 404, 409 |
| /api/certificate-requests/[id]/revoke | POST | Revoke an issued trainer certificate; the first revocation (date, reason, who) is kept if repeated | roles [org_admin] | reason (required) | 400, 404, 409 (only an issued certificate) |

#### Suppliers, reorders, NOU
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/supplier-applications | GET | List (admin and NOU: all; supplier: own) | session-only | none | list; 401, 403 |
| /api/supplier-applications | POST | Public supplier sign-up (invitation-only flag handled in code); the body can be multipart with supplier KYC files (PDF, JPG or PNG, 5 MB each; `lib/server/supplier-kyc.ts`) | public; RL ip 5 per 15 min | Partial SupplierRegistration plus KYC files | 201; 400, 403, 409, 413, 429 |
| /api/supplier-applications/admin-create | POST | Admin invites a supplier | roles [org_admin] | email, region | 201; 400, 409 |
| /api/supplier-applications/admin-create/[id]/resend | POST | Resend invite | roles [org_admin] | id | 400, 404 |
| /api/supplier-applications/complete-invite | POST | Invited supplier completes registration | session-only | Partial SupplierRegistration | 201; 400, 403, 409 |
| /api/supplier-applications/[id]/review | POST | Mark under review | roles [org_admin] | id | 400, 404 |
| /api/supplier-applications/[id]/site-visits | GET | List recorded site visits | roles [org_admin, nou_officer] | id | list; 404 |
| /api/supplier-applications/[id]/site-visits | POST | HEVACRAZ records a site visit (multipart: visitDate, officerName, outcome, notes, up to 8 files of PDF/JPG/PNG, 5 MB each, magic-byte checked) | roles [org_admin]; allowed while the application is submitted, under review or `pending-nou` | form fields and files | 201; 400, 404, 409, 413 |
| /api/supplier-applications/[id]/recommend | POST | HEVACRAZ recommends the supplier to the NOU; refused until a site visit is recorded and when the latest visit failed (`checkSiteVisitGate`) | roles [org_admin] | reason | 400, 404, 409 |
| /api/supplier-applications/[id]/return | POST | NOU sends the application back to HEVACRAZ with a note | roles [nou_officer] | reason or note | 400, 404, 409 |
| /api/supplier-applications/[id]/approve | POST | NOU final approval (the recommender cannot approve) | roles [nou_officer] | reason | 400, 403, 404, 409 |
| /api/supplier-applications/[id]/reject | POST | Reject | roles [org_admin, nou_officer] | notes, applicantMessage, internalNotes, reason | 404, 409 |
| /api/supplier-applications/[id]/quota | PATCH | Set import quota (kg) | roles [org_admin] | importQuotaKg | 400, 404, 409 |
| /api/supplier-compliance-applications | GET | List (role-scoped) | session-only | none | list; 401, 403 |
| /api/supplier-compliance-applications | POST | Submit compliance application | requireApprovedSupplier | Partial SupplierComplianceApplication | 201; 400 |
| /api/supplier-compliance-applications/[id]/approve | POST | Approve | roles [org_admin] | id | 404, 409 |
| /api/supplier-compliance-applications/[id]/reject | POST | Reject | roles [org_admin] | notes | 404, 409 |
| /api/supplier-ledger | GET | Ledger entries (supplier: own; staff: by supplierId) | session-only | q: supplierId | list; 401, 403 |
| /api/supplier-ledger | POST | Add ledger entry | roles [org_admin, vendor] + requireApprovedSupplier | supplierEmail, entry (validateLedgerEntry) | 201; 400, 409 |
| /api/supplier-ledger/[id] | PATCH | Mark an entry as filed with the NOU (the only supported change; another supplier's entry reads as 404) | roles [org_admin, vendor] + requireApprovedSupplier for vendors | reportedToNou: true | 400, 404 |
| /api/supplier-reorders | GET | List reorders | roles [vendor, org_admin, nou_officer] | none | list |
| /api/supplier-reorders | POST | Supplier requests a reorder | requireApprovedSupplier | gasType, quantityKg, purpose, reorderType, supplierNotes | 201; 400 |
| /api/supplier-reorders/[id]/hevacraz-approve | POST | HEVACRAZ (admin) approval step | roles [org_admin] | id | 409 |
| /api/supplier-reorders/[id]/hevacraz-reject | POST | HEVACRAZ rejection | roles [org_admin] | reason | 409 |
| /api/supplier-reorders/[id]/nou-approve | POST | NOU approval step | roles [nou_officer] | id | 409 |
| /api/supplier-reorders/[id]/nou-reject | POST | NOU rejection | roles [nou_officer] | reason | 409 |
| /api/suppliers/approved | GET | Approved supplier list (for pickers) | roles [technician, contractor, trainer, lecturer, vendor, org_admin] | none | list |

#### Rewards
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/rewards/summary | GET | Points/rewards summary | session-only (role logic in handler) | q: technicianId | summary; 400, 401, 403, 404 |
| /api/rewards/redemptions | GET | List redemptions (role-scoped) | session-only | none | list; 401 |
| /api/rewards/redemptions | POST | Request redemption | roles [technician, contractor, vendor]; vendors also requireApprovedSupplier; RL per user 10 per hour | rewardId | 201; 400, 429 |
| /api/rewards/redemptions/[id]/approve | POST | Approve | roles [org_admin] | id | 400, 404, 409 |
| /api/rewards/redemptions/[id]/reject | POST | Reject | roles [org_admin] | notes | 400, 404, 409 |

#### Admin and audit
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/admin/action-queue | GET | Items waiting for admin action | roles [org_admin] | none | `{ items, total }` |
| /api/admin/application-counts | GET | Application counts, split into waiting for review and waiting for the applicant's email confirmation | roles [org_admin] | none | counts |
| /api/admin/applications/resend-confirmation | POST | Send the applicant's confirmation email again | roles [org_admin]; RL 3 per hour per application | entity type and id | 200; 400, 404, 409 (not waiting for confirmation), 429 |
| /api/admin/application-documents | GET | List documents attached to an application | roles [org_admin, nou_officer] | q: entityType, entityId | list; 400 |
| /api/admin/application-documents/[id] | GET | Download one application document | roles [org_admin, nou_officer] | id (UUID) | file; 404 |
| /api/admin/compliance-summary | GET | Compliance report | roles [org_admin] | q: period | report; 500 |
| /api/admin/dashboard-summary | GET | Dashboard metrics | roles [org_admin, nou_officer] | q: range, province | summary |
| /api/admin/first-charges | GET | First-charge records | roles [org_admin, nou_officer] | none | list |
| /api/admin/recovery-totals | GET | Refrigerant recovery totals | roles [org_admin, nou_officer] | none | totals |
| /api/admin/refrigerant-analytics | GET | Refrigerant analytics | roles [org_admin] | none | analytics; 500 |
| /api/admin/refrigerant-analytics/work-kind | GET | Gas used and recovered split into installation and servicing, nationally and per province, all time | roles [org_admin] | none | split; 500 |
| /api/admin/reporting-summary | GET | Reporting summary | roles [org_admin] | q: range | summary; 500 |
| /api/admin/sync/whatgas | POST | Manually run WhatGas sync | roles [org_admin] | none | sync result; 502 if failed |
| /api/admin/sync/whatgas | GET | Sync logs, last success, record count | roles [org_admin] | none | JSON |
| /api/admin/invites | POST | Create staff invite and email it | roles [org_admin] | email, role, region (and others) | 201 `{ invite, inviteUrl, emailSent }`; 400, 409 |
| /api/admin/invites | GET | List invites | roles [org_admin] | none | list |
| /api/admin/invites/[id]/revoke | POST | Revoke pending invite | roles [org_admin] | id | 400, 404 |
| /api/admin/invites/[id]/resend | POST | Resend a pending staff invite (supplier invites use the supplier resend route) | roles [org_admin] | id | 400, 404 |
| /api/nou/application-counts | GET | How many applications wait for the NOU's final decision | roles [nou_officer, org_admin] | none | counts |
| /api/admin/technicians/activation-invites | GET | Registry technicians eligible for activation links | roles [org_admin] | none | list |
| /api/admin/technicians/activation-invites | POST | Send activation links | roles [org_admin] | ids, failedOnly, resendAll | result; 400, 500 |
| /api/admin/users | GET | Paged user list | roles [org_admin] | q: q, role, page, pageSize | paged list; 400 |
| /api/admin/users/[id] | PATCH | Change role, status, region, name (guards: not own role/deactivation, no org_admin grant, no technician role grant) | roles [org_admin] | role, status, region, name | 400, 403, 404 |
| /api/admin/users/[id]/password-reset | POST | Issue and email a password reset link | roles [org_admin] | id | 400, 404, 500, 503 (email failed) |
| /api/admin/users/bulk-status | POST | Bulk activate or suspend | roles [org_admin] | ids, status (active or suspended; max `MAX_BULK`) | 400 |
| /api/audit-log | GET | Audit log | roles [org_admin] | query not itemised | list |
| /api/email-log | GET | Outgoing email log | roles [org_admin] | none | list |
| /api/email-log/[id]/resend | POST | Resend a logged email | roles [org_admin] | id | 404, 409, 502 |

#### Public (unauthenticated lookups)
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/public/technicians | GET | Technician lookup. `mode=registration` (default): exact match on the normalised full registration number. `mode=name`: at least 3 characters, matches the start of the name or of a word in it, at most 5 results, optional sector, sub-sector, service filters. `mode=directory`: filtered, paged list (12 per page) of active, in-date technicians by sector, subSector, service, province, district, page | public; RL 'technicians' 60 per min per IP, name search 15 per min ('technicians-name'), directory 60 per min ('technicians-directory'); plus the failed-lookup allowance | q, mode, sector, subSector, service, province, district, page | limited public fields (never contact details; the directory listing adds a short-lived presigned photo URL); 400, 429 |
| /api/public/technicians/areas | GET | District names for a province (for the directory filter) | public; RL 'technicians-areas' 60 per min | q: province | list; 400 (unknown province), 429 |
| /api/public/certificates | GET | Verify a certificate. A `HEVACRAZ-NC-...` or `HEVACRAZ-ID-...` number looks up a National Certificate or ID card (`national_certificates`); any other number looks up an issued trainer certificate. The token is optional: without it the response omits the token and share link. The holder's standing travels with the record | public; RL 'certificates' plus failed-lookup allowance | q: q, token | 400, 429 |
| /api/public/coc-requests | GET | Verify a COC (approved only; certificate number AND token required; returns site, sector, refrigerant and charge, not the client name) | public; RL 'coc' plus failed-lookup allowance | q: q, token | 400, 404, 429 |
| /api/public/refrigerants | GET | Public refrigerant reference | public; RL 'refrigerants' | q: q | list; 429 |
| /api/public/refrigerants/common | GET | The refrigerants most traded in Zimbabwe, from WhatGas, for the supplier sign-up form (type, uses, GWP, safety group); cached for an hour | public; RL 'refrigerants' | none | `{ data }`; 429 |
| /api/health | GET | Uptime check (runs `SELECT 1`, 5 s timeout) | public | none | `{ status: 'ok' }` or 503 `{ status: 'unavailable' }`; `Cache-Control: no-store` |

#### Cron and webhooks
| Path | Method | Purpose | Auth | Key inputs | Output |
|---|---|---|---|---|---|
| /api/cron/whatgas-sync | POST | Scheduled WhatGas sync | CRON_SECRET via `Authorization: Bearer` (`isAuthorizedCronRequest`); 500 if secret unset | q: type (`daily-incremental` default, or `weekly-full`) | sync result; 401, 502 if failed |
| /api/cron/expiry-reminders | POST | Send registration/membership expiry reminders (30 days, 7 days, expired; max 200 per run) | CRON_SECRET bearer; 500 if unset | none | run summary; 401, 500 |
| /api/webhooks/resend | POST | Resend delivery-status events update `emailLog` | webhook signature (svix-id, svix-timestamp, svix-signature headers verified with RESEND_WEBHOOK_SECRET via `verifyWebhookSignature`) | raw Resend event JSON | `{ ok, changed, status }`; 400, 401, 503 (secret not configured) |

No scheduler is built in for the cron routes: the route comments say to point an external scheduler (Dokploy, GitHub Actions, cron-job.org) at them. `vercel.json` contains only `{ "framework": "nextjs" }` (no cron entries). Separately, `instrumentation.ts` starts an in-process WhatGas auto-sync (see below).

Other notes:
- The proxy (`proxy.ts`) reads the `coolpro_session` cookie for page redirects only (`parseSessionUnsafe`, not signature-verified at the edge); API authorisation is done in each handler.
- Routes not covered by a table row: none; the table covers all 160 files (several files export more than one method, listed on separate rows).
- UNCLEAR: exact JSON response shapes for most GET/PATCH handlers, and exact success status codes where "see code" is noted, were not read in full.

### External integrations

| Service | Used for | Files | How called | Env var names | Not configured behaviour | Where it runs |
|---|---|---|---|---|---|---|
| WhatGas (UNEP OzonAction trade-names service) | Refrigerant catalogue (identity, GWP, ODP, safety class) synced into the local database | `lib/whatgas/client.ts` (HTTP), `sync.ts`, `mapper.ts`, `validators.ts`, `repository.ts`, `auto-sync.ts`, `freshness.ts`, `cache.ts`; triggered by `app/api/cron/whatgas-sync`, `app/api/admin/sync/whatgas`, `instrumentation.ts`; also read by `services/gemini.ts` tool | REST over `fetch`, host `services.ozonaction.org`, base path `/TradeNamesServiceV2/WhatODSSvc.svc`, endpoints `GetAllODSIdentity` and `GetODS?id=`; 30 s timeout, up to 4 retries with jittered exponential backoff on network error or 5xx; 4xx is a permanent failure | none for the API itself (no key); `CRON_SECRET` (cron trigger), `WHATGAS_AUTO_SYNC` ("off" disables), `DATABASE_URL` | No API key needed. Auto-sync is skipped if `WHATGAS_AUTO_SYNC=off` or `DATABASE_URL` is unset. Failed sync returns 502 from the trigger routes. App serves from the DB copy | Server-side only. Auto-sync checks hourly (first check after 60 s) and runs a `daily-incremental` sync only if `whatGasSyncDue` says so |
| Google Gemini | REMOVED in 1b06a56. It powered the voice assistant (`services/gemini.ts`, `app/api/voice-assistant/route.ts`), all deleted. `GEMINI_API_KEY` is no longer read by any code and was dropped from `.env.example`; the `@google/genai` package is still listed in package.json but unused | none | none | none | n/a | n/a |
| DeepSeek | Advisory second read of nameplate OCR text (text only, never the photo). The sizing-advice use was removed in 1a32cba | `services/deepseek.ts`, `app/api/ocr-scans/ai-check/route.ts` | REST via `fetch` POST to `https://api.deepseek.com/chat/completions`, model `deepseek-chat`; no SDK | `DEEPSEEK_API_KEY` | The nameplate check returns 503 "The AI check is not available right now" | Server-side only |
| Resend (email) | Transactional email: invites, approvals, verification, password reset, contact form, certificates, expiry reminders, admin notices | `lib/server/email.ts`; sends are logged to `emailLog`; `app/api/webhooks/resend/route.ts`, `lib/server/webhook-signature.ts`, `lib/email-status.ts` | SDK `resend` (`resend.emails.send`); webhook is Svix-style signed POST verified with the secret | `RESEND_API_KEY`, `EMAIL_FROM` (default sender string in code), `EMAIL_REPLY_TO`, `CONTACT_TO_EMAIL`, `RESEND_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL` (links) | Without `RESEND_API_KEY`: warns, returns `{ sent: false, error }`, and records in the log; routes report `emailSent: false` or an error (e.g. contact form 503, password-reset admin route 503). Webhook returns 503 without `RESEND_WEBHOOK_SECRET` | Server-side only |
| Cloudflare R2 (S3-compatible object storage) | Course material files, technician photos, field/installation images | `lib/server/r2.ts`, `lib/server/field-image-storage.ts`, `lib/server/course-materials.ts`; routes under `courses/[id]/materials/*`, `technicians/[id]/photo-upload-url`, `technicians/[id]`, `installations/[id]/images`, `field-images` | SDK `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`; endpoint `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`, region `auto`; presigned PUT/GET URLs for browser upload and download; server-side `PutObject`, `HeadObject`, `DeleteObject` | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | `isR2Configured()` false: field images fall back to being stored as inline data URLs (`field-image-storage.ts`). For course-material and photo presigning the client getter throws "R2 ... not configured" (how the routes surface that was not traced; likely 500) | Presigning and deletes server-side; the file bytes go browser to R2 directly via presigned URL |
| Upstash Redis | Shared rate-limit counters | `lib/server/rate-limit.ts` | REST over `fetch` to `${UPSTASH_REDIS_REST_URL}/pipeline` (INCR plus PEXPIRE NX, fixed window; GET for `isRateLimited`); 500 ms timeout; keys prefixed `rl:` | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Both unset, or Redis errors/times out: per-process in-memory limiter (fail open; error logged at most once a minute). Unknown client IP gets a 50x more lenient limit | Server-side only |
| tesseract.js (OCR) | Nameplate text recognition | `lib/ocr-engine.ts` (`'use client'`), used by `components/OcrNameplateScanner.tsx` | Library `tesseract.js` worker created in the browser (`createWorker('eng')`); loads worker/core/lang from this site's `/ocr/` files if `HEAD /ocr/worker.min.js` succeeds (copied at build time, for offline use), otherwise tesseract.js defaults (public CDN, per the file comment) | none | Falls back to CDN assets as described; no server dependency | Browser (client-side). The server only receives recognised text via `/api/ocr-scans` and `/api/ocr-scans/ai-check` |
| Neon Postgres (database) | Primary datastore | `db/client.ts`, `db/schema/*`, `drizzle.config.ts` | Drizzle ORM (client library not re-verified here); `.env.example` says Neon | `DATABASE_URL` | `/api/health` returns 503 if the DB does not answer | Server-side only |
| jsPDF (+ qrcode) | Certificates, COC, checklist, registry, sizing report and field-image PDFs; the National Certificate and ID card PDFs are drawn on the server (`lib/server/national-certificate-pdf.ts`, with `qrcode` for the QR) | `components/CocPdfButton.tsx`, `components/NouDashboard.tsx`, `app/(app)/technician-registry/page.tsx` and `[id]/page.tsx`, `lib/pdf-brand.ts`, `lib/checklist-pdf.ts`, `lib/pdf-font.ts`, `lib/sizing-report-pdf.ts`, `lib/field-image-pdf.ts`, `lib/server/national-certificate-pdf.ts` | Library `jspdf` (and `jspdf-autotable` in package.json) | none | n/a | Mostly imported by client page/component files (browser). National Certificates and ID cards are rendered on the server from the stored record; `send-certificate` no longer takes a PDF from the client |
| Fonts via `next/font/local` | Public Sans and JetBrains Mono, self-hosted woff2 | `app/fonts/public-sans.ts`, `app/fonts/jetbrains-mono.ts` (files in `app/fonts/public-sans/` and `app/fonts/jetbrains-mono/`, SIL OFL licences alongside); `PublicSans-Regular.ttf` and `PublicSans-Bold.ttf` in `public/fonts/public-sans` are read by the server-side PDF renderer (`lib/server/national-certificate-pdf.ts`) | Local files bundled at build time; no request to Google at build or run time was found for these two | none | n/a | Build time |
| External links only | Reference links shown in the toolkit (ASHRAE, UNEP OzonAction, Danfoss, Copeland, NIST, Zimbabwe government and others) | `lib/toolkit-resources.ts` | Plain URLs rendered as links; not fetched by the app | none | n/a | Browser (user clicks) |

Other findings:
- A search of `app`, `components`, `lib`, `services`, `utils` for `fetch('https://...')` literals found no other direct external calls; the external hosts called by code are `services.ozonaction.org`, `api.deepseek.com`, the Upstash URL from env, plus SDK traffic to Resend and R2. `scripts/import-gascard.ts` (run by hand, not by the app) fetches the UNEP OzonAction Gas Card endpoint.
- No SDK imports for OpenAI, Google Gemini, Sentry, Vercel analytics or Upstash were found (grep of imports and package.json).
- `lib/server/env-check.ts` (`checkStartupEnv`, run from `instrumentation.ts`) validates environment at start; its contents were not read. `.env.example` also lists `SESSION_SECRET` (HMAC session cookie signing; app refuses to start in production without it, per the example comment), `ENABLE_DEMO_LOGIN` / `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` (demo persona login; where the server reads the flag was not located in `app/api/auth/login`, UNCLEAR), `ALLOW_SEED_TRUNCATE`, `COURSE_AUTHOR_EMAIL` (scripts).

## 6. Features and screens

Source of truth for roles: `lib/route-access.ts` (`ROUTE_ROLE_RULES`, longest-prefix match), enforced in `proxy.ts`. Unauthenticated requests to a protected prefix are redirected to `/login?next=...`. Pages are listed from `find app -name page.tsx` excluding `app/api` (88 pages). Role ids: technician, contractor, trainer, lecturer, vendor (supplier), student, org_admin (HEVACRAZ admin), nou_officer. "Auth" = any signed-in role (route has no role rule, only the sign-in requirement; none apply below except where stated).

Status key: Live (default), Disabled by flag, In testing / partial, Redirect.

### 6.1 Public marketing and verification (no sign-in)

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/` | Marketing home page (registry, field toolkit and supply chain sections, with role buttons) | Public | Live |
| `/about` | About the platform and its aims | Public | Live |
| `/faq` | FAQ | Public | Live |
| `/contact` | Public contact form | Public | Live |
| `/membership` | Membership information page | Public | Live |
| `/for-technicians`, `/for-students`, `/for-suppliers`, `/for-contractors` | Role pages (`RolePage` with content from `components/marketing/role-content.ts`): what the role gets, why register, how approval works (HEVACRAZ review, then National Ozone Unit) | Public | Live |
| `/for-technicians-and-students`, `/for-suppliers-and-contractors` | Combined role pages (`CombinedRolePage`) with a switch between the two roles | Public | Live |
| `/for-businesses` | Permanent redirect to `/for-suppliers-and-contractors` | Public | Redirect |
| `/library` | Permanent redirect to `/resources` (signed-out visitors are then sent to sign in); the commit that added the page (27057dc) described it as public, the code now says Resources are for registered users only | Public | Redirect |
| `/training` | Public training calendar (TrainingCalendar component) | Public | Live |
| `/privacy`, `/terms` | Legal pages | Public | Live |
| `/verify-technician` | Public "Find a Certified Technician" directory (`TechnicianDirectory`): filter by sector, sub-sector, service and area, 12 per page, with avatars. A link carrying `q` or `token` (certificate QR links, technician links) opens that single result in `TechnicianVerificationPortal`. Search by full registration number, by name (3+ characters, 5 results at most) or by certificate number (National Certificate, ID card or trainer certificate; the token is optional). The shared result view is `components/verify/VerificationResult.tsx`: it says Verified only for a record that is active and in date, and names the problem otherwise (revoked, replaced, expired, suspended, not found) | Public | Live |
| `/verify-coc` | Public Certificate of Conformity verification by number and token; shows site, sector, refrigerant and charge, and the issuing technician's standing | Public | Live |
| `/verify-email` | Email-confirmation landing page (client component reading link params) | Public | Live |

### 6.2 Sign-up and auth

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/join` | Role chooser for self-service sign-up (student, technician, trainer, lecturer, contractor, supplier cards) | Public | Live (each path gated by `SELF_SIGNUP_OPEN`, all currently true) |
| `/join/technician` | Technician registration application form (admin approval needed) | Public | Live; shows "closed" notice if `SELF_SIGNUP_OPEN.technician` false |
| `/join/student` | Student registration application form | Public | Live; same flag pattern (`student`) |
| `/join/[role]` | Application form for trainer, lecturer or contractor; any other role returns 404 | Public | Live; flags `trainer`, `lecturer`, `contractor` |
| `/supplier-register` | Supplier registration form | Public | Live; shows "invitation-only" notice if `SELF_SIGNUP_OPEN.supplier` false (currently true) |
| `/login` | Email and password sign-in | Public (signed-in users redirected to `/dashboard`) | Live |
| `/forgot-password`, `/reset-password` | Request and complete a password reset | Public | Live |
| `/activate-account` | Account activation page | Public | Live |
| `/accept-invite` | Accept an admin-issued invite (token link) and set up account | Public | Live (invite API returns 410 for expired/used invites) |

### 6.3 Dashboards

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/dashboard` | Role-specific home dashboard built from `components/dashboard/*` (shared `DashboardCard`, `RolePanels`, `AdminPanels`, `AdminQuickAccess`): technician view includes a Getting Started panel (`DashboardPanels.tsx`); admin view has Quick Access first, then Needs Review (the action queue) and a System Health drawer (email problems are reported there, not counted as reviews); events calendar | technician, trainer, lecturer, vendor, org_admin, student, contractor, nou_officer | Live |
| `/nou-dashboard` | National Ozone Unit dashboard: live registry stats, approved reorders by gas | org_admin, nou_officer | Live |
| `/events` | Events/training calendar inside the app (Monday-first month grid and an agenda view; every session time is shown and bucketed by day in Africa/Harare time, `components/events/session-utils.ts`, so the day does not shift with the viewer's device; key observance dates in `ObservanceDays`; each event has a type and host) | technician, contractor, trainer, lecturer, vendor, org_admin, student | Live |
| `/resources` | Resources library page; features a download banner for the Commercial Refrigeration Installation and Local Assembly technician field guide (PDF in `public/downloads`) | technician, contractor, trainer, lecturer, org_admin | Live |

### 6.4 Registry (technician records and refrigerant catalogue)

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/technician-registry` | Searchable, filterable, pageable registry of technicians with List or Cards view (`TechnicianRegistryList`, `ViewToggle`) and export | trainer, lecturer, org_admin | Live |
| `/technician-registry/[id]` | Single technician record: details, photo upload, documents, and the National Certificate and ID card panel (`NationalCertificatesPanel`): issue or replace, download PDF, email the certificate, revoke with a reason | trainer, lecturer, org_admin | Live |
| `/technician-registry/add` | Add a technician record manually (incl. sector survey) | trainer, lecturer, org_admin | Live |
| `/technician-registry/manage` | Bulk manage/edit/delete technician records, export CSV | trainer, lecturer, org_admin | Live |
| `/refrigerants` | Refrigerant Database list (menu label); WhatGas profiles, risk summary and pre-job information now live here | all eight roles | Live |
| `/refrigerants/[id]` | Refrigerant detail (General, Environmental, Safety sections, plus the UNEP Gas Card data in `GasDetailsCard`: components, Montreal controls, main usage, temperature range and glide, dangers) | all eight roles | Live |
| `/whatgas` | Permanent redirect to `/refrigerants` (the page and `RefrigerantIntelligencePanel` were removed in 1b06a56) | technician, contractor, trainer, lecturer, org_admin, student (route rule kept) | Redirect |
| `/certificate-verification` | In-app wrapper of the same verification portal as `/verify-technician` | contractor, trainer, lecturer, vendor, org_admin (technician and student were removed from the rule) | Live |

### 6.5 Training and learning

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/learn` | Learning hub; renders a different view per role (LMS/LearnerDashboard for learners, TrainerLearningHub for trainers/lecturers, AdminCourseLibrary for admin) | technician, contractor, trainer, lecturer, org_admin, student | Live |
| `/learn/[id]` | Course page: modules, progress, in-course exam | same as `/learn` | Live |
| `/learn/manage` | Course management: course list and grading queue | trainer, lecturer | Live |
| `/learn/manage/[id]` | Course editor | trainer, lecturer | Live |
| `/learn/approvals` | Course approvals queue | org_admin | Live |
| `/certifications` | Certification approvals (admin: approve, issue, revoke with a reason) / trainer certification desk (`CertificateRequestsPanel`, List or Cards), with QR certificates and documents | technician, contractor, trainer, lecturer, org_admin, student | Live |

Note: `POST /api/exam-submissions` returns HTTP 410 (exams are now taken on the course page). It is an API stub, not a page.

### 6.6 Field toolkit, jobs and sizing

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/field-toolkit` | Tabs: Scan (nameplate OCR), Checklist, Installations (jobs and COCs), Gas register, Photo notes | technician, contractor, org_admin | Live |
| `/field-operations` | Tabs: Schedule, Planner, Jobs & Logs; new jobs use the 3-step `PlanJobFlow` (Client And Site, Gas And Safety, Schedule And Review) | technician, contractor, org_admin | Live |
| `/job-planner` | Redirects to `/field-operations?tab=planner` | technician, contractor, org_admin | Redirect |
| `/jobs` | Redirects to `/field-operations?tab=logs` | technician, contractor, org_admin | Redirect |
| `/jobs/request-coc` | Technician/contractor requests a Certificate of Conformity for a finished commercial or industrial installation in a 3-step flow (`RequestCocFlow`: refrigerant, charge, evidence photos); lists own requests with a details drawer and PDF | technician, contractor | Live |
| `/sizing-tool` | Commercial Refrigeration Sizing Tool (menu label "My Sizing Tool"): 3-step cooling load wizard plus four calculators; no AI service is called (section 7) | technician, contractor | Live |
| `/emergency-mode` | Permanent redirect to `/safety-center` (Emergency Mode, its route rule and its offline scripts were removed) | none (no route rule) | Redirect |
| `/contractor-onboarding` | Contractor completes business profile | contractor, org_admin | Live |

### 6.7 Safety

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/safety-center` | Safety and Incident Reports (menu label) with Incidents (drawer flow, severity and time filters) and Hazards (`HazardsPanel`) | technician, contractor, trainer, lecturer, org_admin, student | Live |
| `/safety` | Redirects to `/safety-center?tab=incidents` | same as `/safety-center` | Redirect |
| `/health-safety` | Health and safety inspection checklists (ventilation test, detector calibration, egress, pressure relief, etc.) | technician, contractor, trainer, lecturer, org_admin, student | Live |

### 6.8 Suppliers and NOU

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/suppliers` | Supplier management (SupplierManagement component) | vendor, org_admin | Live |
| `/suppliers/reorder` | Supplier submits gas reorder requests in a 3-step flow (gas details from WhatGas, purpose locked to Restocking); `org_admin` sees it as Reorder Tracking | vendor, org_admin | Live |
| `/suppliers/verify-buyer` | Verify a technician before gas sale (3-step; returns public fields only, no national ID, phone or email) | vendor | Live |
| `/suppliers/approvals` | Two-stage gas reorder approval (HEVACRAZ stage, then NOU final) | org_admin, nou_officer | Live |
| `/nou/applications` | NOU final-decision queue for technician, contractor and supplier applications that HEVACRAZ has recommended (filters All, Technicians, Contractors, Suppliers); the NOU officer can approve, reject or return with a note | org_admin, nou_officer | Live |
| `/supplier-compliance` | Supplier compliance hub (questionnaire/applications) for the supplier; admins review the certificates at `/admin/supplier-compliance` | vendor | Live |
| `/supplier-onboarding` | Supplier completes company profile | vendor, org_admin | Live |

### 6.9 Rewards

| Route | What it does | Roles | Status |
|---|---|---|---|
| `/rewards` | Rewards hub: points, redemption (technician); VendorRewardsPanel (vendor); redemption review and catalogue (admin) | technician, contractor, vendor, org_admin | Live |

### 6.10 Admin (all `org_admin` only, rule `/admin`)

| Route | What it does | Status |
|---|---|---|
| `/admin` | Compliance report dashboard | Live |
| `/admin/applications` | Review registration applications (documents, registry match, paging). Counts match the lists; "Awaiting Email Confirmation" is its own filter with a resend-confirmation action; review happens in a 3-step drawer; HEVACRAZ recommends to the NOU instead of approving for technicians, contractors and suppliers | Live |
| `/admin/applicants`, `/admin/applicants/[id]` | Applicant review dashboard and single applicant detail with audit trail | Live |
| `/admin/technicians` | Redirects to `/technician-registry` | Redirect |
| `/admin/students`, `/admin/students/add` | Student directory; add student | Live |
| `/admin/contractors`, `/admin/contractors/add` | Contractor directory; invite a contractor | Live |
| `/admin/suppliers/add` | Invite a supplier | Live |
| `/admin/invites` | List and manage invites (copy link if email failed) | Live |
| `/admin/users` | System users management | Live |
| `/admin/memberships` | Memberships | Live |
| `/admin/supplier-compliance` | Review supplier compliance certificates: filters Pending, Approved, Rejected, All; approve, or reject with a required reason (`lib/supplier-compliance-review.ts`) | Live |
| `/admin/trainings` | Training approvals: sessions planned by trainers and lecturers wait here for HEVACRAZ to approve or reject with a required reason | Live |
| `/admin/coc-requests` | Approve/reject Certificate of Conformity requests (shows sector, refrigerant, charge and evidence photos), PDF | Live |
| `/admin/accidents` | Occupational accidents module | Live |
| `/admin/reporting` | Reporting panel (incl. accidents section) | Live |
| `/admin/refrigerant-analytics` | Charts: most charged/installed/recovered refrigerants, regulatory classification, tonnes CO2e recovered, installation and servicing split (`WorkKindGasPanel`) | Live |
| `/admin/refrigerants` | Refrigerant (WhatGas) catalogue sync | Live |
| `/admin/audit-trail` | Audit trail log | Live |
| `/admin/email-log` | Email delivery activity (fed by Resend webhook) | Live |

Note: `/admin/reporting`, `/admin/refrigerants`, `/admin/contractors`, `/admin/supplier-compliance` have their own rules in `route-access.ts` but the same role (org_admin). `nou_officer` cannot open `/admin/*`.

### 6.11 Feature flags and gates (current default in code)

| Flag | Where | Controls | Current value |
|---|---|---|---|
| `SHOW_TECHNICIAN_SKILLS` | `lib/technician-skills.ts` (hard-coded constant) | Technician Skills field on sign-up, add-technician, registry table/filter/export, applicant detail; also the API validation in `/api/technician-applications` | `false` (hidden) |
| `SELF_SIGNUP_OPEN.technician/student/supplier/trainer/lecturer/contractor` | `lib/signup-config.ts` (hard-coded) | Whether public sign-up pages/APIs are open; when false pages show a closed/invitation-only notice. No flag exists for admin sign-up (none possible) | all `true` (open). Every path still needs admin approval |
| `ENABLE_DEMO_LOGIN` / `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` | `.env.example`, `next.config.ts` (bridges the server value to the client at build) | Documented as demo-persona quick login on `/login`. UNCLEAR: no other reference to either variable exists in `app/`, `lib/`, `components/` or the login route, so the flag appears to have no effect in the current code | `.env.example`: `false` |
| `WHATGAS_AUTO_SYNC` | `instrumentation.ts` | Set to `off` to disable startup refresh of the WhatGas catalogue | unset = auto-sync on (skipped if `DATABASE_URL` unset) |
| `ALLOW_SEED_TRUNCATE` | `db/seed.ts` | Must be `true` or the seed refuses to run | `false` in `.env.example` |
| `NEXT_PUBLIC_SITE_URL` | `lib/site-url.ts` | Base URL for emails/canonical links | fallback `https://zimhvacregistry.org` |
| Optional services | env | R2 (course material/field images), Resend (email), DeepSeek (nameplate OCR cross-check), Upstash (shared rate limit): features degrade when keys absent | not set by default |

Retired/partial: `POST /api/exam-submissions` returns 410 (stub). No page was found that is explicitly labelled simulation-only; NOT FOUND for other "in testing" markers in the pages.

---

## 7. Sizing engine

Scope note: this single codebase contains both the registry and the field toolkit. The sizing engine is part of the toolkit and is present here. Paths below are relative to the repo root. Page: `app/(app)/sizing-tool/page.tsx` (17 lines, renders `components/SizingTool.tsx`, 294 lines, which composes the files in `components/sizing/`). The tool was rewritten in commit 1a32cba (see section 12). Tests now exist for the pure sizing code: `lib/sizing-calculations.test.ts`, `lib/sizing-presets.test.ts`, `lib/sizing-results.test.ts`, `lib/sizing-validation.test.ts`, `lib/sizing-session.test.ts`, `lib/sizing-report-rows.test.ts`, `lib/zimbabwe-climate.test.ts`, `lib/pt-data.test.ts`, plus `lib/equipment-selection.test.ts`, `lib/panel-insulation.test.ts`, `lib/recovery-emissions.test.ts`, `lib/refrigerant-code.test.ts` and `lib/planner-charge.test.ts`. Components have no unit tests (NOT FOUND).

### 7.1 Components of the engine

| Piece | File | What it does |
|---|---|---|
| Cooling load (pure function `calculateCoolingLoads`) | `lib/sizing-calculations.ts` (123 lines, unchanged since 2026-12-11) | Transmission, product, infiltration, internal, defrost, margin |
| Panel U-values | `lib/panel-insulation.ts` | Converts panel core type + thickness to U-value |
| Equipment and line selection (`selectEquipment`, `computeSelection`) | `lib/equipment-selection.ts` | Indicative compressor, condenser, evaporator airflow, expansion valve, copper line sizes, COP; 5 refrigerants |
| Wizard shell (tabs, steps, state) | `components/SizingTool.tsx` | Client component, 294 lines |
| Steps: Job And Room, Site And Product, Result | `components/sizing/steps/JobStep.tsx`, `ConditionsStep.tsx`, `SummaryStep.tsx` | The three wizard steps (`WIZARD_STEPS` in `components/sizing/constants.ts`) |
| Mode panels, site climate picker, load breakdown, result summary, product target range | `components/sizing/ModePanels.tsx`, `SiteConditions.tsx`, `LoadBreakdown.tsx`, `ResultSummary.tsx`, `ProductTargetRange.tsx` | Per-mode fields, province/town/level picker, result cards |
| Field components and session bar | `components/sizing/fields.tsx`, `SessionBar.tsx`, `useSizingSessions.ts` | Inputs with units and inline errors; save/load sessions |
| Calculator tabs | `components/sizing/calculators/SuperheatCalculator.tsx`, `PtChart.tsx`, `LeakRateCalculator.tsx`, `UnitConverter.tsx` | Superheat and subcooling, P-T chart, leak CO2-eq, unit converter (`lib/refrigeration-field-calcs.ts`, `lib/unit-conversion.ts`) |
| Defaults | `lib/sizing-defaults.ts` | `DEFAULT_SIZING_INPUTS` |
| Validation | `lib/sizing-validation.ts` | `SIZING_LIMITS` table, blocking errors and warnings |
| Inputs to results | `lib/sizing-results.ts` | `toCoolingLoadInputs`, `computeSizingResults`, `loadBreakdown`, `roomTempOf`, `productTargetRangeOf` |
| Job type and mode presets | `lib/sizing-presets.ts` | `applyJobType`, `applyProcessingMode` |
| PDF report | `lib/sizing-report-pdf.ts`, `lib/sizing-report-rows.ts` | jsPDF + jspdf-autotable, loaded dynamically; logo fetched from `/logos/hevacraz-logo.jpeg` |
| Climate data for 10 Zimbabwe towns | `lib/zimbabwe-climate.ts` | Sourced low/mid/high outdoor conditions (see 7.4) |
| P-T data | `lib/pt-data.ts` | NIST WebBook saturation tables for R-290, R-32, R-744, R-22 |
| Saved sessions and drafts | `lib/sizing-session.ts` | Browser `localStorage` only |
| Reference notes and links | `lib/toolkit-resources.ts` (`SIZING_RESOURCES`), `SIZING_REFERENCE_NOTE` in `SummaryStep.tsx` | Says the references inform methods and do not certify the estimate |
| Equipment panel UI | `components/EquipmentSelectionPanel.tsx` | Shows `selectEquipment` output |
| Refrigerant reference for P-T / leak calculators | `constants/refrigerants.ts` | 4 hard-coded refrigerants (GWP, safety class) |
| Recovery emissions | `lib/recovery-emissions.ts` | kg recovered x GWP |
| Nameplate refrigerant code parsing | `lib/refrigerant-code.ts` | Regex extraction of R-code and charge from OCR text (not part of load sizing) |

The AI advice piece (`app/api/sizing-advice/route.ts`) no longer exists (7.7).

### 7.2 Inputs, units and validation

Defaults are in `lib/sizing-defaults.ts` (`DEFAULT_SIZING_INPUTS`, also what "Reset to Defaults" returns to). The default job is a `COLD_ROOM` in `HOLDING` mode, facility type `SUPERMARKET`, room 6 x 8 x 3.5 m, PU panels of 100 mm, product 5000 kg from 20 C to 2 C, outdoor 35 C / 50 % / 86 kPa. Type is `SizingInputs` in `types/index.ts`. Validation is `validateSizingInputs` in `lib/sizing-validation.ts`: a `SIZING_LIMITS` table of min/max per field gives blocking errors (one sentence each, shown inline per field), plus a separate list of non-blocking warnings. When any error exists, all results are zero (`computeSizingResults` returns `EMPTY_RESULTS` in `lib/sizing-results.ts`) and no estimate is shown.

| Input | Unit | Default | Limit in code (`SIZING_LIMITS`) |
|---|---|---|---|
| roomWidth, roomLength | m | 6, 8 | 0.5 to 100 |
| roomHeight | m | 3.5 | 0.5 to 15 |
| insulationType | enum PU/PIR/EPS/XPS/MINERAL_WOOL | PU | select |
| wallPanelMm, ceilingPanelMm | mm | 100 | 25 to 300 |
| floorInsulationMm | mm | 100 | 0 to 400 |
| wallUValue, ceilingUValue, floorUValue | W/m2.K | derived from panel type and thickness | each must be > 0 (error "Check the panel thicknesses") |
| floorBoundaryTempC (shown as "Ground Temperature Under The Floor") | C | 20 | -20 to 45 |
| ambientTemp (outdoor) | C | 35 | -20 to 55 |
| ambientRH | % | 50 | 0 to 100 |
| holdRH (room RH, used in all modes) | % | 65 | 0 to 100 |
| sitePressureKpa | kPa | 86 | 60 to 110 |
| room air temperature (derived by mode, `roomTempOf`) | C | 2 (default HOLDING) | -120 to 25 |
| productTemp (entering) | C | 20 | -60 to 120 |
| productTargetTempC (final; may be a range with `productTargetTempToC`) | C | 2 | -120 to 40, both ends of a range; the warmer end must not exceed the entering temperature |
| productMass | kg | 5000 | 0 to 1,000,000 |
| productCp (above freezing) | kJ/kg.K | 3.2 | 0.5 to 4.3 |
| productCpFrozen | kJ/kg.K | 1.8 | 0.5 to 3.5 |
| productFreezingPointC | C | -2 | -30 to 5 |
| productWaterFraction | 0 to 1 | 0.7 | 0 to 1 |
| loadingTimeHours ("Pull-Down Time", non-blast) | h | 24 | 0.1 to 168 |
| blastCycleDurationMinutes (blast mode only) | min | 240 | 6 to 1440 (shown in hours) |
| internalLoadKw | kW | 0 | 0 to 500 |
| defrostHeaterPowerKw | kW | 0 | 0 to 500 |
| holdDefrostCyclesPerDay | per day | 4 | 0 to 24 |
| holdDefrostDurationMin | min | 15 | 0 to 120; cycles x duration must not exceed 1440 min |
| designMarginPct | % | 0 | 0 to 100 |

Warnings (non-blocking, `validateSizingInputs`): room at or above outdoor temperature; final product colder than the room air; chilled food held above 4 C; defrost heater power zero while cycles are set and room below 2 C. Non-finite numbers are an error.

Changes in how inputs reach the calculation (`toCoolingLoadInputs`, `lib/sizing-results.ts`):
- The ceiling boundary temperature is set to the outdoor air temperature. `ceilingBoundaryTempC` is still stored in `DEFAULT_SIZING_INPUTS` (35) but "is no longer asked for" (code comment).
- `infiltrationAirflowM3h` passed to the calculation is always 0. The code comment says "Door and air-leakage load is not part of this tool; any stored airflow is ignored." So the infiltration formula in 7.3 is present but is never driven by the tool.
- A final product temperature range is calculated at its midpoint (`productTargetRangeOf(...).mid`). Changing job type or mode clears the range (`lib/sizing-presets.ts`).

Room set-point ranges in the mode panels (`components/sizing/ModePanels.tsx`): blast air temperature -65 to -25 C, or -120 to -25 C with pharma mode; freezing storage temperature -30 to -15 C, or -80 to -15 C with bio-storage; holding room humidity slider 40 to 95 %.

Site conditions (`components/sizing/SiteConditions.tsx`): province, town and a Low / Mid / High outdoor temperature level fill outdoor temperature, humidity and pressure from `lib/zimbabwe-climate.ts`; they show as locked values and any hand-typed value shows as Custom. High is the default level.

Process modes (`types/index.ts`): FREEZING, BLASTING, HOLDING. Job types: C40_FREEZER (target -20), C60_FREEZER (-25), C90_FREEZER (-35), COLD_ROOM (2), FREEZER_ROOM (-18) (labels and descriptions in `JobTypeLabels` / `JobTypeDescriptions`; presets in `lib/sizing-presets.ts`: blast sets air -35 C, product -18 C, loading 4 h; freezing sets storage temp and loading 12 h; holding sets loading 24 h).

Inputs that are recorded or shown but do NOT enter `calculateCoolingLoads` (verified from `toCoolingLoadInputs`): blastAirVelocity, blastPharmaMode, holdAirVelocity, holdRecoveryTimeSec, holdFloorClearanceCm, holdAirflowClearanceCm, freezeRateCHour, freezeAirVelocity, freezeProductThicknessMm, freezeBioStorage, facilityType, ceilingBoundaryTempC and infiltrationAirflowM3h (the last two overridden as above). The UI text says air velocity is recorded for the report only and that the tool does not calculate product core freezing time.

### 7.3 Cooling load formulas (exact, from `lib/sizing-calculations.ts`)

All results in kW. Variables are the field names of `CoolingLoadInputs`.

1. Wall area (line 69): `wallAreaM2 = 2 * (roomWidth * roomHeight + roomLength * roomHeight)`
2. Floor area (line 70): `floorAreaM2 = roomWidth * roomLength`
3. Wall transmission (line 71): `max(0, wallAreaM2 * wallUValue * (ambientTemp - roomTempC) / 1000)`
4. Ceiling transmission (line 72): `max(0, floorAreaM2 * ceilingUValue * (ceilingBoundaryTempC - roomTempC) / 1000)`
5. Floor transmission (line 73): `max(0, floorAreaM2 * floorUValue * (floorBoundaryTempC - roomTempC) / 1000)`
6. `transmissionKw = wall + ceiling + floor` (line 74). Each term is floored at 0, so a gain-negative surface never offsets another.
7. Product, sensible above freezing (line 77): `max(0, productTemp - max(productTargetTempC, productFreezingPointC)) * productCp` kJ/kg
8. Product, sensible below freezing (line 78): `max(0, min(productTemp, productFreezingPointC) - productTargetTempC) * productCpFrozen` kJ/kg
9. Crosses freezing point (line 79): `productTemp >= productFreezingPointC && productTargetTempC < productFreezingPointC`
10. Latent (line 80): `crossesFreezingPoint ? productWaterFraction * 333.55 : 0` kJ/kg
11. `productEnergyKjKg = sensibleAbove + latent + sensibleBelow` (line 81)
12. Product load (line 83): `productKw = productMass * productEnergyKjKg / (productLoadHours * 3600)`. `productLoadHours` is `blastCycleDurationMinutes / 60` in blast mode, otherwise `loadingTimeHours` (`productLoadHoursOf`, `lib/sizing-results.ts`). The three sub-components (lines 84-86) use the same denominator.
13. Moist air state (lines 58-66, `moistAirState`):
    - Saturation pressure, Buck form (line 60): `0.61121 * exp((18.678 - T/234.5) * (T / (257.14 + T)))` kPa
    - Vapour pressure (line 61): `min(Psat * clamp(RH,0,100)/100, P * 0.98)`
    - Humidity ratio (line 62): `0.621945 * Pv / (P - Pv)`
    - Enthalpy (line 63): `1.006 * T + W * (2501 + 1.86 * T)` kJ/kg dry air
    - Specific volume (line 64): `0.287042 * (T + 273.15) * (1 + 1.607858 * W) / P` m3/kg dry air
14. Infiltration (lines 88-91): outdoor state uses `ambientTemp, ambientRH, sitePressureKpa`; room state uses `roomTempC, roomRH, sitePressureKpa`. `dryAirMassFlowKgS = infiltrationAirflowM3h / 3600 / outsideAir.specificVolume`. `infiltrationKw = max(0, dryAirMassFlowKgS * (h_outside - h_room))`. The function is unchanged, but the wizard always passes `infiltrationAirflowM3h = 0` (`toCoolingLoadInputs`), so in the tool the infiltration load is always 0. There is no door-opening or air-change-rate model. The tests in `lib/sizing-calculations.test.ts` exercise this function directly with non-zero airflow.
15. Defrost (line 94): `defrostHeaterPowerKw * defrostDurationMin * defrostCyclesPerDay / 1440`. Comment on line 93: daily-average, assumes full electrical input becomes a room refrigeration load.
16. Internal (line 95): `internalKw = internalLoadKw` (a single user number, no per-source lights/people/motors breakdown).
17. Subtotal (line 96): `transmission + product + infiltration + internal + defrost`
18. Design margin (line 97): `subtotal * designMarginPct / 100`
19. Total (line 119): `subtotal + designMarginKw`

Panel U-values (`lib/panel-insulation.ts`):
- `panelUValue = 1 / (0.17 + max(0, thicknessMm)/1000 / conductivity)` (lines 21-24)
- `floorUValue = 1 / (0.17 + (0.15/1.4) + max(0, insulationMm)/1000 / conductivity)` (lines 26-29)

Equipment selection reads the total kW including margin as its `loadKw` (`components/SizingTool.tsx`). Note the ceiling term uses the outdoor air temperature as its boundary (7.2), and the final product temperature may be the midpoint of a range.

### 7.4 Constants table

| Constant | Value | Meaning | file:line |
|---|---|---|---|
| Latent heat of fusion of water | 333.55 kJ/kg (times water fraction) | Product latent heat | `lib/sizing-calculations.ts:80` |
| Buck coefficients | 0.61121, 18.678, 234.5, 257.14 | Saturation pressure | `lib/sizing-calculations.ts:60` |
| Vapour pressure cap | 0.98 x total pressure | Avoids division blow-up near saturation at low pressure | `lib/sizing-calculations.ts:61` |
| Molar mass ratio | 0.621945 | Humidity ratio | `lib/sizing-calculations.ts:62` |
| Dry air cp | 1.006 kJ/kg.K | Enthalpy | `lib/sizing-calculations.ts:63` |
| Latent heat of vapour at 0 C | 2501 kJ/kg | Enthalpy | `lib/sizing-calculations.ts:63` |
| Water vapour cp | 1.86 kJ/kg.K | Enthalpy | `lib/sizing-calculations.ts:63` |
| Air gas constant | 0.287042 kJ/kg.K | Specific volume | `lib/sizing-calculations.ts:64` |
| Vapour/air factor | 1.607858 | Specific volume | `lib/sizing-calculations.ts:64` |
| Seconds per hour | 3600 | kW conversion | `lib/sizing-calculations.ts:83,90` |
| Minutes per day | 1440 | Daily-average defrost | `lib/sizing-calculations.ts:94` |
| Surface resistances | 0.17 m2.K/W (0.13 inside + 0.04 outside) | U-value | `lib/panel-insulation.ts:17` |
| Floor slab resistance | 0.15 / 1.4 m2.K/W (150 mm concrete, k = 1.4) | Floor U-value | `lib/panel-insulation.ts:19` |
| PU conductivity | 0.023 W/m.K | Aged design value | `lib/panel-insulation.ts:7` |
| PIR conductivity | 0.022 W/m.K | | `lib/panel-insulation.ts:8` |
| EPS conductivity | 0.036 W/m.K | | `lib/panel-insulation.ts:9` |
| XPS conductivity | 0.034 W/m.K | | `lib/panel-insulation.ts:10` |
| Mineral wool conductivity | 0.040 W/m.K | | `lib/panel-insulation.ts:11` |
| Common panel thicknesses | 50, 75, 80, 100, 120, 125, 150, 200 mm | Datalist suggestions only | `lib/panel-insulation.ts:14` |
| Default design margin | 0 % | Margin is explicit, not hidden | `lib/sizing-defaults.ts` |
| Default outdoor temp / RH / pressure | 35 C / 50 % / 86 kPa | Starting values before a town is chosen | `lib/sizing-defaults.ts` |
| Default ground (floor boundary) temp | 20 C | Under-floor temperature | `lib/sizing-defaults.ts` |
| `DESIGN_ESTIMATE_OFFSET_C` | 4 C | Added to a town's hottest-month mean daily maximum to estimate its design high where ASHRAE has no station (code comment: the average gap at the two ASHRAE stations) | `lib/zimbabwe-climate.ts:136` |
| Standard sea-level atmosphere | 1.01325 bar | Converts NIST absolute pressure to gauge | `lib/pt-data.ts` (`ATMOSPHERE_BAR`) |
| Equipment runtime clamp | 8 to 24 h/day (default 18) | Compressor runtime | `lib/equipment-selection.ts:141`, `:237` |
| Condenser TD default | 12 K | Condensing above ambient | `lib/equipment-selection.ts:239` |
| Evaporator TD default | 8 K if room >= 0 C; 7 K if room > -25 C; else 6 K | Room air to evaporating temp | `lib/equipment-selection.ts:219` |
| Useful superheat | 10 K, with 0.9 kJ/kg.K | Net refrigerating effect | `lib/equipment-selection.ts:162,168` |
| Minimum net refrigerating effect | 20 kJ/kg | Floor to avoid nonsense | `lib/equipment-selection.ts:163` |
| Volumetric efficiency | `max(0.6, 0.96 - 0.04 * pressureRatio)` | Swept volume | `lib/equipment-selection.ts:171` |
| Total isentropic efficiency | 0.70 | Electrical input estimate | `lib/equipment-selection.ts:174,178` |
| Discharge superheat assumption | +35 K above condensing | Discharge density | `lib/equipment-selection.ts:182` |
| Max line velocity: suction / discharge / liquid | 12 / 15 / 1.2 m/s | Copper line selection | `lib/equipment-selection.ts:185-187` |
| Oil-return warning threshold | suction velocity < 4 m/s (riser needs about 6) | Warning text | `lib/equipment-selection.ts:188` |
| Air temperature drop across evaporator | 4 K if room < 0 C else 6 K | Airflow | `lib/equipment-selection.ts:191` |
| Air density basis | `101.3 / (0.287 * T)`, cp 1.005 | Evaporator airflow | `lib/equipment-selection.ts:192-193` |
| 1 TR | 3.517 kW | Valve sizing | `lib/equipment-selection.ts:196` |
| TXV class margin | nominal class = first of `TXV_CLASSES_TR` >= 1.25 x required TR | Valve class | `lib/equipment-selection.ts:97,197` |
| EEV recommendation | design capacity >= 30 kW or evaporating <= -30 C | Valve type | `lib/equipment-selection.ts:198` |
| Pressure ratio warnings | > 8 (check discharge temp), > 10 (two-stage) | Warnings | `lib/equipment-selection.ts:152-153` |
| Near-critical warning | condensing >= Tc - 8 C | Warning | `lib/equipment-selection.ts:150` |
| Sub-atmospheric warning | evaporating pressure < 1.05 bar | Warning | `lib/equipment-selection.ts:151` |
| Gas constant | 8.314 kJ/kmol.K | Vapour density | `lib/equipment-selection.ts:33` |
| Copper tube list | 3/8" to 4-1/8" ACR OD (13 sizes), wall 0.89/1.0/1.1/1.4/1.7 mm by OD | Line sizing | `lib/equipment-selection.ts:68-77` |
| Compressor class by kW | < 5, < 40, < 200, else | Descriptive text | `lib/equipment-selection.ts:130-135` |
| Superheat status band | Low < 5 K, High > 12 K | Display | `lib/refrigeration-field-calcs.ts:8` |
| Subcooling status band | Low < 3 K, High > 10 K | Display | `lib/refrigeration-field-calcs.ts:14` |

Climate data (`lib/zimbabwe-climate.ts`, 175 lines): 10 towns (`TownClimate`, with province, altitude, low/mid/high, humidity and cited sources per town). Low is the July mean minimum, Mid is the annual mean temperature, High is the ASHRAE 0.4% cooling design temperature for Harare (31 C) and Masvingo (34 C), and for the other towns the hottest month's mean daily maximum plus `DESIGN_ESTIMATE_OFFSET_C` (an estimate, labelled as such in the UI by `highIsDesign` / `sizingHighC`). Site pressure is derived from altitude by the standard atmosphere; humidity comes from the October/November means (per the file's own comments). The tool states a source note (`CLIMATE_SOURCE_NOTE`). Tests: `lib/zimbabwe-climate.test.ts`. The individual climate values are not reproduced here: read the file.

P-T data (`lib/pt-data.ts`): NIST Chemistry WebBook saturation tables, bar absolute, for R-290, R-32, R-744 and R-22 (single-component fluids, no glide); the tool shows gauge pressure relative to 1.01325 bar. The P-T chart notes that R-744 stops at 30 C, just below its critical point. These replace the old hard-coded `PT_CURVES` in `SizingTool.tsx`.

Fluid property table (`lib/equipment-selection.ts:23-29`, fields: molar mass, Tc K, Pc bar, acentric factor, hfg at normal boiling point, Tb K, liquid cp, liquid density at 30 C, density slope, isentropic exponent):
- R-22: 86.47, 369.3, 49.9, 0.221, 233.8, 232.4, 1.3, 1170, 0.0032, 1.18
- R-134a: 102.03, 374.2, 40.59, 0.327, 217.2, 247.0, 1.45, 1187, 0.0033, 1.12
- R-404A: 97.6, 345.3, 37.35, 0.29, 200, 226.9, 1.6, 1045, 0.0042, 1.14
- R-290: 44.1, 369.8, 42.48, 0.152, 428, 231.1, 2.75, 489, 0.0038, 1.14
- R-32: 52.02, 351.3, 57.8, 0.277, 381.5, 221.5, 1.95, 930, 0.0045, 1.17

### 7.5 Equipment selection method (`lib/equipment-selection.ts`)

The file header (lines 1-6) states properties are estimated from critical constants (Lee-Kesler vapour pressure, Pitzer virial compressibility, Watson latent heat), not tabulated data, and results are for choosing a size class and first-pass line sizes, not a substitute for a manufacturer selection.

Steps in `selectEquipment` (line 138):
1. `designCapacityKw = loadKw * 24 / runtime`, runtime clamped 8 to 24 h (lines 141-142).
2. `evaporatingC = roomTempC - evaporatorTdK`; `condensingC = ambientTempC + condenserTdK` (lines 144-145).
3. Saturation pressure by Lee-Kesler (lines 38-44): `f0 = 5.92714 - 6.09648/Tr - 1.28862 ln Tr + 0.169347 Tr^6`; `f1 = 15.2518 - 15.6875/Tr - 13.4721 ln Tr + 0.43577 Tr^6`; `P = Pc * exp(f0 + omega * f1)`.
4. Vapour density by Pitzer virial (lines 46-54): `B0 = 0.083 - 0.422/Tr^1.6`, `B1 = 0.139 - 0.172/Tr^4.2`, `Z = max(0.6, 1 + (B0 + omega*B1) * Pr/Tr)`.
5. Latent heat by Watson (line 59): `hfgRef * ((Tc - T)/(Tc - Tb))^0.38`.
6. Net refrigerating effect (line 162): `latentHeat + 0.9 * 10 - cpLiquid * (condensingC - evaporatingC)`, floored at 20 kJ/kg (line 163). Mass flow = design capacity / NRE.
7. Swept volume (lines 167-172) at 10 K superheat suction; isentropic work (line 177): `(k/(k-1)) * pEvap*100 * v * (PR^((k-1)/k) - 1)`; electrical kW = mass flow x work / 0.7 (line 178); COP = design capacity / electrical kW (line 179); heat rejection = capacity + electrical kW (line 180). This COP is the only "energy performance" estimate in the code (see section 14).
8. Copper lines picked as the first standard tube whose velocity is within the limit (lines 86-95); flagged `oversizedLoad` if even 4-1/8" exceeds it.
9. Evaporator airflow and expansion valve as in the constants table.
10. Warnings are returned as strings, not thrown (lines 150-164, 188-189).

Default refrigerant suggestion (lines 223-225): R-134a if room >= 0 C, else R-404A. Selectable list: exactly R-22, R-134a, R-404A, R-290, R-32 (`SelectableRefrigerant`, line 8). R-744 and R-600a are NOT selectable here.

### 7.6 Refrigerant safety checks and charge limits

What exists:
- `lib/equipment-selection.ts:156-159` adds text warnings: R-290 "flammable (A3)... charge is limited by the room and system size..."; R-32 "mildly flammable (A2L). Check charge limits and component approvals"; R-22 ozone-depleting, servicing only; R-404A "GWP (about 3900)".
- `constants/refrigerants.ts` (`REFRIGERANT_REFERENCE`, 4 entries): R-290 A3 gwp 3; R-32 A2L gwp 675; R-744 A1 gwp 1; R-22 A1 gwp 1810, odp 0.055, `nouApproved: false`. Used for the P-T chart, superheat calculator and leak CO2-eq tab. The header comment says values are hard-coded published values.
- `lib/refrigerantIntelligence.ts:147` `classifySafetyAlert(class)`: starts with "B" -> blue/critical; "A3" -> red/high; "A2L" or "A2" -> orange/moderate; "A1" -> green/low; anything else -> green/low labelled "Unclassified" (note: an unclassified or unknown class maps to a low-risk green colour (the final return, line 168)). Lookup is via `/api/refrigerants?q=` against the `refrigerants` table (synced from UNEP WhatGas) and requires a login session (`fetchWhatGasProfile`, line 121).
- Planner gate: the pre-job safety checklist for flammable classes is now in `components/job-planner/PlanJobFlow.tsx` (checklist items from `applicableItems` and `isFlammableClass` in `lib/planner-lifecycle.ts`; `preJobChecklistComplete` computed at line 150) and is recomputed on the server in `app/api/planner-jobs/route.ts:121` and `app/api/planner-jobs/[id]/route.ts:137` using `outstandingChecklist`. `components/JobPlanner.tsx` no longer contains `preJobChecklistComplete`. Whether the server blocks scheduling a flammable job with outstanding items was not traced end to end: UNCLEAR.
- `components/field-toolkit/checklists.ts:27-34`: a flammable-refrigerant checklist section (category "Flammable refrigerants (R-290, A2L and A3)": ignition sources, leak detector, ventilation) and an item "Charge quantity checked against the maximum charge stated for this equipment and room" with source "Nameplate and manufacturer instructions" (line 34). This is a tick-box, not a calculation.

What does NOT exist (verified by repo-wide grep for LFL, charge limit, m_max, EN 378, IEC 60335, ISO 5149, practical limit across `.ts`, `.tsx`, `.md`, `.sql`): there is NO charge limit calculation of any kind. No `m_max = ... LFL^(5/4) ... h0 ... sqrt(A)` formula, no LFL value, no room-volume or floor-area input for charge purposes, no practical-limit table, no IEC 60335-2-40/-89, EN 378 or ISO 5149 logic. LFL is mentioned only in educational text in `app/(app)/health-safety/page.tsx:60,76,95-99,227-240` and in a seed course (`scripts/seed-free-courses.ts:235`). The `refrigerants` table (`db/schema/whatgas.ts:19-85`) has text columns `ashraeSafetyGroup`, `flammability`, `toxicity` and a raw upstream JSON blob, but no numeric LFL, ATEL/ODL or RCL column. The wizard room dimensions are for load, not charge.

Which refrigerants have a safety class in data: the 4 in `REFRIGERANT_REFERENCE` (hard-coded) plus whatever the WhatGas sync loads into the `refrigerants` table (content depends on the live upstream feed and the deployed database, so UNCLEAR from code alone whether R-600a or specific A2L blends such as R-454B are present).

### 7.7 AI sizing advice (REMOVED)

The AI consult button, `POST /api/sizing-advice`, and the advice section of the PDF were deleted in commit 1a32cba. `app/api/sizing-advice/route.ts` does not exist (verified against `app/api/**`). `services/deepseek.ts` is still present but its only remaining caller in the routes is the nameplate OCR cross-check (section 5). Nothing in the sizing tool calls an external service.

### 7.8 What runs offline vs needs a server

- Pure client-side, no network: `calculateCoolingLoads`, `panelUValue/floorUValue`, `selectEquipment`, the P-T chart (NIST tables in `lib/pt-data.ts`), superheat/subcooling, leak CO2-eq, unit converter, climate picker (`lib/zimbabwe-climate.ts`), PDF generation (jsPDF imported dynamically; logo fetched from `/logos/hevacraz-logo.jpeg`).
- Needs the network and a session: refrigerant safety profile lookup (`/api/refrigerants`). There is no sizing API route (NOT FOUND in `app/api/**`).
- Local persistence: sessions and an unnamed draft are stored in browser `localStorage` per user id, keys `hevacraz-sizing-sessions:<userId>` and `hevacraz-sizing-draft:<userId>`, maximum 20 sessions; a legacy key `hevacraz-sizing-cases` is migrated (`lib/sizing-session.ts`). Nothing is saved to the server.
- Offline page availability: the service worker `public/sw.js` (v6) pre-saves `/field-toolkit`, `/safety-center`, `/sizing-tool`, `/whatgas` and `/resources` as visited pages (`SAVED_PAGES`, line 20) and never caches `/api`. `/sizing-tool` is therefore in the list, but the pages are saved when visited; whether a first load with no signal works was not tested: UNCLEAR.

### 7.9 Related pure helpers (not part of load sizing)

- `lib/recovery-emissions.ts:14-20`: tonnes CO2e avoided = `sum(kg * gwp) / 1000`, rounded to one decimal via `Math.round(kgCo2e/100)/10`. Uses the GWP stored on the log row if finite and > 0, else a lookup, else 0.
- `lib/refrigerant-code.ts`: regex `CODE` for R-codes (line 7), OCR repair of O/l/I to digits (lines 13-18), charge regex for "amount/charge/quantity/poids" followed by kg or g (line 56), rejects charge > 10000 kg (line 62).
- `lib/planner-charge.ts`: de-duplicates a hand-logged charge against a completed job's charge: same client (case-insensitive), same gas code (spaces and hyphens removed), same grams, within `SAME_CHARGE_WINDOW_DAYS = 7`.

## 8. Incentive and reward logic

This codebase contains a full rewards system for technicians, contractors and suppliers (vendors). It is not registry-only; it is implemented here. There are NO tiers, levels or badges (grep for "tier" in `lib/`, `constants/`, `components/rewards*` found nothing relevant). The model is a points balance that is computed on demand and spent against a fixed catalogue.

### 8.1 Where it lives

| Piece | File |
|---|---|
| Point values and balance calculation | `lib/server/rewards.ts` |
| Reward catalogues (technician and vendor) | `constants/rewards.ts` |
| Redemption table (debit side only) | `db/schema/rewards.ts` (`reward_redemptions`) |
| Balance API | `app/api/rewards/summary/route.ts` |
| Request / list redemptions | `app/api/rewards/redemptions/route.ts` |
| Approve / reject | `app/api/rewards/redemptions/[id]/approve/route.ts`, `.../reject/route.ts` |
| UI | `app/(app)/rewards/page.tsx`, `components/RewardsHub.tsx`, `components/VendorRewardsPanel.tsx`, `components/rewards/Shared.tsx` |
| Notifications | `lib/notification-templates.ts:64-68` (`rewardDecision`) |

Design note (`db/schema/rewards.ts:10-13`): points are not stored. Earned points are recomputed from source tables each time; the table stores only redemption requests. Balance = computed earned total minus points reserved or spent.

### 8.2 How points are earned (exact amounts, `lib/server/rewards.ts:6-18`)

Technician and contractor (`computeTechnicianRewardSummary`, lines 45-70):

| Event | Points each | Constant | Source rows counted |
|---|---|---|---|
| Certification exam passed | 200 | `POINTS_PER_EXAM_PASSED` | `exam_submissions` with `studentId = user` and `passed = true` |
| Certificate of Conformity approved | 50 | `POINTS_PER_COC_APPROVED` | `coc_requests` for `technicianId` with status `approved` |
| Planner job completed | 25 | `POINTS_PER_JOB_COMPLETED` | `planner_jobs` with status `completed` |
| Refrigerant recovery logged | 30 | `POINTS_PER_RECOVERY_LOG` | `gas_usage_logs` with `actionType = 'Recovery'` |
| Leak repair logged | 100 | `POINTS_PER_LEAK_REPAIR_LOG` | `gas_usage_logs` with `actionType = 'Leak Repair'` |

Vendor / supplier (`computeVendorRewardSummary`, lines 72-92):

| Event | Points each | Constant | Source rows counted |
|---|---|---|---|
| Compliant sale | 35 | `POINTS_PER_COMPLIANT_SALE` | `supplier_ledger` rows for the vendor's email with `direction = 'sale'` and both `reportedToNou` and `clientReported` true |
| Approved compliance certificate | 180 | `POINTS_PER_APPROVED_CERTIFICATE` | `supplier_compliance_applications` with status `approved` |
| Compliance certificate submitted | 60 | `POINTS_PER_SUBMITTED_CERTIFICATE` | same table with status `submitted` or `under-review` |

Note: an application that later becomes `approved` stops counting as "submitted" (the counts are by current status), so one certificate counts either 60 or 180, not both.

### 8.3 Catalogue and thresholds (`constants/rewards.ts`)

Technician rewards (cost in points): Digital Manifold Set 10% Discount (Fieldpiece) 500; Refillable Nitrogen Tank Voucher (GasCo) 300; Safe Handling PPE Kit (CoolSafe) 200; Transcritical CO2 Advanced Training (Global HVAC Academy) 1000. Vendor rewards: NOU Filing Fee Credit 300; Preferred Supplier Badge Renewal 550; Audit Preparation Pack 220; Certificate Processing Discount 450. The server validates `rewardId` against this list and takes the cost from it, so a client cannot supply its own cost (`app/api/rewards/redemptions/route.ts:47-52`). The only threshold is "available points >= reward cost" (line 63). The vendor names in the technician catalogue are presumably example partners; whether any of them have an actual agreement is UNCLEAR from code.

### 8.4 Eligibility and roles

- Balance view: `GET /api/rewards/summary` for technician and contractor (their own), vendor (their own, matched by email), org_admin (needs `technicianId` UUID, works out whether the target is a vendor, `summary/route.ts:26-44`). Other roles get 403.
- Redeem: `POST /api/rewards/redemptions` allowed for `technician`, `contractor`, `vendor` only; a vendor must also pass `requireApprovedSupplier` (an approved `supplier_applications` row for the session email, `lib/server/supplier-access.ts`).
- Page access: `/rewards` for technician, contractor, vendor, org_admin (`lib/route-access.ts:58`). NOU officers have no rewards route.

### 8.5 Redemption workflow and statuses

Statuses (`db/schema/rewards.ts:4-8`): `requested`, `fulfilled`, `rejected`.
1. User requests: row inserted as `requested` with the catalogue cost (`redemptions/route.ts:67-80`).
2. Points reserved: `reservedPointsFor` sums `pointsCost` of rows in `requested` and `fulfilled` (`rewards.ts:20-26`), so pending and completed requests both reduce the available balance. A `rejected` request returns the points ("Your N points are available again", notification template).
3. Only `org_admin` can approve (`approve/route.ts:13`, sets `fulfilled`, `resolvedAt`, `resolvedBy` = admin name) or reject (`reject/route.ts`; a reason of at least 3 characters is mandatory, trimmed to 500). Both only act on rows currently `requested` and use a conditional update so two admins cannot both resolve one request (409 on conflict). The user is notified in both cases.
4. Fulfilment of the real-world benefit (voucher, discount) happens outside the system; the system only records `fulfilled`. NOT FOUND: any integration with the named partners.
5. Listing: org_admin sees all redemptions, others see their own, capped by `MAX_LIST_ROWS` (`redemptions/route.ts:20-29`).

### 8.6 Anti-abuse and integrity checks (what exists)

- Server-side cost and catalogue validation (above).
- Double-spend protection: a transaction with `pg_advisory_xact_lock(hashtext(userId))` serialises the balance check and insert per user (`redemptions/route.ts:55-58`).
- Rate limit on requests: 10 per hour per user (`RATE_LIMIT = 10`, `RATE_WINDOW_MS = 60*60*1000`, lines 13-14).
- Admin approval is a human gate for every redemption; a different-person rule is NOT applied here (the same admin cannot be blocked from approving; contrast with reorders below).
- Points derive from real database events rather than a client-supplied number.
- Gas-log inputs that earn points: logs must be by a technician/contractor, amount 0 to 10000 kg, timestamp not more than 24 h in the future, the planner job and approved supplier must belong to the user / be approved, and a hand-written charge that repeats a completed job's charge is refused (`app/api/gas-logs/route.ts:12-26,72-105,110-115`). Duplicate client log ids are ignored (`onConflictDoNothing`).

Gaps visible in the code (stated as observations):
- Recovery and Leak Repair logs earn 30 and 100 points each with no per-day cap, no minimum quantity, no photo or supervisor verification, and no check that the logged recovery matches a real return. Any technician can log them themselves (`rewards.ts:48-49`).
- Vendor "compliant sale" points depend on `reportedToNou` and `clientReported` booleans that the supplier sets themselves when logging a ledger entry (`ledger-validation.ts:82-83`). There is no NOU-side confirmation that the filing happened before points are credited. Invoice numbers are de-duplicated per supplier and direction (`supplier-ledger/route.ts:86-98`).
- Completed planner jobs earn 25 points each; the code read did not show an independent verification of completion (UNCLEAR whether anything beyond the technician's own status change is required).
- Exam points count every `passed = true` submission; whether the same course can be passed and rewarded repeatedly was not determined (UNCLEAR; attempt limits exist in the exam routes but were not read).

### 8.7 Supplier accounts and how they relate

- Role `vendor` is the supplier login. A supplier account is tied to a supplier application (`supplier_applications`, `db/schema/supplier-ops.ts:48-78`) by email; supplier operations are blocked until an application with status `approved` exists (`lib/server/supplier-access.ts`).
- Application statuses: `submitted`, `under-review`, `approved`, `rejected` (`supplier-ops.ts:4-9`); `lib/vendor-status.ts:14-21` derives the dashboard state (approved wins, then pending, then newest rejection).
- Annual import quota: `supplier_applications.import_quota_kg` (numeric(12,3), nullable), set by an administrator through `PATCH /api/supplier-applications/[id]/quota` (audited as `import_quota_set`). Valid values: greater than 0 and at most `MAX_QUOTA_KG = 10_000_000`, or null to clear (`lib/supplier-quota.ts:6-7,36-42`).
- Quota usage (`lib/supplier-quota.ts:17-33`): sum of `quantityKg` of `sale` ledger entries dated in the current UTC calendar year; `usagePercent = salesKg / quotaKg * 100`; status `exceeded` at >= 100, `near-limit` at >= `NEAR_LIMIT_PERCENT = 85`, else `within-quota`; `no-quota` when no quota. Remaining quota is `max(0, quota - sales)` (`vendor-status.ts:67-70`).
- The quota is informational: no ledger or reorder route blocks a sale or reorder for exceeding it (grep for quota use found only the dashboard, `/api/suppliers/approved` and the quota route). It raises an attention item on the supplier dashboard (`vendor-status.ts:50-54`).
- Dashboard attention items (`vendor-status.ts:33-65`): application rejected or pending, quota exceeded or near limit, reorders rejected in the last 30 days, and "no compliance certificate filed for this month" when approved.
- Supplier ledger (`app/api/supplier-ledger/route.ts`, rules in `lib/server/ledger-validation.ts`): directions `purchase` or `sale`; counterparty types importer, distributor, technician, contractor, retailer, cold-chain-client; quantity > 0 and <= `MAX_LEDGER_KG = 1_000_000`; unit price USD >= 0 and <= `MAX_UNIT_PRICE_USD = 100_000`; total value and reference month are recomputed server-side (`total = round(qty * price, 2)`, month from the transaction date); date cannot be more than 24 h in the future; a vendor can only write entries for itself; the same invoice number cannot be logged twice for the same supplier and direction. Read access: vendor (own, by email), org_admin and nou_officer (all, or one supplier).
- Reorders (`app/api/supplier-reorders/*`, `lib/server/reorder-validation.ts`): supplier submits (approved suppliers only; quantity > 0 and <= `MAX_REORDER_KG = 100_000`; type `purchase` or `recovery`). Two-stage approval: `pending_hevacraz` -> (org_admin `hevacraz-approve`) -> `pending_nou` -> (nou_officer `nou-approve`) -> `approved`; either stage can reject (statuses include `rejected`). The NOU approval SQL requires a recorded HEVACRAZ reviewer and `hevacrazReviewerId != session.id` (`nou-approve/route.ts:27-33`). Audit events are written (`recordAuditEventSafe`). Reorder approval is not connected to reward points.
- Technicians link to the supplier side through `gas_usage_logs.approvedSupplierId` (must be an approved supplier) and `supplier_ledger.technicianId / technicianRegistrationNumber` (free text, not validated server-side in the code read).

## 9. Security and data protection

Basis: code read on 2026-12-17 (HEAD 1b06a56; sections not mentioned in the change summary were re-checked only where the diff touched them). Anything not visible in code is marked UNCLEAR or NOT FOUND.

### 9.1 Authentication

| Item | What the code does | Source |
|---|---|---|
| Session token | Custom signed token, not a JWT library: base64url JSON payload (id, role, email, name, region, sessionVersion, exp) plus HMAC-SHA256 signature. Signed and verified with the `SESSION_SECRET` env var. Signature compared with `timingSafeEqual`. The payload is signed, not encrypted (readable by the holder). | lib/server/auth.ts, lib/server/auth-edge.ts |
| Secret handling | In production `getSessionSecret()` throws if `SESSION_SECRET` is unset. Outside production a hard-coded development fallback is used with a console warning. | lib/server/session-secret.ts |
| Cookie | `coolpro_session`, `HttpOnly; SameSite=Lax; Path=/`, `Secure` added when `NODE_ENV=production`. | lib/server/auth.ts (`sessionCookie`) |
| Lifetime and renewal | 15-minute lifetime. Sliding renewal: each `GET /api/auth/session` re-signs the token for another 15 minutes. No absolute maximum session age found (NOT FOUND). | lib/server/auth.ts, app/api/auth/session/route.ts |
| Server-side validity check | `readSessionFromRequest` verifies the signature, then reads the user row and rejects if the user is missing, `status != 'active'`, or the token's `sessionVersion` differs from `users.session_version`. So suspending a user or bumping the version invalidates tokens at the next API call. | lib/server/auth.ts |
| `sessionVersion` | Integer on `users`, default 0. Incremented on self-service password change, password-reset completion, admin user edits and bulk status change (those routes reference it). Login copies the current value into the token. | app/api/auth/change-password, password-reset/complete, admin/users/[id], admin/users/bulk-status |
| Password hashing | bcryptjs, 12 salt rounds. Policy: minimum 8 characters, at most 72 UTF-8 bytes (bcrypt limit). No complexity or breach-list check found. | lib/server/password.ts |
| Login | `POST /api/auth/login`: per-IP limit 30 attempts / 15 min; per-email lockout after 8 failed attempts in 15 min (HTTP 429, resets on success); generic "Invalid email or password" for unknown user and wrong password; non-active accounts get 403. Updates `last_login_at`. | app/api/auth/login/route.ts |
| Password reset (self-service) | `POST /api/auth/password-reset/request`: always returns the same message; limits 10/30 min per IP and 3/30 min per hashed email; 256-bit random token, only its SHA-256 hash is stored (`password_reset_tokens`); TTL 30 minutes; issuing a new token deletes older ones for the user. Completion route: 10 per 15 min per IP, marks token used, sets new hash and increments `sessionVersion`. | app/api/auth/password-reset/*, lib/server/password-reset.ts |
| Password reset (admin) | `POST /api/admin/users/[id]/password-reset` issues a token and writes an `application_audit_log` row (`password_reset_requested`). | app/api/admin/users/[id]/password-reset/route.ts |
| Self-service change | `POST /api/auth/change-password` requires current password, writes audit rows for both failed and successful change, increments `sessionVersion` and issues a fresh cookie. | app/api/auth/change-password/route.ts |
| Invites | Admin creates invite: random 24-byte token, 7-day expiry, one pending invite per email (unique partial index). The invite token is stored in plain text in `invites.token` (unlike reset and email-verification tokens, which are hashed). Acceptance sets password and creates the user; expired pending invites are flipped to `expired` when invites are listed/created. | app/api/admin/invites/route.ts, db/schema/invites.ts, app/api/invites/[token]/accept |
| Account activation (imported technicians) | `auth/activate-account` emails an activation link; admins can send in bulk (paced, daily-quota aware). Token is 24 random bytes. | lib/server/activation-invite.ts |
| Email verification (applicants) | 256-bit token, SHA-256 hash stored in `email_verifications`, 48-hour TTL. | lib/server/verification-token.ts |
| Demo accounts | `users.is_demo` flag; `ENABLE_DEMO_LOGIN` is bridged to a client flag in next.config.ts. Where the login page consumes it was not traced (UNCLEAR); UNFIXED01.md states it is disabled in production. | next.config.ts |
| Cron / webhook auth | Cron routes require `Authorization: Bearer <CRON_SECRET>` (constant-time compare). Resend webhook verifies a Svix-style signature using `RESEND_WEBHOOK_SECRET`. | lib/server/cron-auth.ts, lib/server/webhook-signature.ts |

### 9.2 Authorisation

- Roles: `technician`, `contractor`, `trainer`, `lecturer`, `vendor`, `org_admin`, `student`, `nou_officer` (route-access rules). 
- API: every handler calls `requireRole(req, [roles])` (throws a 401/403 `Response`) or is on an explicit public list. `lib/api-auth-coverage.test.ts` statically scans `app/api` and fails if a handler lacks an auth check and is not on the reviewed public-route list.
- Page gating: `proxy.ts` (renamed from `middleware.ts` in 800b866) redirects unauthenticated users on protected prefixes to `/login?next=...` and redirects users whose role is not in the matching rule to `/dashboard`. `org_admin` bypasses role rules. Rules use longest-prefix matching (`lib/route-access.ts`). Note: `proxy.ts` decodes the cookie WITHOUT verifying the signature (`parseSessionUnsafe`); this is only UI routing. Real enforcement is in the API (signature plus database status check).
- Ownership checks exist on object-level routes (examples verified: field-images DELETE owner-or-admin; courses DELETE owner or admin and only draft/rejected for non-admin; training-sessions DELETE owner by trainer email or admin).
- NOU officer separation: only `nou_officer` approves the NOU stage of a supplier reorder; `org_admin` the HEVACRAZ stage (commit 0db0978, covered by e2e). Since 608cff7 the same two-step pattern covers technician, contractor and supplier applications (`lib/server/two-step-review.ts`): HEVACRAZ recommends or returns, then the NOU approves, rejects or returns; the recommender cannot give the final approval, and a supplier also needs a site visit with a passing outcome before approval (`lib/server/site-visits.ts`, `site-visit-gate.test.ts`). A reason of at least 5 characters is required for return/reject (`lib/review-modal.ts`). Viewer-based authorisation helpers are marked by `authoriseViewer` in the API coverage test.
- CSRF: no CSRF token or Origin check found; relies on `SameSite=Lax` cookie and JSON bodies (NOT FOUND for explicit protection).

### 9.3 Input validation and file checks

| Area | Mechanism | Source |
|---|---|---|
| Registration / sign-up | Server-side validators for sign-up payloads | lib/server/registration-validation.ts (+test) |
| LMS (exams, courses, grading) | Length caps (question 1000, answer 10,000, feedback 2000, title 180, notes 2000), max 100 answers | lib/server/lms-validation.ts, app/api/courses/course-validation.ts |
| Supplier reorders and ledger | Dedicated validators | lib/server/reorder-validation.ts, ledger-validation.ts |
| Supplier KYC uploads and site visits | Each KYC file at most 5 MB; the declared type is checked against the file's leading bytes (`matchesDeclaredType`); oversize request bodies get HTTP 413. Site-visit records have their own route and validation. | lib/server/supplier-kyc.ts, lib/server/site-visits.ts, app/api/supplier-applications/[id]/site-visits/route.ts |
| CoC requests | Commercial or industrial sector only, refrigerant required, charge up to 5000 kg, at least one photo | lib/coc-eligibility.ts (+test) |
| LIKE-search injection | `%`/`_` escaped before `ilike` | lib/server/sql-like.ts |
| Course materials | Declared MIME type must be in an allow-list and the first bytes of the stored R2 object must match (PDF, PNG, JPEG, WebP, MP4, WebM, OOXML, legacy Office, text/CSV). Not a virus scan (stated in the file). Upload URLs sign the exact content length (5-minute expiry). | lib/server/file-signatures.ts, lib/server/r2.ts |
| Field images | Data URL must be jpeg/png/webp and its decoded leading bytes must match the declared type; max 200 stored images per user. | lib/server/field-image.ts |
| Query parameters | Audit-log filters validated by regex (entity type, UUID, dates, page capped at 10,000). | app/api/audit-log/route.ts |
| Bot checks on sign-up | Added in d66a8cf ("bot checks"); mechanism not traced (UNCLEAR). | commit d66a8cf |
| Schema validation library | `zod` is mentioned in commit 6b1ca96; most routes use hand-written checks (no central schema layer). | various |

### 9.4 Rate limiting

`lib/server/rate-limit.ts`: if `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set, counters live in Upstash Redis over REST (fixed window, `INCR` plus `PEXPIRE NX`, 500 ms timeout). Otherwise, and whenever Redis errors or times out, it falls back to a per-process in-memory Map (fail open). When the client IP cannot be determined (`unknown`), the limit is multiplied by 50 (`lenientUnknownIp`), except for public lookups: `publicLookupLimit` passes `lenientUnknownIp: false`, so an unknown address gets the normal limit. Public lookups also have a failed-lookup limiter (`failedLookupBlocked` / `recordFailedLookup`): 10 failed lookups per 10 minutes per client, used by the registration-number and certificate lookups. Public name search is limited to 15 requests per minute, registration lookups and the directory to 60 per minute. IP is taken from `cf-connecting-ip`, `x-vercel-forwarded-for`, `x-real-ip`, then the last `x-forwarded-for` entry. Applied to login, password reset (request and complete), activation, public lookups (`publicLookupLimit`, default 60/min), contact form, sign-up routes and a few user routes. Redis path tested only against a mocked fetch (rate-limit-redis.test.ts; UNFIXED01.md agrees). The startup env check (`env-check.ts`) lists Upstash as optional and warns that limits are then per instance.

### 9.5 Encryption

| Layer | Finding |
|---|---|
| In transit (browser to app) | Code sets `Strict-Transport-Security: max-age=31536000; includeSubDomains`, CSP `upgrade-insecure-requests` (non-dev) and `Secure` cookies in production. TLS termination itself is done by the host (commits say Dokploy) and is not in the repo: UNCLEAR. |
| In transit (app to database) | `db/client.ts` uses `pg` Pool with only `DATABASE_URL`; no explicit `ssl` option. Whether TLS is used depends on the connection string: UNCLEAR. |
| At rest | Database encryption is a property of the database provider, not configured in code: UNCLEAR. Files: course materials, technician photos and (when R2 is configured) field/installation images are in Cloudflare R2 (provider-side encryption not configured in code). Applicant and technician documents are stored as `bytea` in Postgres. |
| Application-level | Passwords bcrypt-hashed; reset, verification tokens SHA-256 hashed. No field-level encryption of national ID, phone, etc. (NOT FOUND). Invite tokens are plain text. National certificate and CoC verification tokens are stored as issued (`national_certificates.verification_token`, a 256-bit URL-safe random value) and compared in constant time (`certificateTokensMatch` hashes both sides before `timingSafeEqual`); `hashCertificateToken` exists but is not used by the routes (NOT FOUND in app/lib callers). |
| Cookie signing | HMAC-SHA256 with `SESSION_SECRET`. |
| Signed URLs | R2 presigned URLs via AWS SDK: upload 5 min, download 15 min (course materials, forced `attachment` disposition); image views use `createImageViewUrl` (short-lived). Object keys are namespaced by user/technician id plus random UUID. |

### 9.6 Security headers and CSP (next.config.ts)

Applied to `/:path*`: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security`, `Permissions-Policy: camera=(self), microphone=(self), geolocation=(self)`. CSP: `default-src 'self'`; `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'` (plus `'unsafe-eval'` in dev only); `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob: https:`; `connect-src 'self' https:`; `object-src 'none'`; `frame-ancestors 'self'`; `base-uri 'self'`; `form-action 'self'`. Weaknesses: `unsafe-inline` for scripts (no nonce pipeline) and broad `https:` for images and connections. `/sw.js` is served `no-cache`.

### 9.7 Logging and audit

- `application_audit_log` table (db/schema/audit.ts): entity type, entity id, action, previous/new status, performed_by (email), role, notes, timestamp. Written by `recordAuditEvent` / `recordAuditEventSafe` (lib/server/audit.ts; the Safe variant swallows failures with a console error) and directly by the password routes. Entity types: technician/student/supplier/registration applications, membership, user, invite, course, exam_submission, certificate_request, coc_request, supplier_reorder, trade_permit, supplier_compliance, accident, course_enrollment, plus (found in call sites on 2026-12-17) national_certificate, supplier_site_visit, supplier_ledger, training_session, reward_redemption, contractor_invite, supplier_invite.
- Read access: `GET /api/audit-log`, org_admin only, paged (50/page), filterable. No update or delete route for the audit table found.
- Email log (`email_log`): type, recipient email, subject, related entity/label, status (sent, failed, delivered, bounced, complained, delayed), provider message id, error text. Bodies are deliberately not stored (they can contain one-time links). Statuses updated by the signed Resend webhook. Read via `/api/email-log` (admin).
- Console logging: 46 `console.log/warn/error` calls in app and lib. Login and reset routes log only an error code, not credentials. `logAndIgnore(label)` logs failures of fire-and-forget work. No external error tracking or APM (UNFIXED01.md; no Sentry-type dependency found).
- Health endpoint `/api/health`, polled hourly by `.github/workflows/health-check.yml`.

### 9.8 Personal data stored (by table)

| Table | Personal or sensitive fields |
|---|---|
| users | name, email, password_hash, role, region, registration_no, qr_token, last_login_at, session_version |
| technicians (registry) | name, national_id, contact_number, email, province, district, region, employer, employment status, certifications, training history (JSON), photo_key (R2), survey_data (JSON), qr_token |
| national_certificates | technician id, certificate/ID card number, verification token (plain), issue and expiry dates, revocation reason and actor, superseded-by reference (see `db/schema/national-certificates.ts`) |
| supplier_site_visits, supplier KYC documents | visit date, outcome, notes, visitor; company KYC files stored in `application_documents` (`bytea`) |
| technician_applications | name, national_id, email, password_hash, contact_number, province/district/region, employer, years of experience, survey_data |
| student_applications | first/last name, email, password_hash, phone, polytechnic, field of study, student_id_number, enrolment year, id_document_name, survey_data |
| registration_applications | first/last name, email, password_hash, phone, region, organisation, experience summary, details (JSON), id_document_name |
| application_documents, technician_documents | uploaded files stored as `bytea` in Postgres (file name, type, size, data); likely ID or certificate copies (content type not enforced beyond file-signature check) |
| supplier_applications / supplier_compliance_applications | company contact email, phone, address, password_hash (supplier applications) |
| contractor_applications | email, company name, contact name, phone, region, questionnaire answers |
| invites, password_reset_tokens, email_verifications | email (invites, verifications), token hashes |
| memberships, rewards, reward_redemptions | membership holder reference, user email on redemptions |
| coc_requests | technician name, client name, installation location (free text), serial number, evidence images (base64 data URLs in jsonb), verification token |
| installations, planner_jobs, gas_usage_logs | client name, location (free text), technician name/id; installation images (base64 or R2 keys) |
| field_image_records | images (R2 object key or base64 data URL), annotations, `gps_tag`, before/after tag |
| occupational_accidents | technician name, job site, client name, injury description, investigator name |
| ocr_scans | technician name, raw nameplate text, serial number |
| training_sessions, trainer_certificate_requests | trainer email |
| exam_submissions, course_enrollments, course_progress | student id/name, answers, scores |
| email_log | recipient email, subject, related label (often a person name) |
| application_audit_log | actor email and role, free-text notes |
| notifications | in-app messages per user |

Not found in schema: dates of birth, bank or payment details (payments were removed; UNFIXED01.md), home address of individuals (addresses exist only for suppliers).

### 9.9 Redaction for non-admins and public endpoints

- `GET /api/technicians` and `GET /api/technicians/[id]`: `national_id`, `contact_number`, `email` and `survey_data` are returned only to `org_admin`; other roles (including `nou_officer`, trainers, technicians) receive empty values. Admin-only search over national ID, phone, email.
- Public endpoints (rate limited, no login): `/api/public/technicians` has three modes. `mode=registration` (default) is an exact match on the normalised registration number; `mode=name` matches the start of the name or of any word (at most 5 results, `MAX_NAME_RESULTS`); `mode=directory` is a filtered, paged list (sector, sub-sector, service, province, district) of active, in-date technicians, never contact details. Results go through `toPublicLookupTechnician` (no national id, contact, email, training history). `/api/public/coc-requests` requires certificate number AND verification token, approved only, and returns the holder summary, technician name, equipment type, site location (the client's name is withheld by comment), sector, refrigerant code, charge in kg, installation and issue dates, status. `/api/public/certificates` takes an exact certificate number and an optional token: without the token the response never carries the token or a share link. `/api/public/refrigerants` (and `/common`) also public. `GET /api/training-sessions` is public but hides `trainerEmail` from non-staff.
- Remaining exposure: technician names are public by design in the verification portal.

### 9.10 Retention

NOT FOUND: no retention policy, scheduled purge, or anonymisation job in code. The only scheduled jobs are expiry reminders and WhatGas sync (cron.yml). Narrow cleanups exist only inside flows: expired password-reset and email-verification tokens are deleted/replaced when new ones are issued, expired pending invites are marked `expired`, applicant documents deleted on removal. `scripts/remove-demo-training.ts` is a one-off script. Audit and email logs grow without limit. Dropped modules (cylinders, permits, reclamation, recycling) kept their database tables.

### 9.11 Export and delete

Exports (all generated in the browser from data the page already loaded, via jsPDF / CSV blob):

| Export | Where | Format |
|---|---|---|
| Technician registry report | /technician-registry | PDF (fetches all rows, per commit 0db0978) |
| National certificate and ID card | `GET /api/technicians/[id]/national-certificate/pdf` (`lib/server/national-certificate-pdf.ts`) | PDF generated on the server (with a QR code, library `qrcode`) |
| NOU / UNEP compliance report | components/NouDashboard.tsx | PDF, landscape |
| Compliance dashboard | components/ComplianceDashboard.tsx | PDF |
| Admin reporting | /admin/reporting | CSV (and summary) |
| Vendor ledger | components/VendorReportingPanel.tsx | PDF |
| Accident register, COC certificate, gas log, installation checklist, sizing report (`lib/sizing-report-pdf.ts`) | respective components / lib/*-pdf.ts | PDF |

Exports contain whatever the role may see; the registry export for non-admins carries redacted fields because the API redacts them. No per-person data-subject export (NOT FOUND).

Delete options (hard deletes found via `export async function DELETE`):

| Entity | Who |
|---|---|
| Technician registry record | `org_admin` only (hard delete; memberships reference the technician id without a foreign key, so related rows are not cascaded: UNCLEAR what happens to them) |
| Course | owner trainer/lecturer (only draft or rejected) or `org_admin` |
| Training session | owner trainer or `org_admin` |
| Field image | owner or `org_admin` (also removes the R2 object, best effort) |
| Equipment record | technician/contractor/admin (ownership detail not traced) |
| Certification document | the technician (own) |

Users: no DELETE route; admins change `status` (suspend) via PATCH or bulk-status. User self-delete or "erase my data": NOT FOUND. Audit and email logs have no delete route.

---

## 10. Testing

### 10.1 Results of runs on 2026-12-17

Run on the working tree (HEAD 1b06a56 plus uncommitted changes, 376 changed files including the sage palette revert).

| Command | Result |
|---|---|
| `npx vitest run` | Test Files 139 passed (139); Tests 1005 passed (1005); duration about 10.6 s |
| `npx tsc --noEmit` | no output, exit 0 (no type errors) |
| `npx eslint .` | 0 errors, 71 warnings (breakdown in 13.6) |
| Playwright e2e | NOT run in this update. 8 spec files containing 22 `test(` blocks exist in `e2e/` (counted by `grep`). The last recorded pass is 14/14 on 2026-12-11 for the earlier 6 specs; no later run result is recorded in the repo (UNCLEAR). |

### 10.2 Unit tests (vitest, `**/*.test.ts`, 139 files)

vitest config: `include: ['**/*.test.ts']`, alias `@` to repo root (vitest.config.ts, unchanged since 2026-12-11). Only `.ts` tests are collected, so `.test.tsx` would be ignored (none exist). No UI or component rendering tests. Since 2026-12-11, 66 test files were added, 18 modified, and `lib/voice/voice.test.ts` was deleted with the voice assistant (net 74 to 139).

| Area | Files | Covers |
|---|---|---|
| Security and server helpers | lib/server/: rate-limit.test, rate-limit-helpers.test, rate-limit-redis.test, cron-auth.test, webhook-signature.test, verification-token.test, certificate-token.test, file-signatures.test, field-image.test, field-image-storage.test, sql-like.test, env-check.test; lib/api-auth-coverage.test; lib/upload-limits.test | limiter incl. mocked Upstash and the failed-lookup limiter, cron bearer check, Resend signature, token hashing/TTL, certificate token generation and constant-time compare, magic-byte checks, LIKE escaping, startup env warnings, static check that every API handler authenticates |
| Routing and sessions | lib/route-access.test, lib/session-expiry.test, lib/application-roles.test, lib/nou-roles.test, lib/login-destination.test, lib/user-role-options.test | longest-prefix route rules, 401 redirect logic, role helpers, post-login landing |
| Validation | lib/server/registration-validation.test, lms-validation.test, reorder-validation.test, ledger-validation.test, application-rules.test; app/api/courses/course-validation.test; lib/form-validation.test, student-id.test, student-region.test | input validators and application rules |
| Email and notifications | lib/server/email.test, email-log.test, lib/email-log-query.test, email-status.test, deliverable-address.test, notification-templates.test, applicant-login-message.test, application-email-note.test | send/log logic, filters, templates |
| Applications and registry | lib/application-counts.test, application-details.test, application-documents.test, application-list-query.test, activation-eligibility.test, technician-documents.test, technician-skills.test, technician-verifications-privacy.test, technicians-vendor-access.test, membership-status.test, expiry-reminders.test, paging.test, profile.test, contractor-onboarding.test, registration-number.test | admin counts, detail rows, activation rules, document rules, privacy of verification data, vendor access to the registry, expiry stages, registration number normalising |
| Two-step approvals, review modal, site visits | lib/server/two-step-review.test, lib/server/site-visit-gate.test, lib/review-modal.test, lib/site-visits.test, lib/supplier-compliance-review.test, lib/supplier-kyc.test, lib/training-approval.test | HEVACRAZ recommend then NOU approve, recommender cannot approve, supplier site-visit gate, reason length, KYC and compliance review rules, trainer plan approval |
| National certificates and public verification | lib/national-certificate.test, lib/server/national-certificates.test, lib/verification-status.test, lib/certificates.test, lib/certificate-eligibility.test, lib/server/public-technician.test, app/api/public/certificates/route.test, app/api/public/technicians/route.test, directory.test | issue/reissue/revoke/supersede, QR token, Harare-time expiry and status wording, public response fields, directory filters |
| CoC and certificates (API) | lib/coc-eligibility.test, app/api/coc-requests/[id]/approve/route.test, app/api/technicians/[id]/send-certificate/route.test, app/api/student-applications/route.test, [id]/approve/route.test, app/api/admin/applications/resend-confirmation/route.test | sector rules, approval, send-certificate, student application routes, resend confirmation |
| Training / LMS | lib/exam.test, course-journey.test, course-progress.test, course-readiness.test, course-stats.test, training-session.test, components/events/session-utils.test, lib/event-filters.test | exam marking, learner journey, progress, event bucketing and filters |
| Field toolkit and planner | lib/planner-charge.test, planner-conflicts.test, planner-lifecycle.test, safety-checklist.test, equipment-record.test, equipment-scan-merge.test, equipment-selection.test, offline-record.test, field-pdf.test, field-image-report.test, panel-insulation.test, recovery-emissions.test, recovery-analytics.test, work-kind-analytics.test, refrigerant-code.test, components/field-toolkit/checklists.test, components/OccupationalAccidentSection.period.test | planner lifecycle and double-booking, safety checklist gate, charge logging, offline records, PDFs, calculations |
| Nameplate scanner | lib/nameplate-ai.test, nameplate-brands.test, nameplate-quality.test, nameplate-electrical.test, nameplate-extra.test, nameplateScan.test | OCR post-processing, brand matching, quality warnings, electrical fields |
| Sizing and refrigerant data | lib/sizing-calculations.test, sizing-presets.test, sizing-results.test, sizing-validation.test, sizing-session.test, sizing-report-rows.test, zimbabwe-climate.test, pt-data.test, refrigeration-field-calcs.test, unit-conversion.test, gwp-catalogue.test, common-refrigerants.test, supplier-gases.test, reorder-gas.test, lib/gascard/parse.test | load formulas, presets, validation limits, climate data, NIST P-T tables, superheat/leak calculators, GWP and gas catalogues, Gas Card parsing |
| Dashboards and reporting | lib/dashboard-stats.test, compliance-stats.test, reporting-summary.test, action-queue.test, supplier-quota.test, supplier-ledger-filing.test, ledger-form.test, buyer-verification.test, nou-reconciliation.test, vendor-status.test, toolkit-resources.test, csv.test, format-date.test, lib/whatgas/analytics-helpers.test, freshness.test, components/layout/sidebar-nav.test, components/dashboard/DigitalToolkitLauncher.test, components/ui/NumberInput.test | stat calculations, quotas, ledgers, WhatGas freshness, nav config |
| Misc | lib/rich-text.test | rich-text sanitising |

### 10.3 End-to-end tests (Playwright, e2e/*.spec.ts, 8 spec files, 22 tests)

| Spec | Tests |
|---|---|
| auth.spec.ts (7) | sign in as technician, org admin, NOU officer, trainer; wrong password stays on login; signed-out visit to protected page redirects; technician opening admin page is redirected |
| invite.spec.ts (1) | admin invites a user, user sets password and signs in |
| join-technician.spec.ts (1) | public technician sign-up form submits |
| coc.spec.ts (1) | technician requests COC, admin approves, certificate verifies publicly |
| reorder-approval.spec.ts (1) | HEVACRAZ and NOU approve a supplier reorder in separate stages |
| registry.spec.ts (6) | public portal finds technician by registration number and by name; wildcard search does not list the registry; public results carry only minimal fields; unknown number gives a neutral "not found" with a switch to name search; a certificate link verifies and shows REVOKED after an admin revokes it |
| national-certificate.spec.ts (3) | admin issues a certificate, its QR link verifies as valid, reissue replaces it, revoking shows REVOKED; an ID card is issued with a serial and downloads as a two-page PDF, a suspended holder is blocked; only the right people can issue, revoke or send |
| supplier-compliance-review.spec.ts (2) | admin approves one compliance request and rejects another with a reason; a vendor cannot open the admin review page |

How to run: `npm test` runs `vitest run`. `npm run test:e2e` runs `playwright test`: single Chromium project, one worker, serial. Config (playwright.config.ts) starts `npm run build && npx next start -p 3100` and waits on `/api/health`; env sets `SESSION_SECRET` (test-only value), `WHATGAS_AUTO_SYNC=off`; no email or R2 keys, so flows must work without them. It needs a local PostgreSQL: default `postgres://postgres@localhost:5544/coolpro_e2e`, overridable with `DATABASE_URL`. `e2e/global-setup.ts` runs `scripts/migrate.mjs` then `tsx e2e/seed.ts` (deterministic users and data in e2e/users.ts). `npm run test:e2e:seed` seeds only. Passwords of the seeded accounts are in `e2e/users.ts` and are deliberately not copied here.

### 10.4 CI (.github/workflows/ci.yml)

Triggers: push to `main` and all pull requests; concurrency cancels superseded runs. Job `check` (Node 22, `npm ci`): `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` (dummy DATABASE_URL and SESSION_SECRET), `npm audit --omit=dev --audit-level=high`. Job `e2e`: Postgres 16 service, installs Chromium, `npm run test:e2e`, uploads Playwright report on failure. Other workflows: cron.yml (scheduled WhatGas sync and expiry reminders, needs `APP_URL` variable and `CRON_SECRET` secret) and health-check.yml (hourly).

---

## 11. Deployment and operations

### Install from scratch

```bash
git clone <repo>            # NicholasGwanzura/toolkit2026 (mirror: NicholasGwanzura/hevacraz)
cd coolpro2026
npm ci --include=optional   # optional dependencies MUST be installed (native build deps for Tailwind 4 / SWC etc.)
cp .env.example .env.local  # then fill values (names in table below)
```

`nixpacks.toml` runs exactly `npm ci --include=optional`. CI runs plain `npm ci`. The repo history has a commit "Install optional native build dependencies"; which exact packages need the optional flag was not verified.

### Database, migrations, seeding

| Step | Command / behaviour |
|---|---|
| Apply migrations (production) | `npm run db:migrate:prod` = `node scripts/migrate.mjs` (drizzle `migrate()` with the `db/migrations` folder, one pooled connection; exits non-zero on failure; requires `DATABASE_URL`). Runs automatically as `prestart` before `npm run start`. |
| Apply migrations (dev) | `npm run db:migrate` (`drizzle-kit migrate`); `npm run db:push`; generate: `npm run db:generate`. |
| Seed | `npm run db:seed` (`tsx db/seed.ts`). Refuses to run unless `ALLOW_SEED_TRUNCATE=true`; it TRUNCATEs and reseeds core tables, so never run it against production. |
| Free courses seed | `npm run db:seed:courses` (`scripts/seed-free-courses.ts`). |
| Other scripts | `scripts/migrate-field-images-to-r2.ts` (move stored field images to R2), `scripts/remove-demo-training.ts`, `scripts/import-gascard.ts` (enriches the `refrigerants` table from the UNEP OzonAction Gas Card feed; usage `npx tsx scripts/import-gascard.ts [path/to/gascard.json] [--dry-run]`; safe to re-run, matches rows by ASHRAE code, then CAS number, then name; new gases get ids from 1,000,000 up). No npm script is defined for these three; run with `tsx`. |
| Screenshot capture | `capture_screens.ts` and `capture_screens.seed.ts` at the repo root (not an npm script): `npx tsx --env-file=.env.screens capture_screens.ts`. Wipes and reseeds a disposable local Postgres named by `SCREENS_DATABASE_URL`, starts `next dev` on `SCREENS_BASE_URL` unless a server is already listening, and writes screenshots to `docs/screens/` plus `docs/screens/INDEX.md`. `.env.screens` is git-ignored; `.env.screens.example` lists the names. |
| E2E data | `npm run test:e2e:seed` (`e2e/seed.ts`). |

### Build, start, deploy

| Step | Command |
|---|---|
| Build | `npm run build` (`prebuild` first runs `scripts/copy-ocr-assets.mjs`, then `next build`). Build needs no real DB; CI uses a dummy `DATABASE_URL` and `SESSION_SECRET`. |
| Start | `npm run start` (runs migrations via `prestart`, then `next start`). |
| Dev | `npm run dev`. |
| Verify | `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run test:e2e` |
| Deploy | Railway + Nixpacks config exists (Node 22, `npm ci --include=optional`, `npm run build`, `npm run start`). No deploy workflow in `.github/workflows` (no CD step). How deploys are actually triggered (Git push integration vs manual) is UNCLEAR. Vercel config is a stub. README warns: run a single instance during deploy, or move migrations to a release step, if scaling to multiple replicas. |

### Rollback

- Migrations are forward-only SQL files with a journal (`db/migrations/meta/_journal.json`); no down/rollback migrations were found.
- Some migrations are destructive in nature (e.g. `0003_drop_regulator_role.sql` drops and recreates the `user_role` type).
- Application rollback would be a redeploy of an earlier commit on the host; no rollback script or procedure exists in the repo. Whether the host keeps previous releases is UNCLEAR.

### Backups

NOT FOUND in code (no backup scripts or workflows). Any backups would depend on the database provider's own features; UNCLEAR.

### Monitoring and scheduled jobs

| Item | Detail |
|---|---|
| `GET /api/health` | Runs `SELECT 1` with a 5 s timeout; returns `{status:"ok"}` or 503. No config details exposed. |
| `.github/workflows/health-check.yml` | Hourly (`17 * * * *`) curl to `$APP_URL/api/health`; fails the workflow run on error. No alert destination configured in code beyond GitHub's failed-run notification. |
| `.github/workflows/cron.yml` | `0 2 * * *` calls `POST /api/cron/whatgas-sync?type=daily-incremental`; `0 3 * * 0` calls `...type=weekly-full`; `0 6 * * *` calls `POST /api/cron/expiry-reminders` (technician and membership expiry). Manual dispatch supported. Uses repo variable `APP_URL` and repo secret `CRON_SECRET` (sent as a Bearer token). |
| In-process auto-sync | `instrumentation.ts` starts `lib/whatgas/auto-sync.ts` on the Node runtime at server start (skipped if `WHATGAS_AUTO_SYNC=off` or `DATABASE_URL` unset). README describes it as hourly check, one sync per day. |
| Startup env check | `instrumentation.ts` calls `checkStartupEnv()` (`lib/server/env-check.ts`). In production it logs (does not throw) any missing REQUIRED variables; outside production it warns about missing OPTIONAL ones. Separately, `getSessionSecret()` throws in production if `SESSION_SECRET` is unset. |
| Error logging | `lib/server/log-error.ts`, `audit.ts` and `email-log.ts` exist; no external monitoring service (Sentry etc.) found in dependencies. |

### Environment variables read by code

Searched `process.env.*` across app, lib, db, scripts, services, components, utils, e2e, instrumentation.ts, next.config.ts, proxy.ts, playwright/vitest configs. Required/optional follows `lib/server/env-check.ts` (REQUIRED_ENV / OPTIONAL_ENV) where listed there; others are classified from the code and marked "inferred". `drizzle.config.ts` was not matched by the grep pattern for `process.env.` beyond `DATABASE_URL` listed here (count of 8 occurrences includes db client, seed, migrate and config files).

| Name | Purpose | Required? |
|---|---|---|
| `DATABASE_URL` | Postgres connection string (app, migrations, seed, drizzle-kit) | Required |
| `SESSION_SECRET` | HMAC key for session cookies; app throws in production if unset | Required |
| `RESEND_API_KEY` | Sends transactional email (invites, approvals, activation, contact form) | Required per env-check (without it no email is sent) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | Cloudflare R2 object storage for course materials and field images | Required per env-check (uploads/downloads fail without them) |
| `NEXT_PUBLIC_SITE_URL` | Public origin for email links and canonical URLs; fallback `https://zimhvacregistry.org` | Required per env-check |
| `CRON_SECRET` | Bearer secret for `/api/cron/*` routes; routes return 500 if unset | Optional per env-check, but needed for the GitHub scheduled jobs |
| `RESEND_WEBHOOK_SECRET` | Verifies Resend delivery-status webhook; 503 if unset | Optional |
| `DEEPSEEK_API_KEY` | DeepSeek nameplate OCR cross-check only (the AI sizing advice was removed in 1a32cba). Not in `env-check.ts` required list; listed in `.env.example` | Optional |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared rate limiting; falls back to in-memory per instance | Optional |
| `WHATGAS_AUTO_SYNC` | Set to `off` to disable in-process WhatGas catalogue sync | Optional |
| `EMAIL_FROM` | Sender address (domain must be verified in Resend) | Optional (inferred) |
| `EMAIL_REPLY_TO` | Reply-To address | Optional |
| `CONTACT_TO_EMAIL` | Inbox for public contact form (code default exists per `.env.example`) | Optional |
| `ENABLE_DEMO_LOGIN` | Enables demo-persona/role-only login on `POST /api/auth/login`; must be unset in production per `.env.example` | Optional (dev) |
| `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` | Client-side toggle for the demo login panel. Listed in `.env.example`; not matched by the `process.env.NAME` grep over the listed paths, so where it is read is UNCLEAR | Optional (dev) |
| `ALLOW_SEED_TRUNCATE` | Must equal `true` to allow `db:seed` | Script only |
| `COURSE_AUTHOR_EMAIL` | Author of seeded free courses (`scripts/seed-free-courses.ts`) | Script only, optional |
| `NODE_ENV` | Production vs development behaviour (Secure cookie, env check, CSP) | Set by Next/host |
| `NEXT_RUNTIME` | Used in `instrumentation.ts` to run only on Node runtime | Set by Next |
| `SCREENS_DATABASE_URL`, `SCREENS_BASE_URL`, `SCREENS_PASSWORD` and `SCREENS_<ROLE>_NAME` / `SCREENS_<ROLE>_EMAIL` for technician, new technician, supplier, admin, nou, trainer, lecturer, student, contractor | Inputs to `capture_screens.ts` and `capture_screens.seed.ts` (names defined in `.env.screens.example`); values are never stored in this document | Script only |
| `CI` | Read by test config (e2e/vitest/playwright) | Test only |
| `NEXT_TELEMETRY_DISABLED` | Set by `playwright.config.ts` for e2e (not read by app code) | Test only |

GitHub (not app env): repository variable `APP_URL`, repository secret `CRON_SECRET`.

### Monthly running cost items (prices NOT FOUND in code)

Paid or potentially paid services implied by code and config. Whether each is on a free or paid plan is UNCLEAR.

| Item | Evidence |
|---|---|
| App hosting (Railway per README) | `nixpacks.toml`, README |
| PostgreSQL database (Neon per README) | `.env.example`, README |
| Cloudflare R2 storage (and egress/operations) | `lib/server/r2.ts`, env vars |
| Resend email | `lib/server/email.ts` |
| DeepSeek API usage (nameplate OCR cross-check only) | `services/deepseek.ts` |
| Upstash Redis (optional) | `lib/server/rate-limit.ts` |
| Domain name and DNS (`zimhvacregistry.org` default) | `lib/site-url.ts` |
| GitHub (Actions minutes for CI, cron, health check; private repo plan if applicable) | `.github/workflows/*` |

No cost figures, budgets or billing configuration exist in the code.

## 12. Changes since 23 July 2026

126 commits from 2026-07-27 to 2026-12-16 (`git log --since=2026-07-23`, counted 2026-12-17). The 12-11 to 12-16 rows below are from the commit messages of the ten newest commits and were cross-checked against the code in the matching sections; commit messages alone are not proof, so each row names the section that checked it. Dates are commit dates. File lists are the main areas; they come from commit titles and `git show --stat` of the larger commits and are not exhaustive. Several commits are by an AI coding assistant (co-author trailers).

### Registry and public verification
| Date | Change | Main files |
|---|---|---|
| 2026-10-12 | Approve an applicant who is already in the registry by linking to the existing record (a528653) | app/api/technician-applications/[id]/approve |
| 2026-10-27 | Dashboard counts only valid Zimbabwe provinces (c41bd45, a9eaad5) | dashboard stats |
| 2026-11-03 | Verification portal renamed "Public Verification Portal"; specialisation renamed "RAC Sub-sector"; commercial refrigeration split into assembly and service; Technician Skills field added then hidden on sign-up and registry filter (d3764f8, f988389, b7a9824, 6dd7c0f, 65d242f) | technician-registry pages, lib/technician-skills.ts |
| 2026-12-11 | LIKE wildcards escaped in searches; non-admins get public shape on `/api/technicians/[id]`; registry list paged and filtered in SQL; registry add/manage pages linked (800b866, 0db0978) | app/api/technicians, lib/server/sql-like.ts, lib/paging.ts, app/(app)/technician-registry |
| 2026-12-12 | Stored, numbered National Certificates and ID cards with QR verification, reissue and revocation (migrations 0048, 0049); shared verification results page, registration-number normalisation, a single Harare-time expiry rule, trimmed public data, stricter public rate limits (c05b68d). Sections 4, 5, 9 | lib/national-certificate.ts, lib/server/national-certificates.ts, lib/verification-status.ts, lib/registration-number.ts, components/verify/VerificationResult.tsx |
| 2026-12-12 to 16 | Filter-first public directory by sector, sub-sector, service and area; certificate check without a token (1b06a56). Verify Buyer no longer returns national ID, phone or email; approved suppliers can load the technician list with public fields only (34df0a8). Sections 5, 6, 9 | app/api/public/technicians, app/api/technicians, app/(marketing)/verify-technician |

### Applications, sign-up and activation
| Date | Change | Main files |
|---|---|---|
| 2026-10-09/10 | Self-registration opened to every role with email confirmation and admin approval; admins emailed and notified in app on each new application; join-flow gaps (documents, duplicate checks, login messages, filters, bot checks) (62e40aa, cfd9122, 3cb3f11, b77f3dc, d66a8cf) | registration-applications, lib/server/email-verification.ts, application-documents, notifications |
| 2026-10-11/12 | Imported technicians can self-activate; bulk activation links for admins; resend only to failed sends; paced and quota-aware (26d082c, e120915, e0c7155, f614bb0, 09ef7c2) | app/api/auth/activate-account, lib/server/activation-invite.ts |
| 2026-07-28 | Login page signup link removed; supplier invite exposed (4d56bcf) | app/(auth)/login |
| 2026-08-10 | Contractor role with invite-only onboarding questionnaire (0076769, 60243f4); contractors given technician toolset (79302b3, 0e5d3be) | contractor-applications, route-access.ts |
| 2026-12-11 | Admin application lists paged and filtered in SQL (0db0978) | app/(app)/admin/applications, students |
| 2026-12-14 | Registration application counts match the lists, an Awaiting Email Confirmation filter, a 3-step review drawer and an admin resend-confirmation route (1a32cba). Section 5 | app/api/admin/applications, lib/application-counts.ts |
| 2026-12-16 | Two-step approvals: technicians and contractors reviewed by HEVACRAZ then NOU; suppliers recommended by HEVACRAZ after a site visit with final sign-off by NOU; supplier KYC documents (5 MB limit), TIN number, refrigerants supplied picked from the catalogue; shared 3-step ReviewModal with a required reason kept in the audit trail; students upload an ID or enrolment letter, approval stays with HEVACRAZ only (608cff7; migrations 0050, 0051). Sections 4, 5, 9 | lib/server/two-step-review.ts, lib/review-modal.ts, supplier-site-visits |
| 2026-12-16 | Role pages for technicians, students, suppliers and contractors; FAQ by role; About and Partners rework (1b06a56). Section 6.1 | app/(marketing)/for-* |

### Training, courses and exams
| Date | Change | Main files |
|---|---|---|
| 2026-08-12/13 | Admin course uploads, course cards, deletion, progress, guided creation wizard, learner dashboard (a5d9a6a, 029cd6b, 9a438ec, b0d068e, 95765ac, 3873a35) | app/api/courses, components course pages |
| 2026-10-09 | Hardened materials, exams, grading and certificate requests; enrolment, pass marks, exam-linked certificates, per-course CPD, file content checks (189a91e, 4ac2954) | lib/server/file-signatures.ts, lms-validation.ts, exam routes |
| 2026-10-13 | Course management redesign; exams with trainer-authored questions and server-side marking; hard-coded exam banks removed (227387d, b1dc57f, 914c877, 711949f) | lib/exam.ts, app/api/courses/[id]/exam |
| 2026-11-01 | Exams unlock after modules; learner course journey rebuilt (ff0e5f9, 5b3a5b9) | lib/course-journey.ts |
| 2026-12-11 | `POST /api/exam-submissions` retired (answers 410) (800b866) | app/api/exam-submissions |
| 2026-12-16 | Trainers plan trainings that go live only after HEVACRAZ approval; edits to approved sessions return them for re-approval; Training Approvals page (608cff7, migration 0052). Event type and host added, the training fee removed from the type and the UI, the `fee_usd` column kept (1b06a56, migration 0055). Sections 4, 5, 6 | app/api/training-sessions, app/(app)/admin/trainings, lib/training-approval.ts |

### Field toolkit, planner and gas logs
| Date | Change | Main files |
|---|---|---|
| 2026-10-10..12 | Planner jobs lifecycle (start, complete, follow-up, cancel with reason, edit, admin reassign, conflict warnings, safety checklist enforced); stale-date and duplicate-alert fixes (3fe5ca8, eb43d42, 7b9fa23, e1a5991, 5eb5789) | lib/planner-*.ts, app/api/planner-jobs |
| 2026-10-11/12 | Field Toolkit split into tabs, durable offline log queue, audit fixes, offline OCR and service worker (bc71aad, 4f62a59, df34598) | components/field-toolkit, lib/offline-queue.ts, public/sw.js |
| 2026-10-10..28 | Nameplate scanner: image checks, crop/rotate, per-field confidence, barcode serials, brand matching, AI nameplate check, redesign (25f9674, 7aaeb3d, f075272, 3895c13, 199c3c0) | lib/nameplate-*.ts |
| 2026-10-26/28 | Field image persistence and log access fix; toolkit redesign and branded service PDFs (e4d8dc5, 3fac58c) | field-images, lib/pdf-brand.ts |
| 2026-11-01/02 | Closed the service loop in Field Operations; first-time charges reported; toolkit renamed; offline emergency mode (65136aa, bec4c0e, 7078663, fdfc796) | field-operations, lib/emergencySafety.ts |
| 2026-12-11 | Field and installation images go to Cloudflare R2 when configured (signed URLs, DELETE route, client migration, backfill script); per-user cap of 200 images (0db0978, 800b866) | lib/server/field-image-storage.ts, lib/legacy-local-migration.ts, scripts/migrate-field-images-to-r2.ts |
| 2026-12-16 | Nameplate scanner reads GWP, CO2e, efficiency, consumption, safety class and electrical fields; CO2e recovery analytics; incident drawer flow with severity and time filters; Emergency Mode, the WhatGas page, the Risk Engine and the voice assistant removed; the offline emergency scripts deleted (1b06a56, 1a32cba). Sections 6, 7, 14 | lib/nameplate-*.ts, lib/recovery-analytics.ts, components/safety |
| 2026-10-11 | Voice assistant: safety fixes, hooks split, voice commands, server limits (51b07f7). REMOVED 2026-12-16 (1b06a56) | lib/voice, app/api/voice-assistant (both deleted) |

### Sizing tool
2026-12-12 (c05b68d, 2046ce5): rebuilt and split into `components/sizing/*` and `lib/sizing-*.ts` with input validation and warnings, a result summary (kW, BTU/h, TR), a load breakdown, PDF report fixes and Zimbabwe province/town climate presets (low, mid, high) citing sources (ASHRAE 0.4% for Harare and Masvingo; for other towns an estimated design high of the hottest-month mean maximum plus 4 C, labelled as an estimate). 2026-12-14 (1a32cba): the AI review (button, PDF section, `/api/sizing-advice`) removed. Details in section 7. Earlier history: 2026-10-10 to 2026-10-27 (35e0dd4, 62dc5e3, 53d97f1, 93b9495, fbb64ef, 3c15a8f, 1c1b6f5, 4e35757, eeb6fad): indicative compressor, condenser, evaporator, expansion valve and copper line sizes; transmission breakdown in the report; live estimate; mobile layout fixes; panel type and thickness entered in mm instead of U-values; label clarifications. Files: components/SizingTool.tsx, lib/sizing-calculations.ts. 2026-10-28 (3fac58c): sizing progress saved (lib/sizing-session.ts).

### COC and certificates
2026-12-12 National Certificates and ID cards (c05b68d, see Registry above). 2026-12-16 Certificates of Conformity limited to commercial and industrial installations (new installation sector), refrigerant and charge required, evidence photos required, 3-step request flow, details drawer, PDF and verification updated (608cff7, migration 0053); `lib/coc-eligibility.ts`.
2026-07-29 (4eb0191) field toolkit COC audit gaps closed. 2026-10-09 exam-linked certificate requests (4ac2954). 2026-10-28 certification documents upload (199c3c0, app/api/me/certification-documents). 2026-12-11 COC request page fixed (it never sent `installationId`), covered by e2e (0db0978).

### Suppliers, NOU and reorders
| Date | Change | Main files |
|---|---|---|
| 2026-07-28/29 | Supplier review flow, application decision card, invite questionnaire and review emails (10e31a1, d9a2e4d, a169057) | supplier-applications |
| 2026-10-10/11 | NOU dashboard data fixed (stored reorder type, real quotas, recovery from field logs); supplier management with real quotas, two-person rule, ledger validation; supplier dashboard and supply reporting redesign (d492bc5, 15df9e3, 1feaa32, a54e207) | components/NouDashboard.tsx, lib/supplier-quota.ts, lib/server/ledger-validation.ts |
| 2026-12-11 | New `nou_officer` role (migration 0046): only NOU officers approve the NOU stage of a reorder, `org_admin` keeps the HEVACRAZ stage; Ozone Unit nav section; invite/role options; seeded demo account (0db0978) | lib/route-access.ts, app/(app)/nou-dashboard, supplier-reorders |
| 2026-12-12 | Admin page to review supplier compliance certificates (approve, or reject with a required reason), supplier notification, race-safe decision update, route access, action queue and sidebar links, e2e spec (2046ce5). Section 6.10 | app/(app)/admin/supplier-compliance, e2e/supplier-compliance-review.spec.ts |
| 2026-12-14 to 16 | Supplier Management, 3-step Verify Buyer, approvals in drawers, sales ledger with a 3-step Log a Sale pre-filled from Verify Buyer (1a32cba); gas reorders as a 3-step flow with catalogue gas details and purpose fixed to Restocking, admins track reorders instead of creating them (608cff7); sale logging and invite sign-in fixes (34df0a8). Sections 5, 6.8 | app/(app)/suppliers, supplier-reorders, supplier-ledger |

### Rewards
2026-10-11 (4273863): decision notifications with reason, atomic redemption, clearer user and admin screens, stock photos removed (lib/server/rewards.ts, app/api/rewards).

### Admin, reporting and notifications
2026-10-10 (b884736, 331ca1e, 29cea10, b95cd16, 2831444) admin action queue, in-app notifications (migration 0025), role dashboard panels, compliance dashboard fixes, Email Activity module rebuilt. 2026-10-11 (80f77a1) refrigerant analytics fix, audit of every review decision, server-side reporting. 2026-10-28 (c9f67f3, 07b45a0, 40b47fd, 109d1ec, 9836309) shared events calendar on dashboards. 2026-10-09 role dashboard fact sheets (docs/role-dashboard-fact-sheets). 2026-11-01 (d94befc) WhatGas catalogue refreshed from the app. 2026-12-14 (1a32cba) admin dashboard redesigned: a quieter Needs Review table, System Health (email problems no longer counted as reviews), Recent Activity, merged technician figures; events calendar with a Monday-first grid, an agenda view and Harare-time day bucketing; 2026-12-16 (608cff7, 1b06a56) Quick Access first and Needs Review last, System Health in a drawer, NOU dashboard mobile restructure, events with key dates, type and host. 2026-12-11 (d3f8c83) and 2026-12-12 (cf2b35b): `capture_screens.ts` screenshot script, UX audit fixes (`docs/UX_AUDIT.md`), invite resend and supplier-ledger item routes, `buyer-verification` and `certificate-eligibility` helpers.

### Security
| Date | Change | Main files |
|---|---|---|
| 2026-08-03, 2026-10-07 | Audited password reset (self-service and admin), forgot/reset pages, `sessionVersion`, role-check rework across about 60 routes (32906d8, fc59da4) | app/api/auth/*, lib/server/password-reset.ts, auth.ts |
| 2026-09-28 | Public endpoint hardening (5d1aa87) | login, contact |
| 2026-10-10 | Sliding session renewal so scans do not 401 (312e429) | app/api/auth/session |
| 2026-10-11 | Production readiness: Next 16.4.0 upgrade, health route, error pages, security headers, account lockout, public rate limits, DB indexes (755baba) | next.config.ts, rate-limit.ts, migration 0028 |
| 2026-10-28 | CSP added; route RBAC moved to longest-prefix matching; `/safety-center` protected; constant-time cron compare; dependency fixes (6b1ca96, 2b94b23 allows WebAssembly in CSP) | lib/route-access.ts, lib/server/cron-auth.ts |
| 2026-12-11 | Audit-gap commit: auth coverage test per handler, trainer emails hidden on public schedule, unknown-IP rate-limit handling, dompurify/ws/Next 16.4.6 patches, field-image magic-byte check, list caps with `X-Result-Truncated`, startup env checks (800b866). Shared Upstash rate limiting (0db0978) | lib/server/*, lib/api-auth-coverage.test.ts |

### Infrastructure and deploy
2026-08-10 Railway config removed, hosting moved to Dokploy (4da47d3). 2026-09-28 native `pg` driver replaces the Neon serverless driver in db/client.ts (54d8d03; `@neondatabase/serverless` is still listed in package.json). 2026-10-28 migrations run on start (`prestart`), cron workflows for WhatGas sync, expiry reminders and health checks (6b1ca96, 755baba adds `/api/health` and expiry reminders route). 2026-11-16 optional native build dependencies installed (be21e83). 2026-12-11 `middleware.ts` renamed `proxy.ts`, nixpacks uses `npm ci` on Node 22, AGENTS.md committed (800b866). Migrations now reach 0056 (0048 to 0056 added 2026-12-12 to 12-16; section 4.5). 2026-12-12 Next.js 16.5.1, React 19.3.1, eslint-config-next 16.5.1 (c05b68d). The Next 16.4.6 patch level named above is superseded.

### UI and branding
2026-08-10 head office address and contact details updated site-wide (e58ae07). Fonts changed several times: Instrument Sans (16efc06), Geist (8b937a1), HONOR Sans (fca98d2), then Public Sans with JetBrains Mono for metadata, both self-hosted in `app/fonts` (c05b68d, 1a32cba); HONOR Sans was removed. "Beta" badge changed to "Live Now". 2026-07-28 sidebar visibility and accessibility (c5a833d). 2026-10-07 legal pages and calculation drilldowns (5caf58b). 2026-10-12 BoardUI base components (df34598). 2026-10-28/11-02 image optimisation, menu reorder, profile editing, sign-in rework (fdfc796, 7078663). 2026-12-11 app-level loading and error boundaries, dead social links removed (800b866). 2026-12-12 to 16: shared UI primitives (Drawer, Steps, DetailList, ViewToggle, Tabs, Field and field styles, in `components/ui`), a global field safety net, Title Case headings, uppercase tracking and gradients cleared, square corners app-wide (all radius tokens are 0 in `app/globals.css`), 28 px compact controls, en-GB dates (1a32cba, 608cff7, 1b06a56). Palette in code: ink #1C1917, sage #5A7D5A (a few comments call it olive), amber #B45309, border #E5E0DB, off-white #FAFAF9, muted #78716C. An uncommitted working-tree change returns the accent to sage after HEAD had used a taupe focus outline (#7A6A54 in HEAD's `globals.css`); HEAD itself is therefore not fully sage. 2026-12-12 ministry name standardised to Ministry of Environment, Climate and Wildlife (7002167).

### Tests
2026-10-09 onwards unit tests added alongside features (nameplate, planner, exam, rate-limit, route-access, etc.). 2026-12-11 Playwright suite (14 tests) and an `e2e` CI job (0db0978). Now 139 vitest files (1005 tests) and 8 Playwright spec files (22 tests); new specs: national-certificate (3), supplier-compliance-review (2), and three more registry tests. Details in section 10.

### Removed features
- Cylinder Registry, Import/Export Permits, Reclamation and Recycling: pages, API routes, nav entries, public `/verify-permit` page removed on 2026-10-26 (f15a8d5). Database tables and schema were kept so old records remain.
- Pesepay payment surface and `PAYMENTS.md` removed; Groq replaced by DeepSeek for sizing advice (6b1ca96, 2026-10-28). Payments are intentionally absent (UNFIXED01.md).
- Hard-coded exam banks (b1dc57f); `POST /api/exam-submissions` retired (410).
- Admin lecturers page, field-scheduling and certification-engine page stubs, `.bak` files, dead schemas (6b1ca96).
- `railway.toml` (4da47d3); login-page signup link (4d56bcf); hero-slide buttons on the verification portal (6dd7c0f).
- Technician Skills hidden from sign-up and filters (65d242f, 800b866) but the column and code remain.
- Voice assistant, Gemini, Emergency Mode (page now a redirect to `/safety-center`), the WhatGas page (now a redirect to `/refrigerants`), the Risk Engine, the AI sizing advice and the offline emergency scripts: removed 2026-12-14 to 16 (1a32cba, 1b06a56). `GEMINI_API_KEY` is no longer read. `geist` and `@google/genai` remain in `package.json` but nothing imports them.
- HONOR Sans font removed (c05b68d / 1a32cba); training fee removed from the type and UI (the database column remains).

---

## 13. Known limitations and technical debt

### 13.1 TODO / FIXME / HACK / XXX comments
`grep -rnE "TODO|FIXME|HACK|XXX"` over app, lib, components, db, scripts, services: one hit, app/verify-coc/page.tsx:88, which is the placeholder text "COC-XXXXXXXX" (not a code marker). No real TODO comments exist; limitations are tracked in UNFIXED01.md instead.

### 13.2 Verified bugs and shortcuts

1. `change-password` allows only technician, trainer, lecturer, vendor, org_admin and student (app/api/auth/change-password/route.ts; re-verified 2026-12-17). Roles `contractor` and `nou_officer` get 403 and cannot change their own password in-app (they can use the forgot-password flow).
2. Invite tokens are stored in plain text (`invites.token`); reset and verification tokens are hashed.
3. Session has a 15-minute sliding window with no absolute maximum age; renewal depends on the client polling `/api/auth/session`.
4. `proxy.ts` trusts an unverified cookie for page redirects. The API enforces properly, so impact is limited to which pages render before API calls fail.
5. Login failure counter: fixed. `checkRateLimit(failureKey, ...)` in `invalidCredentials` and `resetRateLimit` after a successful login were not awaited after the rate limiter became async; both are now awaited (app/api/auth/login/route.ts:73,107). Committed in 27057dc (2026-12-12); it was uncommitted when 2026-12-11 was documented.
6. `GET /api/refrigerants/[id]` does not allow `nou_officer` (its `ALL_ROLES` list is technician, contractor, trainer, lecturer, vendor, org_admin, student; re-verified 2026-12-17), although the `/refrigerants/[id]` page is open to that role and `GET /api/refrigerants` allows it, so a NOU officer opening a refrigerant detail page gets an access error (app/api/refrigerants/[id]/route.ts).
7. Rate limit fails open and falls back to per-process memory (several instances give each its own counters).
8. No CSRF token or Origin check (see 9.2).
9. `evidence_images` in `coc_requests` still stores base64 images and keys (jsonb); copied from the linked installation's `imageKeys` and `images` (app/api/coc-requests/route.ts:117). Applicant and technician documents are `bytea` in Postgres; legacy field/installation images remain base64 until the backfill script is run (`scripts/migrate-field-images-to-r2.ts`, not yet run against a real bucket per UNFIXED01.md).
10. `registration_applications.details` and `survey_data` are untyped JSON.
11. `@neondatabase/serverless` remains in package.json; the app uses `pg` (`db/client.ts`), and the only import found is in `db/seed.ts` (`neon`). `geist` and `@google/genai` are also still listed but nothing imports them (grep of app, lib, components, db, services, scripts found no import).
12. Exports (PDF/CSV) are generated client-side from all fetched rows, so large registries load in full (commit 0db0978 says exports still fetch all rows).
13. Technician hard delete has no cascade or soft delete (see 9.11).
14. Vendor ledger attestations ("reported to NOU", "shared with client") are self-reported without counter-signature (UNFIXED01.md).

### 13.3 Still-open items from UNFIXED01.md (cross-checked)

| UNFIXED01 item | Status in code |
|---|---|
| "Exams incomplete, certifications page Start Exam is a local simulation, no student exam UI" | OUTDATED: exams are now server-marked with trainer-authored questions and a learner exam panel (commit b1dc57f, 2026-10-13, `/api/courses/[id]/exam`); old submission endpoint is retired. The document header date (2026-10-28) is after this commit, so that item appears stale. A grep for "Start Exam" found no match. |
| R2 backfill for field images must be run; not exercised against a real bucket; `coc_requests.evidence_images` still base64 | Open (verified, scripts present, base64 still in coc code) |
| R2 course-material upload never exercised end to end | Open (cannot be verified from code) |
| Vendor ledger attestations self-reported | Open |
| Gemini Live (realtime voice) not started | MOOT: the voice assistant and Gemini were removed in 1b06a56 |
| E2E is a smoke suite only | Open: 22 tests in 8 specs (section 10.3); no browser tests for admin user editing, courses, field toolkit, other sign-up paths |
| Rate limiting in-memory unless Upstash configured; Redis only tested with mock | Open (verified in 9.4) |
| No APM or error tracking | Open (no Sentry-like dependency) |
| Resend real invite delivery not confirmed; DEEPSEEK_API_KEY needed only for the nameplate OCR cross-check (sizing advice no longer exists); cron needs `APP_URL` and `CRON_SECRET` | Operational, cannot be verified from code |

### 13.4 Missing tests
- API route handlers (45 top-level groups, 160 route files under app/api) mostly have no behavioural tests. Route tests now exist for: `admin/applications/resend-confirmation`, `coc-requests/[id]/approve`, `public/certificates`, `public/technicians` (route and directory), `student-applications` (route and approve), `technicians/[id]/send-certificate`, and `courses/course-validation`. Beyond these only the static `api-auth-coverage.test.ts` and the 22 e2e tests touch handlers.
- No test files for: lib/server/auth.ts and auth-edge.ts (session signing/verification), password.ts, password-reset.ts, audit.ts, provision-user.ts, notifications.ts, rewards.ts, supplier-access.ts, r2.ts, lib/refrigerantIntelligence.ts, PDF builders (checklist-pdf, gas-log-pdf, sizing-report-pdf), offline-queue.ts, gas-log-queue.ts. `lib/server/public-technician.ts` and `lib/sizing-calculations.ts` now have tests.
- No component or UI tests (6 `.test.ts` files under components, testing plain functions). Vitest ignores `.tsx` tests by config.
- No load or performance tests.

### 13.5 Performance risks
- `MAX_LIST_ROWS = 5000` caps list endpoints (20 files import list-limits); beyond that results are truncated and the client is told only by an `X-Result-Truncated` header. Most pages load whole lists (comment in list-limits.ts), only the technician registry and four application lists are paged.
- Base64 images in `coc_requests.evidence_images` and legacy `field_image_records.image_data_url` / installation images (up to about 1.2 MB each) bloat the database and responses.
- Documents as `bytea` in Postgres.
- In-process rate limiting does not scale across replicas without Upstash.
- Client-side PDF generation of large data sets (registry report loads all rows).
- DB pool `max: 10`, statement timeout 30 s.
- CSP allows `'unsafe-inline'` scripts, so XSS mitigation relies on React escaping (dompurify is a dependency; its use in lib/rich-text.ts was not verified); no `dangerouslySetInnerHTML` found in app/components.

### 13.6 ESLint warnings (71, 0 errors; `npx eslint .` on 2026-12-17)

| Rule | Count |
|---|---|
| @typescript-eslint/no-unused-vars | 37 |
| react-hooks/set-state-in-effect | 16 |
| @next/next/no-img-element | 8 |
| react-hooks/purity | 3 |
| react-hooks/exhaustive-deps | 3 |
| @next/next/no-location-assign-relative-destination | 2 |
| import/no-anonymous-default-export (tailwind.config.js) | 1 |
| unattributed (no rule id) | 1 |

The previous run (2026-12-11) reported 75 warnings, including 6 `react-hooks/preserve-manual-memoization`, which no longer appear.

### 13.7 Barriers to another country adopting the platform
- Zimbabwe and HEVACRAZ are hard-coded throughout: about 112 source files mention Zimbabwe, Harare, Bulawayo, HEVACRAZ, "+263" or similar (counted occurrences across app/lib/components/constants/db/types: HEVACRAZ 244, Zimbabwe 86, Harare 80, Bulawayo 31, +263 31). Provinces and districts, region lists, phone formats and the dashboard province count are Zimbabwe-specific (commits c41bd45, a9eaad5). Registration number and membership number generators, certificate and COC wording, legal pages, contact details, fonts and logo are HEVACRAZ branding; no tenant or theme configuration layer was found (NOT FOUND).
- The "NOU" (National Ozone Unit) workflow, supplier quotas and reporting text are modelled on Zimbabwe/UNEP; a country with a different ozone-unit process would need role and workflow changes.
- Language: `lib/i18n.tsx` holds a dictionary with `en` and `fr` containing only 5 keys (language, offline protocols, scan nameplate, image annotation, CertifyZim label; the emergency-mode key was removed); all other UI text is hard-coded English. Effectively single-language.
- Currency and payments: no payment or currency handling (intentionally removed).
- Hosting and services assumed: Postgres, Cloudflare R2, Resend email, Upstash (optional), the DeepSeek API (nameplate OCR cross-check only), GitHub Actions cron; the commits mention Dokploy hosting. These are env-configured but have no abstraction layer for alternatives.
- Reference data (WhatGas refrigerant catalogue) syncs from an external WhatGas service; national refrigerant rules (ODP/GWP thresholds, charging limits) are in code.
- Seeded demo and e2e accounts exist in `db/seed.ts` and `e2e/users.ts`; production seeding practice not documented in code (UNCLEAR).

## 14. Phase II readiness

Status key: Exists / Partly done / Missing. Evidence is from code read in this session; "UNCLEAR" is used where code alone cannot answer.

| Item | Status | Evidence (files) | Gap |
|---|---|---|---|
| Registry: national hosting handover | Partly done | Standard Next.js app (`package.json`: `next` ^16.5.1, installed 16.5.1), `nixpacks.toml` (Node 22, `npm ci`, `npm run build`, `npm run start`), `vercel.json` (framework only), env-driven config with startup check `lib/server/env-check.ts:1-23` (DATABASE_URL, SESSION_SECRET, RESEND_API_KEY, R2_* x4, NEXT_PUBLIC_SITE_URL required), `NEXT_PUBLIC_SITE_URL` overrides the domain (`lib/site-url.ts:6`), Postgres via drizzle (`db/`, `drizzle.config.ts`, migrations in `db/migrations`, runner `scripts/migrate.mjs`) | No handover runbook, backup/restore, or data-export-for-migration script found in code. Hard dependencies on third-party services to rehost: Cloudflare R2 object storage, Resend email, optional Upstash Redis, optional DeepSeek key (nameplate OCR cross-check only). Default fallback domain and many emails are hard-coded (see section 15). |
| Registry: data protection protocol | Partly done | Privacy notice `app/(marketing)/privacy/page.tsx` (cites Zimbabwe Cyber and Data Protection Act 2021, Chapter 12:07, rights, a HEVACRAZ compliance contact address), terms page, `db/schema/audit.ts` and `lib/server/audit.ts` (audit log), `public-technician.ts` strips contact and national ID from public search, role-gated APIs, rate-limited public lookups (`publicLookupLimit`) | The notice itself says the legal entity, address and retention schedule must still be confirmed (`privacy/page.tsx:13,67`). No automated retention/deletion job, no data-subject request workflow, no data processing register found in code. Technician CSV export includes National ID and contact (`technician-registry/manage/page.tsx:187`). |
| Registry: optional installation record form | Exists | `db/schema/installations.ts:18-47`, `app/api/installations/route.ts` and `[id]`, `components/field-toolkit/InstallationsTab.tsx`, checklist snapshot schema `lib/server/installation-checklist.ts`, evidence photos to R2 (`lib/server/field-image-storage.ts`), offline-safe client ref (`lib/offline-record.ts`), CoC link fields (`cocRequested`, `cocApproved`) | Fields are free-text (`jobDetails`, `floorSpace`); no structured system type/charge/serial fields on the installation row itself (those sit in equipment records and gas logs, `lib/equipment-record.ts`). "Optional" nature is by design (technician initiated), not a configurable setting. |
| Registry: NOU export | Partly done | `nou_officer` role (`lib/roles.ts:17`), `components/NouDashboard.tsx` at `/nou-dashboard`, NOU officers can read gas logs and the supplier ledger (`app/api/gas-logs/route.ts:162`, `supplier-ledger/route.ts:51`), vendor ledger PDF export (`components/VendorReportingPanel.tsx:252-292`), admin summary CSV (`app/(app)/admin/reporting/page.tsx:262-304`), registry CSV (`technician-registry/manage/page.tsx:177-196`), gas-log PDF (`lib/gas-log-pdf.ts`) | No dedicated NOU-format export or scheduled submission was found. The NouDashboard component does not appear to have CSV/PDF export (grep of `components/NouDashboard.tsx` found none). The admin CSV is aggregate counts only. |
| Registry: public directory | Exists (filter-based directory plus search) | `app/api/public/technicians/route.ts` with three modes: `registration` (exact normalised number), `name` (name or word prefix, at most 5 results, 15 requests per minute) and `directory` (filters sector, sub-sector, service, province, district; paged; active and in-date technicians only; 60 requests per minute); `app/verify-technician/page.tsx`, `lib/server/public-technician.ts` (public fields only; no national ID, phone or email); failed-lookup limiter (10 per 10 minutes) | The directory is filter-first and shows no contact details by design. Whether it lists every technician or only some depends on `status` and expiry rules in the route (read `directory()` before relying on it). No free-text browse of the whole registry (a wildcard search is tested to list nothing). |
| Registry: links to certification | Exists | Trainer/course certificates: `app/api/public/certificates/route.ts` (exact certificate number, optional token; without a token no token or share link is returned), `lib/certificates.ts`. National Certificate and ID card: `lib/national-certificate.ts`, `lib/server/national-certificates.ts`, `db/schema/national-certificates.ts`, routes under `app/api/technicians/[id]/national-certificate` and `app/api/national-certificates/[id]/revoke` (QR carries a 256-bit token; reissue supersedes, revoke records a reason; migration 0049). CoC: `app/api/public/coc-requests/route.ts` and `app/verify-coc/page.tsx`. Shared result view `components/verify/VerificationResult.tsx`, status wording in `lib/verification-status.ts`. | Course certificates use the stored `expires_at`, falling back to issue date + 2 years (`storedCertificateExpiry` in `lib/certificates.ts`). Issuing body is hard-coded as 'HEVACRAZ'. National certificate expiry follows the holder's registration expiry (per the issue test in `lib/server/national-certificates.test.ts`; the exact rule is in `lib/server/national-certificates.ts`). |
| Toolkit: charge limit checks for flammable refrigerants (R290, R600a, R744, A2L blends) | Missing | See 7.6. No calculation or LFL data anywhere. Only warnings (`lib/equipment-selection.ts:156-157`), a planner checklist gate for flammable classes (`components/job-planner/PlanJobFlow.tsx:150`, `lib/planner-lifecycle.ts`, recomputed in `app/api/planner-jobs/route.ts:121`), and a tick item (`components/field-toolkit/checklists.ts:34`) | Per refrigerant: R-290 has class A3 in the hard-coded reference but no LFL; R-600a is absent from `REFRIGERANT_REFERENCE`, `SELECTABLE_REFRIGERANTS` and the planner class list (only A1/A2L/A3 classes, no per-gas list); R-744 is in `REFRIGERANT_REFERENCE` (A1, GWP 1) and P-T curves but not selectable in equipment selection; A2L blends (R-454B, R-452B etc.) are absent from hard-coded data and depend on the WhatGas feed (content UNCLEAR). Needs: LFL/ATEL per gas, room volume/area/height inputs, a formula, and a verdict output. |
| Toolkit: energy performance estimates | Partly done | `lib/equipment-selection.ts:174-180`: estimated compressor electrical kW and COP at an assumed 0.70 total isentropic efficiency, for 5 refrigerants; shown on the Result step (`components/sizing/steps/SummaryStep.tsx` via `EquipmentSelectionPanel`); whether it is included in the PDF was not checked: UNCLEAR | No seasonal metric (SEER/SCOP), no annual energy or running-cost estimate, no part-load or Zimbabwe climate bin analysis. COP is a single design point. |
| Toolkit: mobile friendly version (PWA, responsive) | Exists (PWA scope limited) | `public/manifest.webmanifest` (name and short name "HEVACRAZ"), `public/sw.js` (v6; saves visited `/field-toolkit`, `/safety-center`, `/sizing-tool`, `/whatgas` and `/resources`, pre-caches `/offline.html` and the manifest, never caches `/api`), offline queue `lib/offline-queue.ts`, `lib/gas-log-queue.ts`, `lib/offline-record.ts`, `components/field-toolkit/WaitingToSync.tsx`, `useOnlineStatus.ts`, Tailwind responsive classes, OCR assets copied for offline (`scripts/copy-ocr-assets.mjs`, `public/ocr`) | `/sizing-tool` is now in `SAVED_PAGES`, but whether a first offline load works was not tested; there is no install-prompt code reviewed (UNCLEAR). No native mobile app. No device test results in repo. |
| Toolkit: modules for new refrigerants (how added) | Partly done | Three separate places: (a) DB table `refrigerants` synced from UNEP WhatGas by `lib/whatgas/sync.ts`, cron `app/api/cron/whatgas-sync`, auto-sync `lib/whatgas/auto-sync.ts`; (b) hard-coded TypeScript constants `constants/refrigerants.ts` (4 gases) and the NIST saturation tables in `lib/pt-data.ts` (4 gases); the refrigerants table was also enriched from the UNEP Gas Card feed by `scripts/import-gascard.ts` (migration 0056); (c) hard-coded thermodynamic models in `lib/equipment-selection.ts:23-29` (5 gases) | Adding a refrigerant to the sizing tool needs a code change in up to three files and a deploy; no admin UI or DB table for thermodynamic parameters. A gas added through WhatGas gets a safety class and GWP in the lookup but not P-T curves or equipment selection. The three lists are not the same set (R-744 and R-22 in (b); R-134a and R-404A only in (c)). |
| Toolkit: adaptation guides (docs, i18n) | Partly done | Root docs exist: `README.md`, `README_REGISTRY.md`, `DATA_FLOWS.md`, `SYSTEMS_CAPABILITIES.md`, `SITE_BLUEPRINT.md`, `docs/role-dashboard-fact-sheets/` (per-role fact sheets). i18n: `lib/i18n.tsx` provides en and fr but with only 5 keys (`language, offlineProtocols, scanNameplate, imageAnnotation, certifyZim`); the emergency safety scripts (`public/emergency-safety`) and the voice assistant were removed | No country adaptation guide found in code or docs listing (the older markdown files were not read, per the brief). Almost all UI text is hard-coded English in components, so translation needs wide edits. |

## 15. Replication notes

What another country would need to change. Counts are from `grep -rI` over `app components lib constants services types db utils scripts e2e` for `.ts/.tsx/.mjs` unless noted (a line count is lines matching; a file count is files containing a match).

| Area | What to change | Where (files / places) |
|---|---|---|
| Language | Only English and French exist (`AppLanguage = 'en' \| 'fr'`, `types/index.ts:4`). The dictionary has 5 keys (`lib/i18n.tsx`); language persisted in `localStorage` key `coolpro_language` (`i18n.tsx:46`). Most copy is inline English in components, so full localisation means touching most `.tsx` files. Dates are formatted with locale `en-GB` (`lib/pdf-brand.ts`, `lib/format-date.ts`); the earlier `en-ZW` locale is no longer used in those files (re-grep other files before relying on this). | `lib/i18n.tsx`, `types/index.ts:4` |
| Branding | Organisation name HEVACRAZ: 246 matching lines in 91 files. Logos: `public/logos/hevacraz-logo.jpeg`, `public/logos/ministry-of-environment.jpeg`, `public/icons/hevacraz-icon-192.png`, `hevacraz-icon-512.png`, `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico`, `public/images/hero`. PDF branding colours and furniture: `lib/pdf-brand.ts` (BRAND palette, `LOGO_PATH = '/logos/hevacraz-logo.jpeg'`), sizing report in `lib/sizing-report-pdf.ts` (title "HEVACRAZ Sizing Report", footer "HEVACRAZ Sizing Toolkit"), national certificate PDF in `lib/server/national-certificate-pdf.ts`, `lib/gas-log-pdf.ts`, `lib/checklist-pdf.ts`. PWA name `public/manifest.webmanifest` ("HEVACRAZ"). Fonts: Public Sans and JetBrains Mono self-hosted in `app/fonts`. Email layout `lib/server/email-layout.ts`. Internal identifier prefix "coolpro" (70 lines, 24 files): session cookie `coolpro_session`, localStorage keys, demo email `trainer@coolpro.demo` (`app/api/...`) - not user-facing but would need a rename for a clean fork. |
| NOU (national ozone unit) naming | "NOU" appears in 177 lines across 55 files, including the role `nou_officer` (`lib/roles.ts`, DB enum in `db/schema/users.ts`), route `/nou-dashboard`, the supplier reorder stage names `pending_nou`, `nou-approve`, `nou-reject`, ledger fields `reportedToNou`, `GasLog` text, refrigerant flag `nouApproved` (`constants/refrigerants.ts`, `types/index.ts:434`). Renaming the stage or role needs a database enum migration, not only a text change. |
| Country name | "Zimbabw*" appears in 93 lines across 35 files (UI copy, privacy and terms pages, ZIMCHE issuing body list, `en-ZW` locale, `ZIMBABWE_PROVINCES`). |
| Qualification types and training bodies | `constants/registry.ts`: `TECHNICIAN_SPECIALIZATIONS` (12 RAC sub-sectors) and `CERTIFICATION_ISSUING_BODIES` (ZIMCHE, National Employment Councils, VTCs, Polytechnics, Technical Colleges, Industry Associations, International Certifying Bodies). Technician skills `lib/technician-skills.ts` (hidden on sign-up per commit history; `SHOW_TECHNICIAN_SKILLS` flag). Contractor trades, services, years, team sizes in `lib/registration-options.ts`. Exam pass mark is per course (`passMark` on course draft, `lib/course-readiness.ts`). Course certificates use a stored `expires_at` with a 2-year fallback from the issue date (`lib/certificates.ts`, `certificateExpiry`); national certificates expire with the holder's registration (`lib/server/national-certificates.ts`). Registration numbers use the prefix `ZIM/TECH/<year>/<seq>` and `ZIM/SUP/<year>/<seq>` (`lib/server/registration-number.ts:8,39`). |
| Refrigerant lists | (1) UNEP WhatGas sync into `refrigerants` table (country-neutral, `lib/whatgas/*`); (2) `constants/refrigerants.ts` (R-290, R-32, R-744, R-22) and the NIST P-T tables in `lib/pt-data.ts`; (2b) Gas Card columns on the refrigerants table (`scripts/import-gascard.ts`); (3) `FLUIDS` in `lib/equipment-selection.ts:23-29`; (4) refrigerant lists typed into forms and seed data (`db/seed.ts` examples); (5) `nouApproved` flag per gas is hard-coded true/false for Zimbabwe (`constants/refrigerants.ts`). Controlled-substance filters (Kigali, Montreal) come from WhatGas fields. |
| Climate data / design temperatures | There IS now a climate table: `lib/zimbabwe-climate.ts` (10 Zimbabwe towns with province, altitude, low/mid/high outdoor temperatures, humidity and cited sources; design high is ASHRAE 0.4% for Harare and Masvingo and an estimate, hottest-month mean maximum + 4 C, for the rest; pressure from altitude). Defaults for a new job are in `lib/sizing-defaults.ts` (35 C / 50 % RH / 86 kPa). Another country needs a new table in the same shape and new `PROVINCES` entries; the validation range for site pressure (60 to 110 kPa) and temperature (-20 to 55 C) is in `lib/sizing-validation.ts`. |
| Regulations (charge limits, NOU quota rules) | Charge limits: nothing to change because none are implemented (section 7.6). Supplier quota: annual quota set per supplier by an admin (`lib/supplier-quota.ts`, `NEAR_LIMIT_PERCENT = 85`, calendar year UTC, `MAX_QUOTA_KG = 10_000_000`); ledger and reorder limits in `lib/server/ledger-validation.ts` and `lib/server/reorder-validation.ts`; two-stage reorder approval (HEVACRAZ then NOU) in `app/api/supplier-reorders/[id]/*`. Reward points and catalogue in `lib/server/rewards.ts` and `constants/rewards.ts`. Legal citations: Zimbabwe Cyber and Data Protection Act in `app/(marketing)/privacy/page.tsx:74,88`; governing law in `app/(marketing)/terms/page.tsx:94`. |
| Currencies | Currency is hard-coded as USD: ledger columns `unitPriceUsd`, `totalValueUsd` (`db/schema/supplier-ops.ts`), `MAX_UNIT_PRICE_USD` (`lib/server/ledger-validation.ts:8`), `currency: 'USD'` (`components/VendorReportingPanel.tsx:49`), "Unit price (USD)" label (`:434`), the training session `fee_usd` column (kept for history; the API writes '0' in `app/api/training-sessions/route.ts:81` and the field is no longer in the TypeScript type or UI), membership fees (check `db/schema/memberships.ts`, not verified). "USD" appears in 6 lines in 4 files plus the column and property names `*Usd`. No ZWL or ZiG found (0 matches). Changing the currency means a DB column rename or a new currency field, not just a label. |
| Provinces and districts | `constants/registry.ts:3-55` `ZIMBABWE_PROVINCES` (10 provinces, 5 districts each; note the list includes "Bulawayo" as a district of Matabeleland North, line ~28-30, which may be a data quirk). It is imported in at least 10 files (admin applicants, memberships, registry add/manage pages, dashboard, certifications, technician join page, supplier and contractor add pages). `lib/registration-options.ts` holds trades and team-size lists, not provinces (the brief named this file; the provinces are in `constants/registry.ts`). Free-text `region`, `province`, `district` columns in DB are plain text, so no migration is needed for new names. |
| Phone and ID formats | Phone: only checks at least 7 digits after stripping non-digits (`lib/server/registration-validation.ts:71-72`); no country code or national pattern. National ID: stored as text (`nationalId` on technicians); no Zimbabwe-specific pattern validator was found in `registration-validation.ts` (grep for ID regex returned nothing). Email: generic `EMAIL_RE` (`registration-validation.ts:64`). |
| Email domains and addresses | `@hevacraz.co.zw` addresses (info, compliance, support) appear in 20 lines across 10 files: `app/(marketing)/contact/page.tsx`, `privacy/page.tsx`, `terms/page.tsx`, `about/page.tsx`, `components/marketing/SiteFooter.tsx`, `LegalPage.tsx`, `components/dashboard/DashboardPanels.tsx`, `lib/server/email-layout.ts:82`, and tests. Email sending uses Resend (`RESEND_API_KEY`); sender and reply-to are set in `lib/server/email.ts` (the reply-to address is asserted in `lib/server/email.test.ts:48`). |
| Site URL | `lib/site-url.ts:6`: `process.env.NEXT_PUBLIC_SITE_URL ?? 'https://zimhvacregistry.org'`. The literal domain `zimhvacregistry.org` also appears in 11 lines across 5 files (for example `lib/applicant-login-message.ts:25` and test files), so set the env var and edit those strings. |
| Other deployment settings | Required env list in `lib/server/env-check.ts:2-11`; R2 bucket config for course materials and field images (`lib/server/r2.ts`); cron routes need `CRON_SECRET`; `proxy.ts` is the edge auth/route proxy (not read in detail). |

## 16. Demo checklist

### 16.1 Prerequisites and setup (local)

1. Node (checked: v24.22.1 on this machine; `engines` field NOT FOUND in `package.json`) and a local PostgreSQL server.
2. `npm install` (keep optional dependencies; do not use `--omit=optional`; the repo history has a commit "Install optional native build dependencies"). `prebuild` copies OCR assets via `scripts/copy-ocr-assets.mjs`; `npm run ocr:assets` runs it manually (needed for the Scan tab in `/field-toolkit`; UNCLEAR whether `next dev` needs it run first).
3. Create an empty database, e.g. `createdb coolpro_demo`.
4. Create `.env.local` from `.env.example` with at least:
   - `DATABASE_URL=postgres://<user>@localhost:5432/coolpro_demo` (hostname must be `localhost`, `127.0.0.1`, `::1` or `postgres` for the e2e seed to run)
   - `SESSION_SECRET=` any long random string (generate with `openssl rand -base64 32`); sign-in will not work without it
   - `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
   - Everything else optional: no `RESEND_API_KEY` means emails are not sent (admin invites show a copy-link fallback); no `DEEPSEEK_API_KEY` disables only the nameplate OCR cross-check (there is no voice assistant and no AI sizing advice any more); no R2 keys disables course attachment/image storage.
5. Apply schema: `node scripts/migrate.mjs` (uses node-postgres; reads `DATABASE_URL` from the environment, not from `.env.local`, so export it or prefix the command).
6. Seed data. Two scripts exist:
   - `npm run db:seed` (`db/seed.ts`): imports `@neondatabase/serverless` + `drizzle-orm/neon-http`. That driver talks HTTP to a Neon endpoint, so it is expected NOT to work against a plain local Postgres (not run here). Use it only with a Neon database. It requires `ALLOW_SEED_TRUNCATE=true` and TRUNCATEs core tables. It loads richer data (see 16.3).
   - `npm run test:e2e:seed` (`e2e/seed.ts`): uses node-postgres, works with a plain local Postgres. It refuses non-local hosts, TRUNCATEs every public table, and defaults to `postgres://postgres@localhost:5544/coolpro_e2e` if `DATABASE_URL` is unset. This is the recommended seed for a local demo.
7. Optional course seed: `npm run db:seed:courses` (`scripts/seed-free-courses.ts`, uses the app's pg client, so it works locally). It needs an existing lecturer or trainer (or `COURSE_AUTHOR_EMAIL`), is idempotent by title, and inserts 4 courses with status `pending_nou`, so they must be approved at `/learn/approvals` (as org_admin) before learners see them. Run it after the seed (the e2e seed creates a trainer).
8. `npm run dev`, open `http://localhost:3000`.

Demo login quick panel: the `ENABLE_DEMO_LOGIN` flag exists in `.env.example`; in code it is read only in `next.config.ts` (bridged to `NEXT_PUBLIC_ENABLE_DEMO_LOGIN`), and where the login page consumes the public flag was not traced (see 6.11). Do not rely on it; sign in with email and password.

### 16.2 Test accounts (fake addresses only; passwords are NOT listed)

From `e2e/seed.ts` / `e2e/users.ts` (recommended seed). Password: see `e2e/users.ts` (deliberately not copied into this document).

| Role | Name | Login |
|---|---|---|
| technician | Tendai Moyo | tech@e2e.test |
| org_admin | Admin Anesu | admin@e2e.test |
| nou_officer | Officer Nyasha | nou@e2e.test |
| trainer | Trainer Tariro | trainer@e2e.test |
| vendor | Vendor Farai | vendor@e2e.test |

From `db/seed.ts` (Neon only). Password: see `db/seed.ts`.

| Role | Name | Login |
|---|---|---|
| technician | Demo Technician | tech@coolpro.demo |
| trainer | Demo Trainer | trainer@coolpro.demo |
| vendor | Demo Vendor | vendor@coolpro.demo |
| org_admin | Demo Org Admin | org@coolpro.demo |
| nou_officer | Demo NOU Officer | nou@coolpro.demo |
| lecturer | Demo Lecturer | lecturer@coolpro.demo |

### 16.3 Sample data loaded

`e2e/seed.ts`: 5 users above; two supplier compliance requests (for 2026-10 and 2026-11, from the vendor) for the admin review spec; one issued trainer certificate ("Revocation Course") for the revocation spec; 4 active registry technicians (Tendai Moyo ZIM/TECH/2026/001, Chiedza Ncube /002, Brighton Sibanda /003, Rudo Chikwanha /004; Harare, Commercial Refrigeration, expiry one year ahead); 1 finished installation "Mbare Cold Storage" (cold room, checklist fully ticked; the seed sets no `sector`, no refrigerant and no photos on the installation row, and since 608cff7 `isCocEligible` treats an unset sector as not eligible, so the COC step in 16.4 and `e2e/coc.spec.ts` may be refused by the server unless the sector and details are supplied some other way; the spec was not run, so UNCLEAR); 1 vendor reorder "Cold Chain Supplies", R-290, 25 kg, status `pending_hevacraz`. No courses, rewards, applications or events are loaded; UNCLEAR whether the rewards page shows any data with this seed.

`db/seed.ts` inserts (from code): users, technicians (with certificates), courses, exam submissions, supplier reorders, technician verifications, supplier applications, supplier compliance applications, supplier ledger, planner jobs, equipment records, trainer certificate requests.

`scripts/seed-free-courses.ts`: 4 courses: Refrigerated Facility Load Estimation; Refrigeration Equipment and Line Sizing; Refrigerant Safety and Classification; Zimbabwe Refrigerant Compliance and F-Gas Handling (modules plus exam questions, status `pending_nou`).

### 16.4 Suggested 15-minute demo order (using the e2e seed)

Have one normal window plus a private window so two roles can stay signed in.

1. (1 min) Public verification: open `/verify-technician` (no sign-in). Enter registration number `ZIM/TECH/2026/001` and show the verified result. Mention `/verify-coc` for certificates (used in step 6).
2. (1 min) Registry search: sign in as the trainer (`trainer@e2e.test`), open `/technician-registry`, search "Moyo", filter by province, open a record (`/technician-registry/[id]`). Note export on `/technician-registry/manage`.
3. (2 min) Technician sign-up: signed out, open `/join` then `/join/technician`, fill and submit the application. Show the "submitted" notice (approval is required before an account exists).
4. (2 min) Admin approvals: sign in as `admin@e2e.test`, open `/admin/applications`, open the new application in the review drawer. Technician and contractor applications now need a HEVACRAZ recommendation first and a NOU officer's final approval after it (`nou@e2e.test`, `/nou/applications`); a reason is required to return or reject. Show `/admin/audit-trail` and `/admin/invites`. (Approval email will not send without `RESEND_API_KEY`.)
5. (2 min) Technician dashboard: sign in as `tech@e2e.test`, open `/dashboard`, show stat cards, then `/rewards`.
6. (3 min) Field toolkit and sizing: `/field-toolkit` (Scan, Checklist, Installations, Gas register, Photo notes tabs), `/sizing-tool` (pick a province and town, enter a cold-room case, review the result and download the PDF; there is no AI advice step any more), `/field-operations` (Planner/Jobs tabs).
7. (3 min) COC flow: as technician go to `/jobs/request-coc`, pick the Mbare Cold Storage installation, click "Submit for Verification" ("Request Submitted!" shows). Switch to admin, `/admin/coc-requests`, click "Approve". Back as technician on `/jobs/request-coc`, click "PDF" on the row to get the certificate with code/QR. Open `/verify-coc` signed out, enter the code, click "Verify".
8. (1 min) Training: as technician open `/learn` (empty unless courses were seeded; if you ran `npm run db:seed:courses`, approve them first as admin at `/learn/approvals`, then open a course at `/learn/[id]`). As trainer show `/learn/manage`.
9. (2 min) Supplier reorder and NOU: sign in as `admin@e2e.test`, `/suppliers/approvals`, find the R-290 25 kg request from "Cold Chain Supplies", click "Approve and send to NOU", confirm with "Approve and send". Sign in as `nou@e2e.test`, `/suppliers/approvals`, click "Approve" then "Give final approval". Open `/nou-dashboard` to show the approved reorders by gas. (Optionally show the vendor side as `vendor@e2e.test`: `/suppliers/reorder`, `/suppliers/verify-buyer`.)

Also available to show if time allows: `/refrigerants` (`/whatgas` is now a redirect to it), the national certificate and ID card on a technician record, `/safety-center`, `/health-safety`, `/admin/refrigerant-analytics`, `/admin/reporting`.

Caveats: step 3 depends on the sign-up forms accepting test data (not exercised here; `e2e/join-technician.spec.ts` covers it). Reward data for step 5 is UNCLEAR with the e2e seed. The step sequences for 7 and 9 mirror `e2e/coc.spec.ts` and `e2e/reorder-approval.spec.ts`.

## Appendix: files read and commands run

Grouped by the sections they support. Header facts came from `git log -1`, `git log -20` and `package.json`.

### Update of 2026-12-17 (0db0978 to 1b06a56)

- Commands: `git log --oneline 0db0978..HEAD`, `git log --since=2026-07-23 --oneline | wc -l`, `git diff --stat 0db0978..HEAD` and `git diff 0db0978 --name-status` for test files, `git show -s --format=%B` for each of the ten new commits, `find app/api -name route.ts`, `find app -name page.tsx`, `ls db/migrations`, `grep` of `process.env.*`, imports (geist, @google/genai, @neondatabase/serverless), `requireRole` coverage and colour values, `npx vitest run`, `npx tsc --noEmit`, `npx eslint .`, and a count of `test(` blocks per e2e spec. Playwright was not run.
- Files read for the new content: package.json, db/schema/national-certificates.ts and the other schema files changed since 0db0978, db/migrations/0048 to 0056, lib/national-certificate.ts, lib/server/national-certificates.ts, certificate-token.ts, two-step-review.ts, site-visits.ts, supplier-kyc.ts, lib/coc-eligibility.ts, lib/verification-status.ts, lib/registration-number.ts, lib/server/rate-limit.ts, lib/route-access.ts, components/layout/sidebar-nav.ts, app/api/public/technicians/route.ts, app/api/public/certificates/route.ts, app/api/public/coc-requests/route.ts, lib/sizing-*.ts, lib/zimbabwe-climate.ts, lib/pt-data.ts, lib/refrigeration-field-calcs.ts, components/SizingTool.tsx and components/sizing/**, public/sw.js, public/manifest.webmanifest, lib/i18n.tsx, app/globals.css, e2e/*.spec.ts, e2e/seed.ts, e2e/users.ts (names only, no passwords), .env.example and .env.screens.example (names only), capture_screens.ts (head), scripts/import-gascard.ts (head).
- This update replaced the 0db0978 content in place; sections not touched by the diff were left as written on 2026-12-11.

### Sections 1, 2, 11

- package.json, nixpacks.toml, vercel.json, .env.example (values redacted when read), README.md (sections on migrations, jobs, deployment)
- .github/workflows/ci.yml, cron.yml, health-check.yml
- lib/roles.ts, lib/route-access.ts, lib/site-url.ts (grep), lib/server/env-check.ts, lib/server/session-secret.ts, lib/server/auth.ts, lib/server/auth-edge.ts (grep), lib/server/password.ts (grep), lib/server/rate-limit.ts (head)
- types/index.ts, db/schema/users.ts, db/client.ts (head), db/seed.ts (grep), db/migrations listing, scripts/migrate.mjs, scripts/copy-ocr-assets.mjs (head)
- components/layout/sidebar-nav.ts (first 150 lines), instrumentation.ts, next.config.ts (head), app/api/health/route.ts, playwright.config.ts (grep)
- lib/whatgas/client.ts (grep), services/deepseek.ts (grep), services/gemini.ts (grep)
- Commands: ls of repo root/.github/scripts/db/app dirs; grep -rhoE "process\.env\.[A-Z0-9_]+" over app lib db scripts services components utils e2e instrumentation.ts next.config.ts drizzle.config.ts proxy.ts; node -p version lookups for installed packages in node_modules; node -v

### Sections 3, 4

- proxy.ts, instrumentation.ts, vercel.json, drizzle.config.ts, package.json (scripts and dependencies excerpt)
- .github/workflows/cron.yml (ci.yml and health-check.yml not read)
- app/layout.tsx and app/(app)/layout.tsx (grep and first 40 lines), app/api/cron/expiry-reminders/route.ts, app/api/cron/whatgas-sync/route.ts, app/api/field-images/route.ts and app/api/installations/route.ts (grep)
- lib/route-access.ts, lib/server/auth.ts, lib/server/auth-edge.ts (head), lib/server/cron-auth.ts, lib/server/env-check.ts (head), lib/server/rate-limit.ts (head), lib/server/r2.ts (head)
- lib/api.ts (first ~110 lines and grep), lib/auth.tsx (grep), lib/offline-queue.ts, lib/gas-log-queue.ts, lib/offline-record.ts, lib/legacy-local-migration.ts (head), lib/pwa.ts, lib/useOnlineStatus.ts, lib/platformStore.ts (STORAGE_KEYS), lib/whatgas/auto-sync.ts
- components/ServiceWorkerRegistrar.tsx, public/sw.js, public/manifest.webmanifest
- services/gemini.ts, services/deepseek.ts (head), db/client.ts (head), scripts/migrate.mjs (head)
- db/schema/*.ts (all 28 files including index.ts)
- db/migrations/0020 to 0047 .sql (read/excerpted), db/migrations/meta/_journal.json (entry count)
- Commands: directory listings (ls of app, app/api, db, lib, lib/server, components, scripts, public, e2e, etc.), `git log --since=2026-09-11 --name-status -- db/migrations`, `grep -rn "ROW LEVEL SECURITY|CREATE POLICY" db/migrations/*.sql` (no match), grep for pgTable/references/pgEnum in db/schema, python script to list pgEnum values, grep counts of requireRole across app/api

### Section 5

- Command: `find app/api -name 'route.ts' | sort` (141 files)
- File: lib/api-auth-coverage.test.ts (first 80 lines)
- Command: custom python script (scratchpad sum.py) that extracted per-handler exports, requireRole role lists, rate-limit calls, query params, body type annotations and status codes from every app/api/**/route.ts
- Command: grep of the first 50 route files for exports, requireRole, rate limit, status codes
- Files (partly, via grep and sed): app/api/health/route.ts, app/api/cron/whatgas-sync/route.ts, app/api/cron/expiry-reminders/route.ts, app/api/admin/sync/whatgas/route.ts, app/api/voice-assistant/route.ts, app/api/webhooks/resend/route.ts, app/api/sizing-advice/route.ts, app/api/ocr-scans/ai-check/route.ts, app/api/users/[id]/route.ts, app/api/rewards/redemptions/route.ts, app/api/supplier-applications/route.ts, app/api/supplier-compliance-applications/route.ts, and grep samples of field-images, gas-logs, equipment-records, planner-jobs, supplier-reorders, supplier-ledger, technician-verifications, me/profile, exam-submissions/[id]/grade, installations/[id]/images, technicians, admin/action-queue
- Files: lib/server/rate-limit.ts, lib/server/r2.ts (grep), lib/server/email.ts (grep), lib/server/field-image-storage.ts (grep), lib/ocr-engine.ts, lib/whatgas/client.ts, lib/whatgas/auto-sync.ts, services/gemini.ts (partial), services/deepseek.ts (grep), instrumentation.ts, proxy.ts (first 40 lines), .env.example, vercel.json, package.json (grep)
- Commands: grep for `https://` URLs, SDK imports, `process.env.*` usage, `fetch('https://` literals, role-constant definitions, speech API usage

### Sections 6, 16

- app/ listing (find app -name page.tsx, excluding app/api)
- lib/route-access.ts
- lib/signup-config.ts
- lib/technician-skills.ts (via grep)
- proxy.ts (head)
- next.config.ts (via grep)
- .env.example
- package.json (head, grep optional/engines)
- db/client.ts
- db/seed.ts (head, grep sections)
- e2e/seed.ts, e2e/users.ts, e2e/global-setup.ts, playwright.config.ts
- e2e/coc.spec.ts, e2e/reorder-approval.spec.ts (grep)
- scripts/migrate.mjs, scripts/seed-free-courses.ts (head, grep, tail)
- instrumentation.ts (grep)
- lib/auth.tsx (grep), UNFIXED01.md (excerpt)
- Pages: app/(marketing)/join/[role]/page.tsx, app/supplier-register/page.tsx, app/(app)/learn/page.tsx, app/(app)/rewards/page.tsx, plus heading/import greps over all page.tsx files
- components/FieldOperations.tsx, FieldToolkit.tsx, SafetyCenter.tsx, NouDashboard.tsx (grep)
- app/api/exam-submissions/route.ts and invites routes (grep for 410)
- Commands: find, grep -rn for ENABLE_DEMO_LOGIN/DEMO_LOGIN/SHOW_/SELF_SIGNUP_OPEN/redirect, node -v

### Sections 7, 8, 14, 15

- lib/sizing-calculations.ts
- lib/planner-charge.ts
- lib/panel-insulation.ts
- lib/recovery-emissions.ts
- lib/refrigerant-code.ts
- lib/sizing-session.ts
- lib/equipment-selection.ts
- lib/refrigerantIntelligence.ts
- app/api/sizing-advice/route.ts
- app/(app)/sizing-tool/page.tsx
- services/deepseek.ts (lines 1-89)
- components/SizingTool.tsx (lines 25-330, 540-800, 1040-1110, 1455-1475, 2090-2125, plus targeted greps)
- components/EquipmentSelectionPanel.tsx (lines 1-25)
- components/JobPlanner.tsx (lines 95-140, greps)
- components/field-toolkit/checklists.ts (lines 1-30, greps)
- constants/refrigerants.ts
- constants/rewards.ts
- constants/registry.ts
- constants/job-planner.ts (lines 1-30)
- types/index.ts (greps: SizingInputs, JobType, ProcessingMode, RefrigerantDefinition, AppLanguage)
- db/schema/whatgas.ts, db/schema/rewards.ts, db/schema/supplier-ops.ts, db/schema/installations.ts
- lib/server/rewards.ts, lib/server/reward-serializer.ts, lib/server/ledger-validation.ts, lib/server/reorder-validation.ts, lib/server/supplier-access.ts, lib/server/env-check.ts, lib/server/public-technician.ts, lib/server/installation-checklist.ts, lib/server/registration-number.ts (grep)
- lib/supplier-quota.ts, lib/vendor-status.ts, lib/field-worker.ts, lib/i18n.tsx, lib/site-url.ts, lib/pdf-brand.ts, lib/signup-config.ts, lib/registration-options.ts, lib/pwa.ts
- app/api/rewards/redemptions/route.ts, app/api/rewards/redemptions/[id]/approve/route.ts, app/api/rewards/redemptions/[id]/reject/route.ts, app/api/rewards/summary/route.ts
- app/api/supplier-ledger/route.ts, app/api/supplier-reorders/route.ts, app/api/supplier-reorders/[id]/hevacraz-approve/route.ts, nou-approve/route.ts, nou-reject/route.ts (lines 11-35)
- app/api/gas-logs/route.ts (lines 1-170)
- app/api/refrigerants/route.ts, app/api/public/technicians/route.ts, app/api/public/certificates/route.ts (lines 1-30), app/api/installations/route.ts (lines 1-25)
- app/(app)/admin/reporting/page.tsx (lines 255-300), app/(app)/technician-registry/manage/page.tsx (lines 177-192), app/(app)/nou-dashboard/page.tsx
- app/(marketing)/privacy/page.tsx (greps)
- public/manifest.webmanifest, public/sw.js (lines 1-40), vercel.json, nixpacks.toml
- Directory listings: app/api, lib, lib/server, db/schema, components/field-toolkit, public, docs, app/(app), lib/whatgas, constants
- Commands: repo-wide greps for LFL / charge limit / EN 378 / IEC 60335 / m_max / ISO 5149 (no calculation found); grep -c counts for HEVACRAZ, NOU, Zimbabw, ZWL, USD, ZiG, hevacraz.co.zw, zimhvacregistry, coolpro, Harare, Bulawayo, Kigali over app components lib constants services types db utils scripts e2e; grep for quota, tier, csv, i18n usage, refrigerantClass

### Sections 9, 10, 12, 13

- lib/server/auth.ts, auth-edge.ts, session-secret.ts, password.ts, password-reset.ts, rate-limit.ts, audit.ts, file-signatures.ts, field-image.ts, field-image-storage.ts, r2.ts, list-limits.ts, cron-auth.ts, log-error.ts, email-log.ts, public-technician.ts (partial reads), verification-token.ts, env-check.ts (grep)
- proxy.ts, lib/route-access.ts, lib/session-expiry.ts, lib/session-types.ts, lib/i18n.tsx, lib/api-auth-coverage.test.ts (head)
- next.config.ts, vitest.config.ts, playwright.config.ts, e2e/global-setup.ts, vercel.json, db/client.ts
- app/api/auth/login, session, change-password, password-reset/request, password-reset/complete (grep), app/api/audit-log, app/api/technicians (route and [id]), app/api/public/technicians, app/api/public/coc-requests, app/api/exam-submissions (head), app/api/cron/expiry-reminders (head), app/api/admin/invites (grep), DELETE handlers in courses, equipment-records, field-images, me/certification-documents, technicians, training-sessions
- db/schema/ (users, technicians, registration-applications, registrations, technician-documents, ocr-scans, accidents, coc-requests, gas-logs, contractors, invites, password-reset, email-log; grep across all)
- .github/workflows/ci.yml, UNFIXED01.md, package.json (head)
- Commands: `npx vitest run`, `npx tsc --noEmit`, `npx eslint .` (and `-f json` for rule counts), `git log --since=2026-07-23 --reverse --format='%h %cs %s'`, `git show --stat` for 800b866, 0db0978, f15a8d5, 6b1ca96, 755baba, 5d1aa87, fc59da4, 4da47d3, 54d8d03; `find` for *.test.ts; greps for TODO/FIXME/HACK/XXX, Zimbabwe-specific strings, DELETE handlers, CSV/PDF exports, evidenceImages, console calls
