# Product requirements

The site serves Krishna Narmada Agro Solutions Pvt. Ltd. in Chhota Udepur, Gujarat. Its primary goal is qualified wholesale enquiries and its secondary goals are product discovery, trust, voluntary account registration and direct WhatsApp contact.

| Persona                                          | Need                                                 |
| ------------------------------------------------ | ---------------------------------------------------- |
| Restaurant, hotel or cloud kitchen               | Discuss recurring quantities and preparation needs   |
| Wholesaler, distributor, supermarket or retailer | Understand product formats, packaging and sourcing   |
| Processor or institutional buyer                 | Specify quantities, uses and delivery location       |
| Retail visitor                                   | Browse products and speak with the business          |
| Company sales or operations staff                | Triage enquiries and maintain the public catalogue   |
| Company leadership                               | Understand aggregated traffic and enquiry conversion |

| ID      | Sprint | Requirement                                                                                                                                |
| ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| FR-001  | 1      | Public home, catalogue, product details, wholesale, farm, about, contact, legal and error routes. Browsing and enquiries require no login. |
| FR-002  | 1      | Search and filter products with conservative availability and clear next steps.                                                            |
| FR-003  | 1      | Validate multi-product wholesale and general contact enquiries via visibly simulated adapters.                                             |
| FR-004  | 1      | Preview sign-in, registration, recovery, protected account, history and logout.                                                            |
| FR-005  | 1      | Guarded admin overview, user search/details, enquiry triage and product editing using explicit mock modes.                                 |
| FR-006  | 2      | Hono REST API, PostgreSQL migrations, Supabase Auth, server-side authorization, product management and enquiry workflow.                   |
| FR-007  | 3      | Privacy-reviewed first-party analytics ingestion, aggregate dashboard, conversion reporting, public prerender and launch readiness.        |
| NFR-001 | All    | Strict TS, clear service interfaces, validated inputs, privacy by default and reproducible builds.                                         |
| NFR-002 | All    | WCAG-oriented keyboard access, 320 px through desktop, reduced motion, performant media and route SEO.                                     |
| NFR-003 | All    | Verified names and contact details, cautious availability and no fabricated business claims.                                               |
| UI-001  | 1      | Editorial agrifood identity and a separate operational admin layout.                                                                       |

Sprint 2 prepares real contact handling, registration/verification emails, role enforcement, rate limits, migrations and retention. Sprint 3 defines event consent and retention, builds rollups, reviews metadata and deployment. Retail commerce remains a future discovery item. Payment, cart, inventory, fulfillment, chatbots and WhatsApp Business API are out of scope.

Sprint 2 refines FR-006 to include the Hono `/api` backend, managed Supabase Auth, persistent published catalogue and guest/owned enquiries, admin management, transactional submission, versioned schema and RLS. The supplied Sprint 2 request moves privacy-restricted event ingestion into this sprint (S2-07); FR-007 still reserves aggregation, reporting, public prerender and launch readiness for Sprint 3. The exact implementation/acceptance boundaries are in docs/specs/sprint-02/spec.md.

Sprint 3 implements FR-007 through S3-01?07 in docs/specs/sprint-03/spec.md: persisted PostgreSQL analytics, bounded admin reports/activity, real dashboard, role-aware identity/profile/logout, security/CI/public snapshot and operational deployment preparation. Launch acceptance stays separate from local code completion. No orders, revenue, stock, verified unique humans or paid capacity are inferred. Shared authenticated /profile retains role boundaries and supports read-only details; profile editing remains deferred.
