# Supabase schema

Apply migrations in lexical order, explicitly, to a new/test Supabase project through SQL Editor. SQL is authoritative; no ORM-generated schema. See the root README for exact Auth URL, SMTP and SQL-only admin bootstrap steps. Never seed an administrator password or infer a role from user metadata.

The migration enables RLS on every application table and revokes public/anonymous/authenticated writes except permitted profile fields and admin operations. Anonymous reads expose published products only. A private fixed-search-path helper reads trusted roles. Service-only RPCs validate and atomically persist enquiries/items/optional conversions, deduplicate events and purge expired raw activity. Service credentials bypass RLS and remain Worker-only.

seed.development.sql is optional and separate from production migrations; it contains illustrative products only. Do not run it on production. Local PGlite tests use real SQL/roles/RLS with a minimal auth.uid stub; the live suite separately verifies managed Data API behavior when configured. Live integration is blocked until an external project is configured and tested.

Sprint 3: apply migrations/202612120002_sprint03.sql once after Sprint 2. It adds guarded admin reports and campaign/other coarse sources without new raw-event grants. Never rerun migration 1 on an existing schema. Review docs/DATA_MODEL.md, docs/ANALYTICS.md and docs/DEPLOYMENT.md for semantics, privilege rationale, backups and controlled deployment. No remote migration runs from verify/build.
