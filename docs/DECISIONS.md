# Decisions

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
