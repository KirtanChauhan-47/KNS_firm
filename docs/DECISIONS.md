# Decisions

- ADR-016 (2026-12-13): Prepare the approved custom-domain configuration while continuing to serve the new app on Pages. Track `frontend/.env.production` with public URL/disabled-feature defaults only; retain public provider keys in ignored local/Pages settings and server secrets in the existing Worker. The API custom domain remains dashboard-managed; deploy code/config without publishing domain routes. The old apex attachment on `knas` remains until separately approved cutover. Product/analytics/rate-limit improvements are deferred by the owner.

- ADR-015 (2026-12-13): Owner authorises temporary Cloudflare deployment using the existing Supabase project and locally authenticated client account. Use a new production Worker and Pages Direct Upload application for the verified local production artifact; source remains on GitHub. Direct Upload avoids requiring a new GitHub-to-Cloudflare installation and does not enable automatic builds (a future Git-integrated Pages application would be separate). Keep `knas`, DNS/domain mapping, billing, tracking and security boundaries unchanged. Do not run isolated/destructive integration fixtures against the reused database. Missing Turnstile privileges/keys and Supabase dashboard-only configuration remain explicit acceptance blockers.

Sprint 3 decisions (2026-12-12):

- ADR-012: Bounded PostgreSQL reports with Asia/Kolkata calendar windows, null denominator conversion and a sequential session funnel. Shared typed DTO; no raw event aggregation in Workers. Admin-only fixed-search-path SECURITY DEFINER reporting is necessary to preserve absence of raw-event grants, with trusted-role checks and narrow execution privileges.
- ADR-013: Shared authenticated /profile is read-only until a safe profile-update API is specified. /account/enquiries remains customer-only. Role-aware disclosures use native buttons/links, keyboard focus and explicit states. Trusted profile revalidation replaces stale role assumptions after SQL provisioning; cancel/remove private caches on identity/role changes and confirmed sign-out.
- ADR-014: One Pages frontend and one Worker; local preparation only. Manual migration and Worker deployment, Pages Git integration, no duplicate deploy workflow. Public prerender is an explicit build operation against published data; missing upstream fails instead of substituting sample catalogue. Existing HTML deployment stays live pending approved cutover.

Sprint 2 decisions (2026-12-12):

- ADR-007: `/api` replaces preliminary `/v1`; adapt snake_case/lowercase API to established UI. Contact uses the enquiry transaction with zero items.
- ADR-008: HTTP Supabase SDK only. Verified user-token clients retain RLS; server secret limited to submission/events/retention RPCs. Admin bootstrap requires authorised SQL.
- ADR-009: `is_active` means published, independent from planned availability. Real adapters are default; mock mode requires an explicit development/preview flag.
- ADR-010: PKCE and fixed same-origin callbacks; provider owns credentials/refresh. Optional tracking requires opt-in and excludes development/admin. Raw retention initially 90 days; aggregates remain Sprint 3.
- ADR-011: PostgreSQL transaction and request UUID idempotency. Production public writes fail closed without Turnstile/rate bindings. Rate limits are approximate per Cloudflare location, not globally precise.

| ID      | Decision                                                                               | Rationale                                                                           |
| ------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| ADR-001 | One npm workspace with frontend and deferred backend and Supabase folders              | Reproducible installation and a clear migration path                                |
| ADR-002 | Strict React/Vite SPA and TanStack Query adapters                                      | Fast local builds and independent replacement of the mock layer                     |
| ADR-003 | Memory-only preview identities and sample data, disabled in ordinary production builds | Avoid real user data and production privilege grants                                |
| ADR-004 | Public catalogue content and visible mock submissions in Sprint 1                      | Product discovery remains available before integrations                             |
| ADR-005 | Local optimized imagery and self-hosted fonts                                          | Predictable asset loading and no third-party font requests                          |
| ADR-006 | No verified stock, facility, certification or capacity claims                          | Source lists products as under development and labels facility imagery illustrative |
