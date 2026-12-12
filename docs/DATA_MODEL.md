# Data model — Sprint 2

Authoritative SQL: supabase/migrations. UUID IDs, server UTC timestamptz. Supabase auth.users owns passwords/tokens.

| Table           | Invariants                                                                                                                                                                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| profiles        | auth.users FK cascade; full_name/company_name/phone, synchronized email, role customer/admin default customer, timestamps. Auth trigger ignores metadata role. Customer updates only name/company/phone.                                                                     |
| products        | Unique slug, bounded content/category/image/specifications, availability enquire/planned, is_active=false publication, timestamps.                                                                                                                                           |
| enquiries       | Unique random reference, nullable user FK set null, kind wholesale/contact, bounded contact/business snapshot, order_frequency/message, status new/contacted/qualified/quoted/converted/closed, privacy timestamp/revision, unique request_key and request_hash, timestamps. |
| enquiry_items   | Parent cascade, product FK restrict, name snapshot, positive bounded numeric quantity, allowed unit/frequency, created_at.                                                                                                                                                   |
| activity_events | Allowlisted type, UUID session, nullable user/product FKs set null, sanitized public path/source, restricted metadata, server time and dedupe key. No IP/token/form contents.                                                                                                |

RLS on every table, complemented by explicit table/column grants. Anonymous reads only published products. Customers read own profile/enquiries/items, update only allowed profile fields. Trusted admins read profiles/enquiries, create/update products and update only enquiry status with their user token. Raw events have no anon/authenticated privileges. Private fixed-search-path role helper prevents recursive profile policies. Client role assignment forbidden.

Service-only RPCs: create_enquiry atomically validates publication, inserts enquiry/items and optional conversion; request-key replay must match payload/owner. record_activity validates/deduplicates. purge_activity_events bounds retention to 1–365 days (initial 90). Worker secret restricted to these operations; no public execute grants. No guest ownership through email matching.

Indexes: product slug/public category; enquiry owner/status/date; item parent/product; event date/type/product/user/session. Daily scheduled Worker retention deletes expired raw events. Optional development seed is illustrative products only, separately applied. No automatic migration/seed/deployment; no customer/enquiry/analytics production fixtures.
