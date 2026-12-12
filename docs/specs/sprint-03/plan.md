# Sprint 3 implementation plan

1. Read canonical specs and local implementation; capture baseline and account cause.
2. Define shared aggregate response, SQL-only bounded reporting, metric semantics and acceptance before code. Add versioned migration with guarded admin report functions; retain no raw-event client grants. Use SECURITY DEFINER only because invoker clients intentionally cannot read raw events; check trusted role, empty search_path, revoke PUBLIC/anon execution.
3. Wire repository/API and real adapters; preserve Recharts design, add enquiry reports and independently paginated activity. Manual refresh, no polling.
4. Add one keyboard/touch disclosure for each header surface; shared /profile route behind authenticated guard. Keep /account history customer-only. Refetch trusted role on focus/mount and access-denied retry. Cancel and remove private queries when identity/role changes and after confirmed logout; show neutral query states.
5. Review existing security, retention, claims and deployment. Add tested hosting headers, CI and optional build-time public snapshots without live/sample fallback. Never prerender private pages or use real customer data.
6. Run root verify, meaningful SQL and browser smoke checks, integration suite only in isolated configured project, dependency audit and build audit. Record exact evidence, missing live checks, operational steps and costs. Commit locally if possible.

Deployment: keep one Pages app and one Worker. Staging uses separate Supabase project, explicit origins, secrets and Auth redirects. Manual SQL migration review, then temporary Worker and Pages URLs; final domain switch needs explicit approval and preserved old deployment/DNS rollback.

Security checklist: verified tokens/role; RLS/column grants; report execute grants; mass assignment/validation; SQL parameterization; bounded bodies/ranges/pages; CORS; server Turnstile and rate limits; safe errors/logs; no client secrets; preview stripping; fixed auth redirects; XSS/CSP; noindex private routes; optional analytics and retention; dependencies; backups and restore rehearsal.
