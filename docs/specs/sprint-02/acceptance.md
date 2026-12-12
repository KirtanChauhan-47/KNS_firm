# Sprint 2 acceptance

Local implementation is complete. Live acceptance is blocked, so the external requirements are not marked complete.

| Check            | Requirements   | Evidence                                                                                                                   | Status                                                  |
| ---------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Baseline         | S2-01          | Unchanged frontend typecheck/lint/12 tests/build                                                                           | Passed                                                  |
| API security     | S2-01,03,06,09 | Invalid/expired token, provider verification boundary, role, CORS/body/validation/pagination/error/Turnstile/binding tests | Passed locally                                          |
| Catalogue        | S2-04,08       | Publication filters, real SQL RLS, admin CRUD API, production no-fallback/browser tests                                    | Passed locally                                          |
| Enquiries        | S2-05          | Guest/verified identity, quantity/ownership/status, real SQL transaction rollback/idempotency and forms                    | Passed locally                                          |
| Activity         | S2-07          | Strict metadata, server-only conversion, consent/dedupe/retention, nonblocking optional failures                           | Passed locally                                          |
| Frontend         | S2-03,08       | Auth/adapters, keyboard/responsive/reduced-motion, unavailable analytics                                                   | Passed: all seven final browser scenarios               |
| Build            | S2-10          | Root verify on Node 24.24: 67 tests, strict types, lint, Vite and Worker dry run                                           | Passed on final rerun                                   |
| Local runtime    | S2-01          | Actual Wrangler startup and HTTP health/config/auth/CORS                                                                   | Passed                                                  |
| Local PostgreSQL | S2-02,04–07    | Actual migration/grants/RLS/ownership/drafts/atomicity/events/retention using embedded PostgreSQL                          | Passed; not managed Supabase                            |
| Live database    | S2-02,04–07    | Applied managed migrations and real Data API/persistence/concurrency                                                       | **Blocked: no configured Supabase project credentials** |
| Live auth/abuse  | S2-03,09       | Real verification/recovery/expiry/admin, Turnstile/rate/retention schedule                                                 | **Blocked: external configuration unavailable**         |
| Handover         | S2-10          | Setup/startup/results/limitations documented; local commit                                                                 | Docs complete; local commit subject in handover         |

No live integration success, SMTP delivery, production capacity, domain migration or deployment is claimed. See handover for exact boundaries.
