# Sprint 3 handover

Date: 2026-12-12. Local Sprint 3 implementation; no push, remote migration, deployment, paid activation or DNS change performed. Existing local secret files were retained.

## Delivery status

| Status                | Result                                                                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code complete         | Analytics/API/SQL, account follow-up, security/CI/public snapshot tooling and operating documentation implemented.                                                                              |
| Locally verified      | Root verification passed; browser final results below. Actual embedded PostgreSQL plus isolated API/Auth browser fixtures, not managed-service proof.                                           |
| Staging verified      | No. Isolated managed integration configuration is absent; no temporary Cloudflare deployment was authorised/performed.                                                                          |
| Production deployed   | No. Existing HTML deployment and all DNS remain untouched.                                                                                                                                      |
| Blocked release gates | Managed migrations/RLS/Auth/email, deployed Turnstile/CORS/retention/CPU, backup restore, business/legal confirmation, account-specific Free-plan eligibility and explicit production approval. |

## Completed functionality and architecture

- Guarded PostgreSQL aggregates and sanitized paginated activity replace 501 endpoints and disabled production overview. Shared typed DTO in shared/analytics.ts; Hono routes, validation, user-token repositories and UI adapters stay separate. No raw-event fetch/JavaScript aggregation or production fallback data.
- Six KPIs, three daily traffic series, historical product popularity, coarse sources, ordered session funnel, enquiry status/business/product/trend, paginated/type-filtered activity. 7/30/90-day IST reporting, zero fill, null denominator conversion, definitions/tooltips/numeric alternatives, skeleton/empty/error/retry, manual refresh and report time. Enquiry/product mutations invalidate relevant reports.
- Confirmed local Sprint 2 cause: public header always linked /account, protected by customer-only guard. Role-aware accessible disclosures now show first-name identity and correct guest/customer/admin actions. Shared /profile supports both roles; /account/history and /admin boundaries remain. Trusted backend profile supplies name/email/company/phone/role; details are read-only because no update API exists. Supported email password recovery remains.
- Session revalidation on mount/focus/explicit refresh handles role provisioning without clearing browser storage. Lifecycle changes cancel/remove private queries and mutation caches. Sign-out waits for provider success, handles failure honestly and retains feedback across guard unmounts. Logout/expiry/Back/refresh/account-switching checks are part of browser coverage.
- Pages security headers/CSP, private robots/noindex, verified-source Organization metadata, root CI, named production/staging Worker configuration and controlled public snapshots. Prerender reads public published products, generates route HTML/sitemap/404/private rewrites, and fails on upstream/canonical errors; it must rebuild on catalogue publication changes.

One React Pages app (admin under /admin), one Hono Worker per environment, managed Supabase Auth/PostgreSQL. No extra database/cache/object-storage/paid analytics/commerce services. Images remain local illustrative WebP. Architecture, contracts and schema are in [ARCHITECTURE](../../ARCHITECTURE.md), [API_CONTRACT](../../API_CONTRACT.md) and [DATA_MODEL](../../DATA_MODEL.md).

## API, schema and security inventory

API /api: GET health, auth/me, products, products/:slug, enquiries/me, admin/users, admin/enquiries, admin/enquiries/:id, admin/products, admin/analytics, admin/activity; POST enquiries/events/admin/products; PATCH admin/products/:id and admin/enquiries/:id. Supabase owns registration/login/verification/recovery/password/logout.

Five existing application tables remain: profiles, products, enquiries, enquiry_items, activity_events. Apply **202612120002_sprint03.sql once after Sprint 2**; never rerun Sprint 2 on an existing schema. New admin_analytics/admin_activity functions use SECURITY DEFINER only to preserve no raw-event SELECT grants, with empty search_path, trusted admin check, bounded inputs and restricted execution. No new table or client role grant. Existing submission/event/retention RPCs and RLS/column grants remain. Local SQL tests check actual roles and denial; managed PostgREST still needs verification.

Worker verifies tokens with Supabase getUser, reads trusted role, forwards user token to protected data, and limits service secret to validated server-only RPCs. Existing body limits, strict validation, exact origins, server Turnstile and approximate Cloudflare rate bindings remain. No credentials/customer data/log payloads were added. See [SECURITY](../../SECURITY.md) for reviewed controls and residual risk.

## Analytics definitions

Asia/Kolkata calendar days including partial today, [first midnight, tomorrow midnight) stored/queried as UTC instants. Sessions are distinct consented identifiers, not humans. Views count validated/deduplicated events; registrations count customer profiles; enquiries count persisted enquiries including contact messages. Conversion is distinct sessions linked to persisted successful enquiries / distinct tracked sessions ×100, null with zero denominator. Funnel enforces nondecreasing timestamps per session. Sources use first observed coarse category/window, not precise marketing acquisition. Raw retention defaults 90 days with no permanent rollups. Full assumptions/limitations: [ANALYTICS](../../ANALYTICS.md).

## Verification evidence

- Baseline: frontend/backend type checks and lint passed, 24 frontend +43 backend tests passed, frontend build passed. Initial Worker dry run failed under sandbox filesystem restrictions; subsequent normal-access dry runs passed. No automatic approval rejection blocked the work.
- Final `npm.cmd run verify`: **32 frontend +51 backend =83 tests passed**, 12 test files; strict frontend/backend/browser-test types, ESLint including shared/tool code, production Vite build and explicit `wrangler deploy --dry-run --env production` passed on Node 24.24.0. No deploy occurred. Final frontend overview chunk 476.88 kB (133.91 kB gzip), main index 86.63 kB (31.76 kB gzip); admin charts load by route. Worker upload estimate 1617.47 KiB (291.78 KiB gzip). These are build sizes, not production latency/CPU evidence.
- SQL evidence includes all migrations on embedded PostgreSQL, RLS/grants/transactions/idempotency/deduplication/retention, 7/30/90 zero-data reports, exact IST inclusivity/exclusivity, conversion, sequential funnel, first sources, customers/admin exclusion, historical inactive products/top N, sanitized pagination and direct RPC denial.
- Component/adapter checks cover guest/role menus, neutral restoration, profile error retry, read-only details/missing fields, keyboard dismissal/focus, failed/confirmed logout/cache clearing, real report queries/no fallback and campaign parameter privacy.
- `npm.cmd run test:integration` executed with opt-in disabled: **4 tests skipped, 0 live tests executed**. backend/.env.integration.local is absent; existing development credentials were not repurposed for potentially destructive managed testing. Live suite now includes report RPC authorization/contracts.
- `npm.cmd audit --json`: **0 vulnerabilities** (all severities). Initial restricted-network audit failed; normal-access retry succeeded. Heuristic source scan covered 152 nonbinary tracked/new source files and found no private-key/secret-key/full-JWT patterns; ignored local credentials were excluded. This is not a guarantee against every possible secret format.
- Prerender smoke: **10 anonymous public routes**, including one explicitly illustrative product, against a temporary local fixture API passed. A canonical mismatch correctly stopped an earlier attempt; consistent build/snapshot canonical then passed. No live catalogue or customer records were changed. Ordinary final build removed those temporary fixture snapshots. Managed published-catalogue snapshots and Pages actual 404/direct-route behavior remain unverified.
- Final `npm.cmd run test:browser`: **14 passed, 0 failed** in 1.8 minutes with headless Chrome, reduced motion and isolated intercepted API/Auth. Covers existing guest/catalogue/forms/admin/customer regressions; all report ranges/zero states/activity filtering/pagination/retry; guest keyboard/mobile account controls; admin shared profile; refresh/role provisioning/profile errors/expiry; failed and confirmed logout, Back/refresh and account switching in one mounted application. 320 px dashboard activity timestamps wrap and figures scroll within the panel; layout assertion waits for responsive chart resize. Prior navigation/overflow failures were fixed before this final run.
- Production CSP smoke passed with the actual configured policy injected into the built page; public navigation produced no page errors and admin chart code was absent from homepage resources. One local unthrottled fixture-API browser sample: DOMContentLoaded **281.6 ms**, navigation **282 ms**, transferred resources **705,094 bytes**, **8 JavaScript resources**. This is a local Navigation Timing audit, not live performance, Core Web Vitals or a Lighthouse score. Largest repository WebP is farm.webp **163,800 bytes**. Screenshots of desktop home and 320 px dashboard were visually reviewed. Real Turnstile/Auth/deployed header compatibility still requires staging.
- Formatting and Git whitespace checks passed at closure. No Lighthouse run, managed restore, live load test or deployed smoke is claimed.

## Deployment and manual actions

Exact local startup and 14-step staging instructions, production approval checklist and rollback are in [DEPLOYMENT](../../DEPLOYMENT.md). Root terminals: `npm.cmd run dev:backend` and `npm.cmd run dev`; frontend localhost:3000, API 127.0.0.1:8787. Use npm.cmd ci for a fresh checkout. Preserve existing local configuration; copy examples only if absent.

Next operator actions: apply only the new migration to an already migrated intended development/staging project; configure an explicitly isolated integration project and verified admin/two customers; validate real SMTP/PKCE/session/RLS/enquiry/admin/report flows; configure staged secrets/Turnstile/exact origins/redirects; verify temporary Worker/Pages, real CPU/quotas/retention/headers; rehearse backups/restore and rollback; review business/legal/privacy and Free-plan account terms; seek explicit production deployment/domain approval. Do not activate paid services or touch existing DNS/email records without authorisation.

Free-tier documentation was reviewed on 2026-12-12 and linked in DEPLOYMENT.md. No paid subscription/billing activation is introduced; usage, SMTP/domain costs and upgrade thresholds need operator monitoring. Free hosting is capacity-limited and Supabase inactivity/backup constraints remain material. Commercial eligibility for the actual accounts is not guaranteed by public pricing pages.

## Known limitations and business review

Profile editing/email changes remain deferred; details are explicitly read-only and password recovery supported. Tracking consent/blockers/tab resets/deduplication/retention can under/over-count; today is partial and current role/status changes affect reports. No orders, revenue, profit or inventory module exists. Enquiries persist for staff triage without new CRM/email notifications. Staging/live integration, deployed security/CPU and a managed restore are not proven by fixtures.

The Sprint 1 business source register is preserved in [SOURCE_REGISTER](../../SOURCE_REGISTER.md); the source website could not be reread through the web tool on this date. Owner confirmation is still required for current contacts, availability, packaging, supply/lead times, authentic imagery, legal copy/contact retention, facility status and any certifications. No new prices/reviews/ratings/certifications were invented. Illustrative imagery/planned products remain labelled.

Future scope: checkout/cart/payments, AI assistant, WhatsApp Business API, fulfilment/inventory/forecasting, complex CRM, uploads and paid infrastructure remain in [ROADMAP](../../ROADMAP.md).

Baseline local Sprint 2 commit: cfa5e1a. Local Sprint 3 feature branch: feat/sprint-03-analytics-account, commit subject `feat: complete analytics dashboard and production deployment readiness`; see Git history for the resulting hash. No push or deployment is part of this handover.
