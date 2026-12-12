# Krishna Narmada Agro

React/TanStack Query frontend, Hono Cloudflare Worker and Supabase PostgreSQL/Auth integration for Krishna Narmada Agro Solutions Pvt. Ltd. Sprint 3 adds persisted analytics and role-aware account/profile UX; managed project, email and Cloudflare acceptance remain separate release gates. Nothing is deployed by build or verification commands.

Use Node.js 24.15+ within 24.x LTS, or 22.22.2+ within 22.x. Use the root npm workspace and committed lockfile. On Windows, `npm.cmd` avoids PowerShell unsigned-script restrictions.

## Configure Supabase manually

1. Create an isolated Supabase Free project in the [Supabase dashboard](https://supabase.com/dashboard). Choose its region and save its database password privately. Do not put passwords/secret keys in chat, source control or Vite variables.
2. In the project's Connect/API Keys settings, copy the project URL and `sb_publishable_...` key. For the Worker only, obtain a server `sb_secret_...` key. A legacy `service_role` key is supported through SUPABASE_SERVICE_ROLE_KEY if necessary. Public keys rely on grants/RLS; secret keys bypass RLS. See [key types](https://supabase.com/docs/guides/getting-started/api-keys).
3. Open SQL Editor on the new/test project and run the complete [versioned migration](supabase/migrations/202612120001_sprint02.sql), including its transaction. Then apply [Sprint 3 migration](supabase/migrations/202612120002_sprint03.sql) once. For an existing Sprint 2 database, apply only Sprint 3. Review the applied tables, policies and functions. Keep `private` outside the exposed Data API schemas. Never rerun an already applied migration or apply unreviewed migrations to a populated production project. The migration backfills existing profiles as customers only.
4. For development only, optionally run [seed.development.sql](supabase/seed.development.sql) separately. It creates labelled illustrative published/planned/draft products and no accounts, enquiries or analytics. Production starts with no seeded business records; an authorised admin must publish reviewed products.
5. Under Authentication → URL Configuration, set Site URL to `http://localhost:3000` for the test project. Add exactly `http://localhost:3000/auth/callback` and `http://localhost:3000/reset-password` as redirect URLs. If using 127.0.0.1, add those exact equivalents and use one origin consistently. Production later requires its exact HTTPS origin and the two callbacks; avoid wildcard redirects.
6. Under Authentication → Providers → Email, enable email/password and **Confirm email**. Keep the supported confirmation/recovery templates using Supabase's ConfirmationURL. The app uses PKCE: open confirmation/recovery links in the same browser where they were requested. Expired/consumed codes require a new email. Redirect destinations are fixed by the app; arbitrary `next` values are ignored.
7. Configure custom SMTP and a verified sender before real customer use. Supabase's default mail service is restricted to project-team addresses and has strict limits; it is unsuitable for customer delivery. Review delivery/rate settings and disable link rewriting that consumes verification URLs. See [Supabase SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp).
8. Register and verify the intended administrator through the app. In Auth Users, independently verify the user's UUID/email. Then perform the explicitly authorised SQL operation below in SQL Editor. No API or metadata can grant admin role. Refresh account details or sign out/in after provisioning; clearing browser site data is unnecessary. No admin password is seeded.

```sql
begin;
update public.profiles
set role = 'admin'
where id = 'REPLACE-WITH-VERIFIED-AUTH-USER-UUID'::uuid
  and email = 'REPLACE-WITH-VERIFIED-ADMIN-EMAIL'
returning id, email, role;
-- Check that exactly the intended row was returned before committing.
commit;
```

## Configure and run locally

From the repository root in PowerShell:

```powershell
npm.cmd ci
Copy-Item .env.example frontend/.env.local
Copy-Item backend/.dev.vars.example backend/.dev.vars
```

Fill the public VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in `frontend/.env.local`. Keep VITE_API_BASE_URL=/api: Vite proxies it to `127.0.0.1:8787`. In `backend/.dev.vars`, fill SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and server-only SUPABASE_SECRET_KEY. Keep APP_ENV=development and the exact localhost ALLOWED_ORIGINS. Both local files are ignored by Git. A root `.env` is not automatically loaded by the frontend workspace.

Start two terminals at the repository root:

```powershell
# Terminal 1: local Worker (not deployment)
npm.cmd run dev:backend
```

```powershell
# Terminal 2: frontend
npm.cmd run dev
```

Open http://localhost:3000. Health: http://127.0.0.1:8787/api/health. Unconfigured APIs show errors; they never substitute sample products or fake submission success. Account sessions persist through Supabase's supported browser storage/refresh flow. Guest enquiries stay private and are never linked by email.

To explore isolated Sprint 1 mocks deliberately, set VITE_ENABLE_PREVIEW=true in the local frontend environment and restart Vite. These memory-only records are labelled. Ordinary `npm run build` cannot enable mock auth even when that flag is set. A deliberate static preview needs both `--mode preview` (`npm run build:preview`) and the flag; do not publish that preview as the commercial site.

## Turnstile, rate controls and production boundary

Create a Turnstile widget with exact allowed hostnames. Put its public site key in VITE_TURNSTILE_SITE_KEY and private key in backend TURNSTILE_SECRET_KEY. The widget sends action `enquiry`; the Worker checks success, action and hostname server-side. Production forms fail closed without keys; only explicit APP_ENV=development/test may omit checks locally. Use provider test keys only on local/test projects, never a production setting. [Server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) is required.

Wrangler defines ENQUIRY_LIMITER (5/minute) and EVENT_LIMITER (60/minute) bindings. Set a random server-only RATE_LIMIT_SALT, at least 32 random bytes, for HMAC bucket keys. Raw IPs are used transiently for the bucket and never stored in application data/logs. Limits are approximate **per Cloudflare location**, not strict global quotas; verify [current binding limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) and account namespace IDs before launch. Missing bindings/salt fail closed in production. Auth endpoints use Supabase's own rate/captcha settings and should be tuned there. No in-memory distributed limiter is implemented.

For a later authorised deployment, configure `env.production` exact ALLOWED_ORIGINS, public API URL, all backend secrets through Wrangler's supported secret commands, Turnstile hostnames, Auth callbacks and the scheduled retention trigger. Never copy a server secret into a VITE variable. Current build scripts use `wrangler deploy --dry-run`; they do not deploy. No push/deployment/domain change is authorised in this sprint.

The architecture uses HTTP requests, bounded queries and no pools/ORM/Redis/Docker. Free-tier compatibility does not establish capacity: verify current [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [Supabase usage](https://supabase.com/docs/guides/platform/manage-your-usage), SMTP restrictions, database size and measured Worker CPU before launch.

## Privacy and activity

Set VITE_TRACKING_ENABLED=true **and** backend TRACKING_ENABLED=true only after privacy review. Optional measurement remains off until visitor opt-in in the footer and respects Do Not Track. It is disabled in development, explicit previews and admin/private routes. Admin user events are also dropped by the server. There is no fingerprinting or cross-site identifier. A random session UUID is stored in sessionStorage for the current tab, survives reload, resets when the tab ends or consent is withdrawn, and is not a guaranteed unique person. Browsers may clone sessionStorage into a newly duplicated tab; this affects counting accuracy.

Known public paths omit queries/fragments. Only coarse source categories and an allowlisted surface are sent; no form contents, raw referrer, IPs, tokens or arbitrary metadata. Route effects suppress immediate duplicates and the database deduplicates similar events within a minute (auth events once per tab session). This can undercount rapid repeat navigation. Successful enquiry conversion is inserted inside the transaction, once per request key, only after consent; failed submissions never convert. Login/registration events require provider success and authenticated event verification, but ad blockers, disabled storage, email links in other browsers and request loss can undercount. They are telemetry, not an audit log.

Raw events default to 90 days. EVENT_RETENTION_DAYS accepts 1–365; the daily Worker cron calls a service-only deletion function. Configure and verify cron execution on a future deployment; no cleanup runs remotely from this repository alone. Contact-data retention and legal text remain business-review items. Bounded admin analytics and sanitized activity are available after the Sprint 3 migration; metric definitions are in docs/ANALYTICS.md.

## Verify

```powershell
npm.cmd run verify
npm.cmd run format:check
npm.cmd run test:browser
npm.cmd run test:integration
```

Root verify runs strict frontend/backend types, lint, Vitest and production frontend/Worker dry-run builds. Backend tests include **real embedded PostgreSQL** migrations, role privileges, RLS and transaction rollback without Docker. This does not test managed Supabase Auth/PostgREST. Browser tests use intercepted test-only API/Auth responses, exercise real frontend adapters and require an ordinary production build in `frontend/dist`. They start local Vite servers on 3000/4173. On Windows they use installed Chrome; CHROME_PATH may override its executable. Else run `npx playwright install chromium` before the suite. Fixtures stay outside production application modules.

Live integration tests are skipped unless RUN_LIVE_INTEGRATION=true and all TEST_* variables are configured privately against an isolated migrated project with three existing verified accounts (customer, other customer, SQL-provisioned admin). Copy `backend/.env.integration.example` to ignored `backend/.env.integration.local`, fill the TEST_* values privately and set RUN_LIVE_INTEGRATION=true; the test command loads that file through Node. See [test environment template](backend/.env.integration.example) and [integration test](backend/tests/database.integration.test.ts). The suite creates and removes only its own labelled test products/enquiries/events, never users; do not point it at production. Without configuration, skipped tests are **blocked live acceptance**, not a pass. Manual real email confirmation/reset, expired sessions and live Turnstile/rate bindings remain required separately.

[API contract](docs/API_CONTRACT.md), [data model](docs/DATA_MODEL.md), [architecture](docs/ARCHITECTURE.md), [decisions](docs/DECISIONS.md) and [Sprint 2 handover](docs/specs/sprint-02/handover.md) contain the remaining implementation details and actual verification results. Product/facility imagery is illustrative; planned products do not establish availability. Business contact/source claims are preserved from the Sprint 1 source register.

## Sprint 3 reporting and deployment

Admin analytics/activity now use persisted PostgreSQL reports. Apply migration 202612120002_sprint03.sql before opening the new dashboard. Guest/customer/admin header controls route to the appropriate area; both authenticated roles can use /profile and sign out. Account editing is read-only. [Analytics definitions](docs/ANALYTICS.md), [admin guide](docs/ADMIN_GUIDE.md), [security](docs/SECURITY.md), [operations](docs/OPERATIONS.md) and [exact staging/production runbook](docs/DEPLOYMENT.md) describe behavior and release gates.

Optional published-data snapshots: after an ordinary frontend build, set PRERENDER_API_URL to the intended public Worker /api URL and VITE_SITE_URL consistently, then run npm.cmd run prerender. This is a fail-closed build operation requiring local Chromium, not a server deployment. Rebuild after public product publication changes. No private pages or sample data are substituted. See [Sprint 3 handover](docs/specs/sprint-03/handover.md) for actual verification and remaining blockers.
