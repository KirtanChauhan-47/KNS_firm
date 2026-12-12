# Sprint 2 plan

1. Read canonical instructions/specs, inspect consumers, run unchanged frontend verification and identify drift.
2. Record requirements, `/api` contracts, schema constraints, privileges and acceptance before code.
3. Build Worker config/middleware/repositories/services/routes; then authoritative migrations, restricted transactions, seed and integration checks.
4. Integrate real adapters, auth lifecycle/recovery, forms/Turnstile, catalogue/account/admin, optional tracking and unavailable analytics.
5. Verify root typecheck/lint/tests/build and relevant browser flows; execute live checks only if configured.
6. Complete setup/handover, record actual evidence, commit locally if possible. Do not push/deploy.

Dependencies: schema before persistence, verified identity before admin, consent before tracking, external project before live acceptance. Root npm workspace/lockfile only. No parallel agents.

Validation refinement: use an embedded PostgreSQL test engine for real local migration/privilege/RLS/transaction checks without Docker. This is development-only and does not establish managed Supabase/Auth acceptance. Live checks remain separately blocked.
