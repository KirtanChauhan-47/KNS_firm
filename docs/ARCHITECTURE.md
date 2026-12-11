# Architecture

Sprint 1 is a Vite SPA served as static assets. React Router matches public, account and admin routes. TanStack Query calls typed service interfaces. Public product records and form simulations use a local adapter; protected data and preview identities require an explicit runtime mode. Preview data is memory-only and is cleared when the page reloads. Bundle guards protect UI access only.

Sprint 2 targets Cloudflare Pages → Hono on Cloudflare Workers → Supabase PostgreSQL and Auth. Supabase Auth issues short-lived sessions. Hono verifies tokens and enforces roles and ownership server-side for every protected endpoint. PostgreSQL row-level security constrains direct access. Public reads expose active catalogue items, and anonymous submissions use server validation, rate limiting and idempotency. Private diagnostics omit contact details.

Sprint 3 introduces consent-aware events with aggregate metrics and expiry, and prerenders indexable public routes at build time. Admin charts fetch read models. No SSR server is planned.
