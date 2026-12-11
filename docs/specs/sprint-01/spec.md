# Sprint 1 functional specification

- FR-001. Public routes at /, /products, /products/:slug, /wholesale, /our-farm, /about, /contact, /privacy, /terms and /404 with a catch-all. Contact details come from the company's current site. Legal pages are drafts.
- FR-002. Catalogue has search, category filters, detail pages, related items, user-facing availability and product-prefilled quote links. Fresh oyster mushrooms are an enquiry topic. The existing site marks its range under development, so availability is never shown as confirmed.
- FR-003. Anonymous forms validate input, repeat a structured product requirement and display loading, success and failure. Submissions are simulated, ephemeral and clearly labelled.
- FR-004. /login, /register, /forgot-password, /reset-password, /account and /account/enquiries use explicit development or preview sessions. Accounts and admin have separate role guards. Preview authentication uses fixed synthetic identities. No mock passwords or credentials are stored.
- FR-005. /admin, /admin/users, /admin/enquiries and /admin/products use gated adapters. Dashboard shows six KPIs, traffic, product interest, traffic mix, funnel and activity across three periods. Zero data is the default. User search/details and pagination, enquiry filtering/status edits, and product add/edit with image preview operate on memory-backed data.
- NFR-001. Six typed service contracts, centralized environment, business contact data, query keys and error handling. Non-preview builds disable mock auth and admin privileges; catalogue and simulated forms remain accessible.
- NFR-002. Reduced motion, keyboard controls, route focus, labeled inputs, dialog semantics, lazy media, route metadata, robots and sitemap. No SSR.
- NFR-003. Founder, broad business context and contact details from [the current company site](https://krishnanarmadaagro.com/). Availability, capacity, certifications, facility operational status and supply terms require independent confirmation.
- UI-001. Editorial warm cream and forest design with original artwork and a compact dashboard.

See [acceptance.md](acceptance.md) for verification and [plan.md](plan.md) for architecture sequence.
