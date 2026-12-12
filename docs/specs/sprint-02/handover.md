# Sprint 2 handover

Date: 2026-12-12. Local implementation delivered; live acceptance remains blocked by absent external project configuration. No push or deployment performed.

## Delivered

- Strict Hono/TypeScript Worker workspace, root lockfile, Wrangler configuration and environment templates. Routing, validation, authentication/authorization, services and HTTP repositories are separate.
- `/api/health`; `/api/auth/me`; public product list/detail; transactional enquiry submission and owned history; event ingestion; admin users, enquiry list/detail/status and product list/create/update. Analytics/activity report endpoints require admin and return 501 until Sprint 3. See [API contract](../../API_CONTRACT.md).
- Authoritative `supabase/migrations/202612120001_sprint02.sql`: five tables (profiles, products, enquiries, enquiry_items, activity_events), foreign keys, bounded checks, indexes, server UTC timestamps, RLS, narrow column grants, customer-only Auth profile trigger and private role predicate. The migration backfills existing Auth users as customers only.
- Service-only transactional enquiry RPC validates publication and snapshots product names; inserts all items and an optional consented conversion event atomically. UUID request keys replay only identical owner/payload submissions. Exceptions roll back earlier items and the enquiry. Guest records remain unowned and cannot be retrieved by anonymous clients.
- Supabase browser Auth integration for registration/confirmation, password login, restored/refreshed sessions, logout, fixed PKCE verification/recovery callbacks and password changes. Backend uses provider `auth.getUser(token)`, rejects invalid/expired optional tokens and retrieves role from trusted profiles. SQL-only admin provisioning is documented; no administrator password is seeded.
- Real frontend adapters are the default. Existing UI/design is retained; catalogue/history/admin use paginated queries and mutations invalidate affected caches. Product form selections use UUIDs to avoid name collisions. Real profile records are labelled Registered without inventing an account status. API failures never switch to sample products or pretend submission succeeded. Ordinary production removes the mock service import, and cannot enable mock authentication through the preview flag.
- Optional first-party tracking is opt-in, off by default and configurable on both frontend/server. Tab-scoped random UUID, sanitized public paths/coarse sources, restricted metadata, no sensitive inputs, provider-confirmed identity and server time. Development/admin/private traffic is excluded. Database deduplication and transactional server conversions avoid duplicate/failed submission counting. Optional event errors cannot expire normal website sessions.
- Exact-origin CORS, streamed payload limits, strict Zod objects, pagination/parameter limits, safe errors, no payload/token logging. Turnstile verifies action and hostname. HMAC bucket keys use Cloudflare rate-limit bindings; missing production controls fail closed. These are approximate per-location controls, not strict global quotas.
- Configurable 1–365-day raw-event retention, initially 90 days, with a daily Worker scheduled handler. Optional development seed contains labelled illustrative products only, separately applied.

## Setup and startup

The [root README](../../../README.md) has the exact nine-step Supabase setup, SQL migration, public/secret key separation, Auth URL/email confirmation/SMTP setup, reviewed SQL admin bootstrap and environment instructions. Do not paste private credentials into chat or commit local secret files.

Use Node 24.15+ in 24.x LTS or 22.22.2+ in 22.x. From the root:

```powershell
npm.cmd ci
Copy-Item .env.example frontend/.env.local
Copy-Item backend/.dev.vars.example backend/.dev.vars
# Fill the two local files privately using the README.
```

```powershell
# Terminal 1, repository root
npm.cmd run dev:backend
```

```powershell
# Terminal 2, repository root
npm.cmd run dev
```

Frontend http://localhost:3000; Worker http://127.0.0.1:8787. Vite proxies /api locally. Public Vite configuration includes only publishable configuration. Secret/service-role, Turnstile secret and rate salt belong only in backend/.dev.vars locally or a future authorised Worker secret configuration. Frontend/.env.local, backend/.dev.vars and backend/.env.integration.local are Git-ignored.

## Verification evidence

- Unchanged baseline: frontend typecheck, lint, 12 tests and production build passed.
- Full `npm run verify` passed on temporary Node **24.24.0**: strict frontend/backend/browser-test types, ESLint, **24 frontend + 43 backend = 67 tests**, production Vite build and Wrangler **dry-run** Worker build. The final rerun after the profile-label correction also passed.
- Backend tests include actual embedded PostgreSQL migration execution, real database roles, privileges and RLS, malicious metadata-role claims, own-profile restrictions, draft visibility, ownership, guest privacy, atomic rollback/idempotency, restricted events, conversions and retention. This is real local SQL evidence, **not managed Supabase verification**.
- All seven final headless Chrome smoke scenarios passed on Node 24.24.0 against the finished build (58.1 seconds), including UUID selections and Registered profile labels. Coverage: guest enquiry, planned product/detail/prefill, catalogue pagination/search, account restoration/history/logout/admin denial, admin user pagination/search, enquiry status and product publication, loading/error/empty/no-fallback behavior, registration/recovery requests, keyboard error focus, production demo guards and 320/390/768/1440 px public layouts plus mobile admin navigation/reduced motion. API/Auth services are intercepted test fixtures, not live accounts.
- Local Wrangler runtime started successfully. HTTP health=200 with minimal payload; missing configuration products=503; missing session auth/admin=401; disallowed Origin=403. Local startup/transport behavior verified without a database. Wrangler used a placeholder Request.cf after its metadata fetch timed out; this did not prevent runtime checks.
- `npm run format:check` passed. Final handover formatting and Git diff checks passed.
- Managed integration command executed without credentials: **3 tests explicitly skipped**. This is blocked live acceptance, not a success claim.
- Host Node was 22.20.0 (below the declared minimum); dependencies initially emitted engine warnings. Final complete verification used cached temporary Node 24.24.0 without changing system Node. Windows used npm.cmd; bundler/browser checks required normal filesystem/process access because the sandbox blocked parent-directory resolution. No automatic approval rejection blocked the work.

## Blocked live acceptance

No configured Supabase URL/public/server credentials, local secret files or relevant environment bindings were present. No external project was created or modified. The following remain unverified:

1. Applying the migration on actual managed Supabase and testing deployed PostgREST grants/RLS, storage persistence and concurrent request-key replays.
2. Real email signup/confirmation/recovery/delivery, session expiration/refresh, configured account access and a provisioned admin.
3. Live guest/customer enquiries, published catalogue, admin writes and actual event persistence through the Worker and managed database together.
4. Real Turnstile hostname/action/site key configuration, distributed rate bindings, secret rotation, production origins and cron retention execution.

The opt-in live suite uses an isolated already migrated test project and three existing verified test users. Copy backend/.env.integration.example to ignored backend/.env.integration.local, fill privately, set RUN_LIVE_INTEGRATION=true, then run npm.cmd run test:integration. It creates/removes only its own test products/enquiries/events; never point it at production. Manual email and real Cloudflare checks remain separate.

## Known limits and Sprint 3

- Analytics aggregation/activity read models are deliberately unavailable. Anonymous session counts are tracked identifiers, not guaranteed unique people. Minute-level deduplication, duplicate tabs, blockers, browser storage and cross-browser email verification affect counts; registration/login telemetry is not an audit log.
- Default Supabase email delivery is restricted; configure SMTP before real customers. PKCE links must be opened in the requesting browser. No managed email delivery has been claimed.
- Contact submissions persist for staff triage; no email notification or CRM automation is implemented. Product editor uses validated image URLs/local paths; binary uploads are not introduced.
- Rate bindings are approximate per Cloudflare location. Free-tier compatibility is architectural; live CPU, quotas and usage must be measured before launch.
- A daily cron is configured in source; retention will not execute remotely until an authorised deployment configures it. Contact-data retention, legal copy, business product publication/availability and authentic imagery still need business review. No fake production customers/enquiries/analytics were seeded.
- Sprint 3: privacy-reviewed aggregates and sanitized activity read models, retention monitoring, meaningful conversion definitions, public prerender/metadata/sitemap/HTTP 404 readiness, approved legal/contact retention, SMTP and deployment configuration, live security/end-to-end verification and launch review.

## Repository closure

Local commit subject: `feat: implement database authentication and backend integration`. See Git history for the resulting commit. No push/deployment authorised or performed.
