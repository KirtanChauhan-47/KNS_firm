# Deployment runbook

**Custom-domain preparation:** production defaults and the two-origin backend CORS are prepared for the owner's custom API hostname. The apex is still attached to `knas` pending explicit switch approval. Use [DOMAIN-CUTOVER.md](DOMAIN-CUTOVER.md) for the current state, exact detach/attach procedure and rollback; older temporary-URL commands below are historical.

**Current deployment (2026-12-13):** new production-configured Worker and Pages temporary URLs are live using the existing Supabase project. `knas` and its custom domain remain unchanged. See [the deployment evidence, exact Supabase settings and future domain cutover procedure](DEPLOYMENT-2026-12-13.md). The preparation-only and isolated-staging instructions below are historical guidance; the owner's later deployment instruction expressly authorises reusing the existing Supabase project.

Prepared 2026-12-12. No push, project creation, migration on a remote project, deployment, billing activation or domain/DNS change was performed. The existing HTML site must remain live until staging passes and the owner explicitly approves cutover. Use one frontend Pages app and one backend Worker per environment; admin stays at /admin.

## Local startup

Use Node 24.15+ (24.x LTS) or 22.22.2+ (22.x) and root lockfile. From the repository root:

```powershell
npm.cmd ci
# Existing local configuration is retained. Copy these only when files do not exist:
# Copy-Item frontend/.env.example frontend/.env.local
# Copy-Item backend/.dev.vars.example backend/.dev.vars
npm.cmd run dev:backend
```

In a second root terminal: `npm.cmd run dev`. Open http://localhost:3000; API health http://127.0.0.1:8787/api/health. Fill local values privately per README. Apply reviewed migrations only to the intended development project. Do not overwrite local secret files.

## Staging preparation and deployment

These are manual external actions for an authorised operator. Replace bracketed project values; never paste secrets into command arguments/history. No paid services are required by this configuration, but email/domain/account eligibility and actual quotas must be confirmed.

1. Create/connect a **private** GitHub monorepo. Keep main production-ready, use feature branches and reviewed PRs. Root CI installs with npm ci, checks frontend/backend/tools types, lint/tests/build, formatting and Playwright. Protect main with required checks. Push only after explicit authorisation. GitHub private-repository Actions has its own account allowances; monitor usage and disable paid overages.
2. Create an isolated Supabase Free staging project (do not reuse a production customer project). Save its region/project ref and credentials privately. Configure public schema exposure only; keep private schema unexposed. Review [current pricing](https://supabase.com/pricing) and account project capacity first.
3. In staging SQL Editor, apply `supabase/migrations/202612120001_sprint02.sql`, then `202612120002_sprint03.sql`, once each and in order. If Sprint 2 is already applied, run only Sprint 3. Record filenames/checksums/operator/time outside public source. Never rerun migration 1 or seed a production database. Back up an existing database first; no migrations run automatically on Git pushes.
4. Configure Auth email/password confirmation, Site URL and **exact** callbacks `/auth/callback` and `/reset-password` for the temporary Pages origin (add exact localhost callbacks only for the isolated dev project). Avoid wildcards. Configure a verified SMTP sender and real delivery/recovery tests; default team-only SMTP is unsuitable for customers. PKCE links must open in the requesting browser.
5. Register/verify an intended test admin. Independently confirm UUID/email in Auth Users, then use README's reviewed SQL to update only that profile's role. Confirm exactly one intended row. Refresh account details or sign out/in; never edit role via metadata. Create two distinct verified customer test accounts for ownership checks.
6. Review backend/wrangler.toml. Staging name is kns-agro-api-staging, APP_ENV=staging, tracking off initially, no staging cron. Verify rate namespace IDs 2001/2002 are appropriate for this account. Create a Turnstile widget for exact temporary frontend hostname and action enquiry. Do not use provider test keys as production controls.
7. Authenticate Wrangler on an operator machine using the existing Cloudflare account (or an appropriately scoped CI/deployment token stored only in secret management). From repository root, enter each **staging** secret interactively:

   ```powershell
   npx.cmd wrangler secret put SUPABASE_URL --cwd backend --env staging
   npx.cmd wrangler secret put SUPABASE_PUBLISHABLE_KEY --cwd backend --env staging
   npx.cmd wrangler secret put SUPABASE_SECRET_KEY --cwd backend --env staging
   npx.cmd wrangler secret put TURNSTILE_SECRET_KEY --cwd backend --env staging
   npx.cmd wrangler secret put RATE_LIMIT_SALT --cwd backend --env staging
   ```

   Use a cryptographically random salt of at least 32 bytes. The URL/publishable key are public configuration but interactive provisioning avoids mixing environments. Service secret must never enter Vite/Pages/browser configuration.

8. Set staging ALLOWED_ORIGINS to the exact temporary Pages origin, including scheme and no trailing slash. Use a reviewed config change or deployment `--var` override below. Before the frontend project exists, an empty allowlist fails closed as intended. Deploy Worker to its temporary workers.dev URL only after authorisation:

   ```powershell
   npx.cmd wrangler deploy --cwd backend --env staging --var 'ALLOWED_ORIGINS:https://[project].pages.dev'
   ```

   Record the returned backend URL; health is `/api/health`. There is no automatic Worker deployment action; use this one controlled manual path to avoid duplicate pipelines.

9. Create a **new** Cloudflare Pages project with private Git integration; do not delete or repurpose the old HTML deployment. Choose main for approved builds or a reviewed staging branch. Root directory repository root, install npm ci, build `npm run build -w frontend`, output `frontend/dist`, Node version matching package engines. Preview deployments need their own exact approved origins/callbacks, not a permissive wildcard.
10. Set public frontend variables for the correct environment: VITE_SITE_URL=temporary Pages origin; VITE_API_BASE_URL=temporary Worker URL plus `/api`; VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY from staging; VITE_TURNSTILE_SITE_KEY public staging widget key; VITE_ENABLE_PREVIEW=false; VITE_TRACKING_ENABLED=false until consent/privacy approval. Rebuild after changes. Do not add backend secrets to Pages.
11. Use the temporary pages.dev deployment to verify routing, response headers, CSP, HTTPS and API origins. _redirects supplies SPA fallback in an ordinary build. _headers permits expected Supabase and workers.dev/API HTTPS connections. If using a different custom service hostname, explicitly allow it and retest CSP.
12. After the backend/public catalogue is reachable at build time, enable public snapshots with build command `npm run build -w frontend && npm run prerender`. Set PRERENDER_API_URL to the same public Worker `/api` URL and VITE_SITE_URL consistently. Install Playwright Chromium in the build environment first (`npx playwright install chromium`) or keep ordinary SPA deployment until an approved snapshot build is verified. No Node server runs in production. Snapshot failures abort rather than use samples. Snapshots generate public product pages/sitemap/404; private routes remain SPA rewrites. Verify Pages' actual direct-route and 404 behavior before enabling this path. Rebuild on every catalogue publication/deactivation. Review product availability before enabling indexed snapshots.
13. Run the critical workflows against staging: guest browse/enquiry and persisted items; verified customer registration/history/logout; admin product draft/publish/edit/deactivate, enquiry update/users/reports; customer/anon API/RPC/RLS denial, ownership and role edit denial; optional consent events, successful-only conversion, empty database reports. Confirm real Turnstile, rate controls, email redirects/delivery and session refresh/expiry. Use isolated synthetic test records only. `npm.cmd run test:integration` uses explicitly opt-in isolated credentials per README; browser fixture tests alone do not prove staging.
14. Inspect Cloudflare CPU/error/rate metrics, Supabase query plan/size/egress, CSP/network failures and backup restore rehearsal. No staging success is claimed until evidence is recorded in sprint handover. Keep tracking disabled if privacy/legal review is incomplete.

## Production approval checklist

- [ ] Owner approved reviewed business claims, planned products, illustrative images, contact details, legal text and contact-data retention.
- [ ] Isolated managed RLS/Auth/email/enquiry/admin/report checks and temporary Pages/Worker smoke passed, with actual evidence.
- [ ] Verified Free-plan account eligibility/limits, commercial terms, SMTP delivery, backups/restore and measured CPU/usage. Any paid activation explicitly approved separately.
- [ ] Backup completed; migration ledger, current frontend/Worker versions and exported DNS (including MX/TXT/SPF/DKIM/DMARC) saved privately. Rollback rehearsed.
- [ ] Production Supabase configured with reviewed migrations/admin/SMTP/exact HTTPS callbacks; production Worker secrets and rate namespaces set independently of staging.
- [ ] Owner explicitly approved deployment and domain/DNS cutover. No approval is implied by this runbook or a local build.

After approval, set production ALLOWED_ORIGINS to `https://krishnanarmadaagro.com` (add www only if intentionally served). Deploy using `npx.cmd wrangler deploy --cwd backend --env production --var 'ALLOWED_ORIGINS:https://krishnanarmadaagro.com'`. Connect `api.krishnanarmadaagro.com` only after explicit domain approval, then update frontend VITE_API_BASE_URL=https://api.krishnanarmadaagro.com/api and canonical VITE_SITE_URL=https://krishnanarmadaagro.com. Production cron runs daily at 03:17 UTC; confirm retention execution after deployment.

Add the production frontend domain to the **new** Pages project through Cloudflare's supported custom-domain flow only after staged verification and approval. Preserve unrelated DNS/email records. Verify TLS certificate issuance, HTTPS redirects, apex/www policy, API CORS, client-side/direct private routes, public metadata/sitemap/404 and all key workflows before considering cutover complete. No separate admin deployment is needed.

Rollback: retain the old HTML project and original DNS mapping. For a frontend regression, select the previous approved Pages deployment or restore the old site domain mapping from the saved DNS under incident authority. For backend regression, use the recorded previous Worker version/dashboard rollback; keep compatible schema. Sprint 3 is additive except allowed-source expansion: do not drop tables/data or blindly revert migrations. Prefer a reviewed forward correction; restore a database only after explicit incident approval and restore rehearsal. See OPERATIONS.md.

## Free-tier review

Checked official provider documentation on 2026-12-12; these can change and account terms prevail.

| Provider      | Reviewed constraints and upgrade triggers                                                                                                                                                                                                                                                                                                |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workers Free  | 100,000 requests/day and 10 ms CPU/request, 128 MB memory. Network waiting is excluded from CPU. SQL aggregates reduce Worker work, but real CPU still needs measurement. Free cron has the same 10 ms CPU budget. See [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).                                     |
| Pages Free    | 500 builds/month, one concurrent build, 20-minute build timeout, 20,000 files, 25 MiB maximum asset; static requests do not invoke Functions. See [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) and [static pricing](https://developers.cloudflare.com/pages/functions/pricing/).                             |
| Supabase Free | 500 MB database, 50,000 MAU, 1 GB file storage, 5 GB egress plus 5 GB cached egress, two active projects, pause after one week inactivity. Automatic backups/PITR not included. No external storage is introduced. See [pricing](https://supabase.com/pricing) and [backup guidance](https://supabase.com/docs/guides/platform/backups). |
| Email         | Default team-only SMTP: currently 2 messages/hour, subject to change. Custom SMTP is supported on Free; its own provider delivery limits/costs apply and require approval if paid. See [SMTP](https://supabase.com/docs/guides/auth/auth-smtp).                                                                                          |

Initial planning budget (an estimate, not capacity evidence): 1,000 visits/day at 5 pages plus opted-in view/interaction events may produce roughly 10,000–20,000 Worker requests/day before Auth/admin/API retries. At 10,000 stored events/day, 90 days means 900,000 rows plus indexes and could exceed a 500 MB database; measure row/index size, reduce retention with privacy approval or request an approved upgrade. Alert internally at ~70% of database/egress/request/build allowances or sustained CPU near the ceiling. Do not generate keep-alive fake traffic to prevent pausing. Plan for pause/unpause outages and manual backups.

Commercial-use review: [Supabase terms](https://supabase.com/terms) discuss commercial customers and [Cloudflare terms](https://www.cloudflare.com/terms/) govern organizational subscriptions; the reviewed plan pages do not provide an unconditional business-hosting guarantee. No hobby-only restriction was identified in these reviewed sources, but account-specific commercial eligibility remains an operator confirmation before launch. No billing method/add-on/subscription was activated and no unlimited free-hosting promise is made. Existing domain renewal and SMTP may be separate costs. Keep images in the repository; no R2/Redis/paid analytics added.
