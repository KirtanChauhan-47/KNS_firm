# Sprint 2 specification

Authorised by the supplied Sprint 2 request (2026-12-12). Implement locally; no push or deployment. Read the constitution, canonical specs and Sprint 1 handover first.

## Baseline and drift

Backend/database are placeholders. Every frontend service uses mocks, including production public products/forms. Account guards prohibit real production sessions. Replace preliminary `/v1` with `/api`; adapt title-case UI statuses and name-based product selection explicitly. Preserve the design system, keyboard access, 320 px layouts and reduced motion.

| ID    | Requirement                                                                                                                                                                                                 |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S2-01 | Strict Hono Worker workspace, Zod validation, `/api` envelopes, bounded pagination/body sizes, exact-origin CORS, safe errors.                                                                              |
| S2-02 | SQL migrations for profiles, products, enquiries/items, activity events; UTC timestamps, constraints, indexes, column privileges and RLS.                                                                   |
| S2-03 | Supabase registration/confirmation/login/session refresh/logout and PKCE recovery with fixed same-origin callbacks. Verify bearer with auth.getUser(token), then obtain trusted profile role.               |
| S2-04 | Published public catalogue search/category/pagination; admin create/update/unpublish via user-token RLS. Publication separate from planned availability.                                                    |
| S2-05 | Guest/customer wholesale/contact, atomic items and optional conversion event, request UUID idempotency, verified owner, paginated owned history and admin filters/details/status.                           |
| S2-06 | Admin user search/pagination; role checks server-side, SQL-only admin bootstrap, no client role assignment.                                                                                                 |
| S2-07 | Optional allowlisted events, strict metadata/routes, verified identity/server time, opt-in consent, tab-scoped random session, deduplication, exclude development/admin; configurable 90-day raw retention. |
| S2-08 | Real default adapters, TanStack Query states/invalidation, explicit isolated mock flag only. Analytics aggregation unavailable until Sprint 3; reserved endpoints return 501.                               |
| S2-09 | Public form Turnstile action/hostname verification, Cloudflare rate-limit bindings, production fails closed for missing controls. No in-memory distributed rate-limit claims.                               |
| S2-10 | Environment templates, illustrative product-only development seed, tests/browser smoke, setup and handover; local Git commit if possible.                                                                   |

UI stays camelCase/title-case; API/database use snake_case/lower-case enums. Contact persists as kind=contact with zero items. Wholesale has 1–10 items; null product means the explicitly labelled Other / to discuss requirement. Store product name snapshots. Image editing retains validated HTTPS/local references; uploads remain outside this request.

Public clients use publishable keys. Protected reads/admin writes forward verified user tokens and retain RLS. Server secret only serves submission/event/retention RPCs after explicit validation/authorization. No ORM, connection pools, custom auth, commerce, full analytics or deployment.

Live acceptance needs a configured Supabase project, migrations, Auth URLs/email and provisioned admin, plus Turnstile/rate bindings. Complete all independent work and report unavailable integration checks as blocked. Mock tests never prove real RLS.

Integration refinement: real product form options use stable product UUIDs, while explicit preview options retain names. This prevents duplicate product names from selecting the wrong database record. Optional event failures must never invalidate the normal website session.

Real profile records are labelled Registered in the UI. The API does not infer an account activity or email-verification status for administrative lists from the mere presence of a profile. Supabase owns verification state.
