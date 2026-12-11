# Decisions

| ID      | Decision                                                                               | Rationale                                                                           |
| ------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| ADR-001 | One npm workspace with frontend and deferred backend and Supabase folders              | Reproducible installation and a clear migration path                                |
| ADR-002 | Strict React/Vite SPA and TanStack Query adapters                                      | Fast local builds and independent replacement of the mock layer                     |
| ADR-003 | Memory-only preview identities and sample data, disabled in ordinary production builds | Avoid real user data and production privilege grants                                |
| ADR-004 | Public catalogue content and visible mock submissions in Sprint 1                      | Product discovery remains available before integrations                             |
| ADR-005 | Local optimized imagery and self-hosted fonts                                          | Predictable asset loading and no third-party font requests                          |
| ADR-006 | No verified stock, facility, certification or capacity claims                          | Source lists products as under development and labels facility imagery illustrative |
