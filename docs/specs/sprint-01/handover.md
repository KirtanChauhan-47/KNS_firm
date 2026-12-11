# Sprint 1 handover

## Delivered

The public site includes a homepage, searchable and filterable mushroom catalogue, four product detail pages, wholesale, farm, about, contact, draft privacy and terms, and a catch-all error page. Wholesale enquiries support multiple product lines. Both enquiry forms simulate submissions and show a local reference. Published business email, telephone and WhatsApp links provide direct contact.

The account preview includes sign-in, registration, recovery, password visibility, account details, enquiry history and sign-out. The admin preview includes a zero-data dashboard, an explicit sample-data toggle, date ranges, traffic and conversion charts, recent activity, user search/details and pagination, enquiry filters and status transitions, and catalogue add/edit with active states and image preview.

## Repository and decisions

- `frontend/` contains the strict React/Vite SPA and focused Vitest suite. Page modules are split by route. Recharts loads with the admin overview.
- `frontend/src/services/` exposes a single adapter entry point, six typed interfaces and memory-backed implementations behind TanStack Query.
- `backend/` and `supabase/` hold Sprint 2 placeholders. `.github/workflows/frontend.yml` provides the frontend verification workflow.
- [Architecture and decisions](../../ARCHITECTURE.md) describe the Cloudflare and Supabase targets. [Decisions](../../DECISIONS.md) records tradeoffs.
- Preview users are fixed synthetic identities. In-memory buyer and admin changes clear on reload or logout. Non-preview production builds refuse to create mock sessions or grant admin privileges.
- Product and farm images were generated for this sprint, optimized as WebP, and identified as illustrative. The farm image does not depict a verified facility. The wordmark and icon are temporary.

## Run locally

Use Node.js 24.15+ within the 24.x LTS line or Node.js 22.22.2+ within the 22.x line.

```sh
npm ci
npm run dev
```

Visit http://localhost:3000. On the sign-in page, fill the buyer or admin demo and sign in. Turn on **Show sample data** to explore admin fixtures.

Run `npm run verify` for type checking, ESLint, Vitest and the ordinary production build. Run `npm run format:check` for formatting. To test a built preview, run `VITE_ENABLE_PREVIEW=true npm run build:preview` and `npm run preview`.

## Verification

- Reproduced dependency installation with `npm ci` on Node.js 24.22.3 and npm 11.19.1.
- Type checking, lint and production build passed.
- All 12 focused tests passed, covering catalogue filtering, form validation, login UI and access policy, dashboard zero state and adapter behavior.
- Headless Chromium loaded all public routes, each catalogue detail, both error paths, and the account and admin flows. The responsive sweep covered 320, 390, 768, 1440 and 1920 px. Smoke checks exercised keyboard navigation, quote prefilling, both forms, account recovery, role denial, chart ranges, user pagination, enquiry status updates and product add/edit.
- axe spot checks found zero WCAG A/AA violations on the homepage, wholesale validation, mobile contact and zero-data admin overview in the tested states.
- A separate ordinary production build refused access at every authentication, account and admin entry route. A locally served explicit preview build accepted the synthetic admin account and cleared it on reload.
- Visual inspection covered the desktop and mobile homepages and the desktop admin overview.

## Business review and known limitations

The existing website publishes the company name, Chhota Udepur location, founder name, two phone numbers, email and WhatsApp contact. Its product range is marked under development. That information informed this sprint and the business has not directly reconfirmed it. Product availability, packaging, lead times, supply geography, capacity, certifications, facility operating status, a street address and authentic company photography all require confirmation. No production or compliance figures from the old site were carried over.

Review public copy, imagery, contact details, confidentiality, and draft terms and privacy before launch. Review the catalogue and quote journey with buyers, and the admin workflows with the company sales team. Browser-based accessibility checks do not replace assistive-technology review.

The public build is a client-rendered SPA. Route metadata updates after JavaScript runs. Social crawlers and some search engines may see the shared HTML. Sprint 3 should prerender public pages from active catalogue data, generate per-route metadata and an updated sitemap, and configure genuine HTTP 404 responses where appropriate.

## Sprint 2 and external configuration

Finalize Hono REST, Supabase Postgres migrations and RLS, Supabase email authentication and recovery, server-side role and ownership checks, image uploads, validated enquiry delivery and idempotency. Add retention, rate limits, privacy review and client approval before handling real enquiries.

Later configuration includes the Cloudflare Pages project and Worker bindings, Supabase project and Auth callback URLs, verified email deliverability, production canonical domain, and public API base URL. Keep Supabase service credentials server-side. Live analytics and public launch remain scheduled for Sprint 3.
