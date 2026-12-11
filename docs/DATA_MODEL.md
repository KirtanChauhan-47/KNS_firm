# Preliminary data model

| Relation                    | Principal fields and constraints                                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| profiles                    | auth.users UUID primary key, display name, optional company, role, account status, created_at                                                     |
| products                    | UUID, unique slug, name, category, description, application list, nullable packaging/specs, visibility, availability, media reference, timestamps |
| enquiries                   | UUID, unique reference, nullable owner, contact snapshot, type, city, state, status, consent timestamp and policy revision, timestamps            |
| enquiry_items               | UUID, enquiry FK, stable product reference plus name snapshot, positive numeric quantity, unit and frequency                                      |
| enquiry_status_events       | enquiry FK, actor FK, previous and new status, changed_at                                                                                         |
| analytics_events (Sprint 3) | event type, pseudonymous visit key, sanitized route/source, occurred_at, retention expiry                                                         |
| analytics_daily (Sprint 3)  | date, dimension and aggregate counts                                                                                                              |

Anonymous submissions remain unowned unless Sprint 2 introduces a verified linking flow. Do not grant history by matching an unverified email. Index slugs, enquiry owner/status/created_at and parent item keys. Commit RLS, constraints and retention policy alongside migrations; production sample records are prohibited.
