# Preliminary API contract

Sprint 2 target: /v1 with JSON and bearer access tokens on protected endpoints. The frontend services are the consumer-facing typed boundary. Lists return items, total, page and pageSize. Error shape is { error: { code, message, fieldErrors?, requestId? } }. Use HTTP 400 for invalid input, 401 for missing session, 403 for disallowed roles, 404 for missing resources, 409 for conflicts and 429 for rate limits.

| Method and path                                                      | Access   | Request / response                                                                |
| -------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------- |
| GET /products, GET /products/:slug                                   | Public   | Search and category, or active product details                                    |
| POST /enquiries                                                      | Public   | Buyer/contact fields, requirement lines, acknowledgement / reference, submittedAt |
| POST /contact                                                        | Public   | Name, email, optional phone, message, acknowledgement / reference, submittedAt    |
| GET /me, GET /me/enquiries                                           | Customer | Profile and paginated owned enquiries                                             |
| GET /admin/users, GET /admin/users/:id                               | Admin    | Search, pagination and public-to-staff profile fields                             |
| GET /admin/enquiries, PATCH /admin/enquiries/:id                     | Admin    | Search and status filter / validated status update                                |
| GET /admin/products, POST /admin/products, PATCH /admin/products/:id | Admin    | Product record, visibility, category, image, availability                         |
| GET /admin/analytics, GET /admin/activity                            | Admin    | 7/30/90 day ranges and aggregates or cursor-based activity                        |

Supabase Auth handles sign-in, registration/verification and recovery. Hono checks role and ownership on every protected call. Finalize idempotency keys, pagination, image upload policy and rate limits in Sprint 2.
