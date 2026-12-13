# Sprint 3 acceptance

## Mushroom powder image follow-up — 2026-12-13

- The targeted Mushroom powder product returns `/images/powder.webp`, descriptive alt text and an illustrative caption through the public API.
- The existing deployed image loads successfully on its catalogue card and product detail at desktop and 320 px; other product fields remain unchanged. Run root verification and record the live smoke result in handover.

## Custom-domain preparation — 2026-12-13

- Production CORS permits exactly the apex frontend and stable Pages origin; preflight and bearer-header support remain intact, unapproved origins remain denied.
- Versioned frontend production defaults use the apex canonical URL and custom API `/api`, with tracking and preview disabled. Preserve existing public Supabase/Turnstile keys and all backend secrets.
- Root verification/browser smoke and deployed Pages checks cover custom API connectivity, CSP, canonical metadata, private-route guards and authentication configuration. Do not claim new-site apex acceptance before attachment.
- Confirm `knas` settings/version and apex attachment remain unchanged, and the owner's API custom-domain attachment survives deployment. No DNS/domain mutation is authorised. Record results, pushed commit and exact final switch/rollback instructions in handover.

## Deployment follow-up — 2026-12-13

- Confirm local release code matches GitHub main; inspect ignored environment configuration without logging credentials.
- Run root verification and browser smoke; deploy ordinary production builds to distinct Worker/Pages resources with exact CORS, existing Supabase, preview/tracking disabled and fail-closed abuse protection.
- Check temporary URLs, direct SPA routes, headers, public catalogue, guest/customer/admin authorization and enquiry controls. Record genuine live results separately from fixtures and identify any manual Turnstile/Auth/email blockers.
- Record Supabase dashboard settings and a concrete future custom-domain cutover/rollback procedure. Verify `knas`, domain mapping and billing are unchanged.

Record results and limitations in handover.md; fixtures are not managed-service evidence.

## Final local results

S3-01–07 code/preparation and local checks passed: 83 unit/API/actual embedded PostgreSQL tests, 14 browser smoke scenarios, frontend/Worker production dry-run builds, type checks/lint, dependency audit (0 vulnerabilities), source-secret pattern scan and public prerender fixture smoke. Formatting and whitespace verified. Full exact evidence and browser timing are in handover.md.

Managed integration: 4 explicitly skipped; no isolated .env.integration.local/test accounts configured. Staging and production acceptance remain **not executed**, including real SMTP/Turnstile, managed RLS/PostgREST, deployed routing/headers/CPU/retention and backup restore. Business/legal/provider-account review and explicit production/domain approval remain open. Existing development credentials were retained and not used for destructive test writes.

## Acceptance checks

- S3-01/02: actual PostgreSQL zero database => 7/30/90 daily points, zero counts, null conversion. IST UTC boundary inclusion/exclusion. Multiple events and submissions per session do not inflate distinct conversion; admins excluded from registrations. Top-N includes historical unpublished products only for admins.
- S3-03: ordered session funnel never increases at later stages; out-of-order/cross-session events excluded. Sources partition sessions, restricted categories only, no referrer URLs. Activity sorted, stable pagination/filter/range and sanitized fields, persisted enquiries/registrations avoid telemetry duplication.
- API: guest 401, customer 403; admin report succeeds; bad range/timezone/top/page/type 400; provider error remains error, no fixtures. SQL report denied to anon/customers, raw grants remain absent.
- UI: all ranges, refresh/timezone/timestamp, skeleton, retry, accessible daily table, zero/no-conversion/no-activity states; enquiries differentiated from orders/revenue.
- Account: guest sign in/create; customer and admin first-name identity and correct menus; shared details/name/email/company/optional phone/role/read-only/recovery; loading no guest flash; profile retry; provisioning role refresh; logout error honest; confirmed logout/expiry clears private state; Back/refresh/direct URL cannot restore protected content; account switching no cache leakage; keyboard/Escape/outside click/mobile at 320 px.
- Regression: public catalogue/forms, customer owned history and admin product/enquiry/user workflows; APIs and SQL retain publication/ownership/role protections. Preview auth absent ordinary production.
- Run npm run verify, browser smoke, integration command, format/diff and dependency audit. Report actual failures/skips. Review bundle/media/metadata/prerender and hosting configuration.
- Deployment: controlled migrations, secrets/origins/redirects, temporary URLs, backup/restore/rollback and current free-tier limits documented. No external deployment/DNS/write/paid activation without appropriate approval.
