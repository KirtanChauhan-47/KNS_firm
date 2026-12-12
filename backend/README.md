# Backend

Hono/strict TypeScript Worker. Routes parse bounded Zod inputs; middleware verifies Supabase users and trusted profile roles; services implement public submission/Turnstile; repositories isolate HTTP data access. Admin and owned reads retain user-token RLS. Secret clients are limited to transactional submissions, events and scheduled retention. No request/body/token logging is enabled.

See the root README for complete project, SMTP, admin, secret and localhost setup. Run from the root: npm.cmd run dev:backend. Local Wrangler secrets belong in ignored backend/.dev.vars (copy its example). npm.cmd run build -w backend is a dry run only. Missing production abuse controls fail closed. Admin analytics/activity call guarded bounded PostgreSQL report functions after both migrations are applied. Production dry run explicitly targets env.production; staging/deployment instructions are in docs/DEPLOYMENT.md.

Tests: npm.cmd run test -w backend; optional managed test project checks: npm.cmd run test:integration. Embedded SQL tests prove local PostgreSQL behavior, not live Supabase behavior.
