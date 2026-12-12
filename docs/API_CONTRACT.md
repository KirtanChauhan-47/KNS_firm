# REST API contract — Sprint 3

Prefix `/api`. Success `{data:T}`; paginated data `{items,total,page,pageSize}`. Errors `{error:{code,message,details?}}`; details are paths/messages only. HTTP 400 validation, 401 token/session, 403 role/origin, 404 missing/unpublished, 409 conflict, 413 size, 415 content type, 429 abuse, 503 configuration/provider. No raw database errors.

| Method/path                | Access         | Contract                                                                                 |
| -------------------------- | -------------- | ---------------------------------------------------------------------------------------- |
| GET /health                | Public         | `{status:"ok"}`                                                                          |
| GET /auth/me               | Verified       | Trusted profile/role; no tokens                                                          |
| GET /products              | Public         | search <=120, category, page >=1 <=10000, pageSize 1–100 default 20; is_active=true only |
| GET /products/:slug        | Public         | Published product or 404                                                                 |
| POST /enquiries            | Guest/verified | Strict input below; 201 `{reference,created_at}`                                         |
| GET /enquiries/me          | Verified       | Paginated owned enquiries/items                                                          |
| POST /events               | Guest/verified | Strict event; 202 `{accepted:true}`; disabled/admin events not stored                    |
| GET /admin/users           | Admin          | Search/pagination, minimal profile fields                                                |
| GET /admin/enquiries       | Admin          | Search/status, from/to inclusive ISO dates, pagination                                   |
| GET /admin/enquiries/:id   | Admin          | UUID detail with items                                                                   |
| PATCH /admin/enquiries/:id | Admin          | `{status}` only                                                                          |
| GET /admin/products        | Admin          | Drafts/published, search/category/pagination                                             |
| POST /admin/products       | Admin          | Strict product, optional generated slug; 201                                             |
| PATCH /admin/products/:id  | Admin          | UUID, permitted product fields; unpublish instead of deletion                            |
| GET /admin/analytics       | Admin          | Bounded persisted analytics report; schema below                                         |
| GET /admin/activity        | Admin          | Paginated sanitized persisted activity; schema below                                     |

Registration/login/logout/recovery use Supabase directly. Bearers verified with auth.getUser(token); role from RLS profile. Invalid optional tokens fail, never downgrade to guest. Frontend maps snake_case/lowercase API to established UI models.

Product: id UUID, name 2–120, slug lowercase-hyphen <=140, short_description <=300, description 10–2000, category (existing four), image_url (HTTPS/local /images/ or empty), image_alt/caption <=180, specifications `{text,applications:string[]}`, packaging_information <=180, availability_status enquire/planned, is_active=false default, server timestamps. Planned labels are independent from publication.

Enquiry: `{kind,contact_name,company_name,business_type,email,phone,city,state,order_frequency,additional_requirements,privacy_accepted,items,request_key,turnstile_token,tracking?}`. kind wholesale/contact. Name 2–100, company <=120, email <=254, phone <=30 and 7–15 digits when present, city/state <=100, message <=1500; privacy true. Wholesale requires business/location/phone and 1–10 lines; contact requires message and zero lines. Items `{product_id:UUID|null,product_name,quantity,unit,frequency}`; quantity >0 <=1000000, kg/g/boxes/units; products must be published, null ID only for Other / to discuss. UUID request_key replay returns original receipt only for identical payload/owner; mismatch 409. Never accept user_id/status. Optional consented tracking `{session_id,page_path}` enables server-only conversion within the transaction. Turnstile action enquiry, allowed hostname.

Event: `{event_type,session_id,page_path,product_id?,referrer_source?,metadata?}`. Client types page_view/product_view/wholesale_view/enquiry_started/whatsapp_clicked/user_registered/user_login. enquiry_submitted is server-only. UUID session; known public paths without query/hash/account/admin. source direct/search/social/referral/campaign/other; metadata only `{surface?:navigation|product|wholesale|contact|auth}`. No arbitrary identity/time/PII. Server time/identity and deduplication. Events <=2 KiB, enquiries <=32 KiB, products <=16 KiB. Exact-origin CORS; production write rate bindings and form Turnstile required.

Admin product lists also accept publication=published|draft. This filter is applied server-side before pagination; public reads always require publication regardless of this filter.

## Admin reporting contracts

Both endpoints require a verified bearer, trusted admin profile and database admin predicate. Guests return 401 and customers 403. Queries use the user's token, never the service secret. Invalid parameters return 400; database/provider failure returns a safe 503 without sample fallback. Unknown query keys are rejected.

GET `/api/admin/analytics?range=30d&timezone=Asia%2FKolkata&top=5`: range `7d|30d|90d` defaults `30d`; timezone only `Asia/Kolkata`, default same; top integer 1–20, default 5. Success `{data:AnalyticsReport}`. Authoritative shared schema: [shared/analytics.ts](../shared/analytics.ts).

```ts
type Count = { name: string; value: number };
type AnalyticsReport = {
  dateRange: { range: "7d" | "30d" | "90d"; from: string; to: string };
  reportingTimezone: "Asia/Kolkata";
  generatedAt: string;
  visitors: number; // distinct tracked identifiers, not humans
  pageViews: number;
  productViews: number;
  users: number; // customer profiles created in window
  enquiries: number; // persisted enquiries, including contact messages
  conversion: number | null;
  traffic: {
    date: string;
    visitors: number;
    pageViews: number;
    productViews: number;
  }[];
  products: (Count & { id: string })[];
  sources: Count[]; // session counts, not percentages
  funnel: (Count & { percentage: number | null })[];
  enquiryStatus: Count[];
  enquiryBusinessTypes: Count[];
  enquiryProducts: Count[];
  enquiryTrend: { date: string; value: number }[];
  availability: {
    trackingEnabled: boolean;
    retentionDays: number;
    oldestEvent: string | null;
    limitations: string;
  };
};
```

Timestamps are RFC3339 UTC instants; dates are YYYY-MM-DD IST dates. Half-open intervals include partial today and exactly N zero-filled daily points. Source labels: Direct or unknown / Organic search / Social / Referral / Campaign / Other. Funnel stages and denominator are in [ANALYTICS.md](ANALYTICS.md). No growth/comparison fields are returned.

GET `/api/admin/activity?range=7d&page=1&pageSize=20&type=product_view`: range/timezone as above; page integer 1–10000 default 1; pageSize 1–100 default 20; optional type `user_registered|enquiry_submitted|product_view|whatsapp_clicked`. Success `{data:{items:ActivityEntry[],total:number,page:number,pageSize:number}}`. Each entry: `{id:string,createdAt:string,type:string,label:string}`; ID is type-prefixed UUID. Sort: createdAt descending, type and UUID ascending. Labels contain no customer identity or sensitive metadata. Registrations/enquiries come from authoritative tables, not duplicated telemetry.
