import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import type { AnalyticsReport } from "../../shared/analytics";

// Real embedded PostgreSQL, real role switches and RLS. Does not verify managed Supabase Auth/PostgREST.
const customer = "11111111-1111-4111-8111-111111111111",
  other = "22222222-2222-4222-8222-222222222222",
  admin = "33333333-3333-4333-8333-333333333333";
const product = "44444444-4444-4444-8444-444444444444",
  draft = "55555555-5555-4555-8555-555555555555";
let db: PGlite;
const payload = (productId: string | null = product) => ({
  kind: "wholesale",
  contact_name: "Local Test Buyer",
  company_name: "Example Test Kitchens",
  business_type: "Restaurant or hotel",
  email: "buyer@example.test",
  phone: "+91 12345 67890",
  city: "Vadodara",
  state: "Gujarat",
  order_frequency: "Weekly",
  additional_requirements: "",
  privacy_accepted: true,
  request_key: crypto.randomUUID(),
  items: [
    {
      product_id: productId,
      product_name: productId ? "untrusted name" : "Other / to discuss",
      quantity: 5,
      unit: "kg",
      frequency: "Weekly",
    },
  ],
});
async function asRole(
  role: "anon" | "authenticated" | "service_role",
  user: string | null,
  sql: string,
  params: unknown[] = [],
) {
  await db.exec(`reset role; set role ${role};`);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    user ?? "",
  ]);
  try {
    return await db.query(sql, params);
  } finally {
    try {
      await db.exec("reset role;");
    } catch {
      /* Caller rolls back an intentionally failed transaction. Preserve the original error. */
    }
  }
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create schema auth; grant usage on schema auth,public to anon,authenticated,service_role;
    create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant execute on function auth.uid() to anon,authenticated,service_role;`);
  await db.exec(
    readFileSync(
      new URL(
        "../../supabase/migrations/202612120001_sprint02.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.query(
    "insert into auth.users(id,email,raw_user_meta_data) values ($1,'buyer@example.test','{\"full_name\":\"Test Buyer\",\"role\":\"admin\"}'),($2,'other@example.test','{}'),($3,'admin@example.test','{}')",
    [customer, other, admin],
  );
  await db.query("update public.profiles set role='admin' where id=$1", [
    admin,
  ]);
  await db.query(
    "insert into public.products(id,name,slug,description,category,is_active) values ($1,'Published Test','published-test','Illustrative published test product.','Fresh mushrooms',true),($2,'Draft Test','draft-test','Illustrative unpublished test product.','Dried mushrooms',false)",
    [product, draft],
  );
  await db.exec(
    readFileSync(
      new URL(
        "../../supabase/migrations/202612120002_sprint03.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
}, 60000);
afterAll(async () => {
  await db?.close();
});
describe("actual local migration, grants, RLS and transactions", () => {
  it("enables RLS on all application tables", async () => {
    const result = await db.query<{ relrowsecurity: boolean }>(
      "select relrowsecurity from pg_class where oid in ('public.profiles'::regclass,'public.products'::regclass,'public.enquiries'::regclass,'public.enquiry_items'::regclass,'public.activity_events'::regclass)",
    );
    expect(result.rows).toHaveLength(5);
    expect(result.rows.every((row) => row.relrowsecurity)).toBe(true);
  });
  it("defaults metadata admin claims to customer; permits own profile fields only", async () => {
    expect(
      (
        await asRole(
          "authenticated",
          customer,
          "select role from public.profiles",
        )
      ).rows,
    ).toEqual([{ role: "customer" }]);
    await asRole(
      "authenticated",
      customer,
      "update public.profiles set full_name='Updated Test Buyer' where id=$1",
      [customer],
    );
    await expect(
      asRole(
        "authenticated",
        customer,
        "update public.profiles set role='admin' where id=$1",
        [customer],
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asRole(
        "authenticated",
        customer,
        "update public.profiles set email='spoof@example.test' where id=$1",
        [customer],
      ),
    ).rejects.toThrow(/permission denied/);
    expect(
      (
        await asRole(
          "authenticated",
          customer,
          "select id from public.profiles where id=$1",
          [other],
        )
      ).rows,
    ).toHaveLength(0);
  });
  it("hides drafts from anonymous/customers, permits trusted admin publication", async () => {
    expect(
      (await asRole("anon", null, "select id from public.products")).rows,
    ).toEqual([{ id: product }]);
    expect(
      (
        await asRole(
          "authenticated",
          customer,
          "select id from public.products where id=$1",
          [draft],
        )
      ).rows,
    ).toHaveLength(0);
    expect(
      (await asRole("authenticated", admin, "select id from public.products"))
        .rows,
    ).toHaveLength(2);
    await expect(
      asRole(
        "authenticated",
        customer,
        "insert into public.products(name,slug,description,category) values ('Forbidden','forbidden','Forbidden test product.','Fresh mushrooms')",
      ),
    ).rejects.toThrow(/row-level security/);
    await asRole(
      "authenticated",
      admin,
      "update public.products set is_active=false where id=$1",
      [product],
    );
    expect(
      (
        await asRole(
          "anon",
          null,
          "select id from public.products where id=$1",
          [product],
        )
      ).rows,
    ).toHaveLength(0);
    await asRole(
      "authenticated",
      admin,
      "update public.products set is_active=true where id=$1",
      [product],
    );
  });
  it("creates guest/owned enquiries atomically, snapshots trusted names and replays once", async () => {
    const input = payload();
    const first = await asRole(
      "service_role",
      null,
      "select public.create_enquiry($1::jsonb,$2::uuid,null) as receipt",
      [JSON.stringify(input), customer],
    );
    const replay = await asRole(
      "service_role",
      null,
      "select public.create_enquiry($1::jsonb,$2::uuid,null) as receipt",
      [JSON.stringify(input), customer],
    );
    expect(first.rows).toEqual(replay.rows);
    await expect(
      asRole(
        "service_role",
        null,
        "select public.create_enquiry($1::jsonb,$2::uuid,null)",
        [JSON.stringify({ ...input, contact_name: "Changed Buyer" }), customer],
      ),
    ).rejects.toThrow(/Request key mismatch/);
    await asRole(
      "service_role",
      null,
      "select public.create_enquiry($1::jsonb,null,null)",
      [JSON.stringify(payload(null))],
    );
    expect(
      (
        await asRole(
          "authenticated",
          customer,
          "select product_name from public.enquiry_items",
        )
      ).rows,
    ).toEqual([{ product_name: "Published Test" }]);
    expect(
      (await asRole("authenticated", other, "select id from public.enquiries"))
        .rows,
    ).toHaveLength(0);
    expect(
      (
        await asRole(
          "authenticated",
          other,
          "select id from public.enquiry_items",
        )
      ).rows,
    ).toHaveLength(0);
    expect(
      (
        await asRole(
          "authenticated",
          customer,
          "select id from public.enquiries",
        )
      ).rows,
    ).toHaveLength(1);
    await expect(
      asRole("anon", null, "select * from public.enquiries"),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asRole(
        "authenticated",
        customer,
        "select public.create_enquiry($1::jsonb,null,null)",
        [JSON.stringify(payload())],
      ),
    ).rejects.toThrow(/permission denied/);
    await asRole(
      "authenticated",
      customer,
      "update public.enquiries set status='converted'",
    );
    // An UPDATE filtered by RLS may legitimately affect zero rows instead of throwing.
    expect(
      (
        await asRole(
          "authenticated",
          customer,
          "select status from public.enquiries",
        )
      ).rows,
    ).toEqual([{ status: "new" }]);
  });
  it("rolls back the enquiry and earlier items on invalid later item, draft or conversion", async () => {
    const before = await db.query<{ count: string }>(
      "select count(*)::text from public.enquiries",
    );
    const input = payload();
    for (const value of [
      { ...input, items: [...input.items, { ...input.items[0], quantity: 0 }] },
      payload(draft),
      { ...payload(), items: [] },
    ])
      await expect(
        asRole(
          "service_role",
          null,
          "select public.create_enquiry($1::jsonb,null,null)",
          [JSON.stringify(value)],
        ),
      ).rejects.toThrow();
    await expect(
      asRole(
        "service_role",
        null,
        "select public.create_enquiry($1::jsonb,null,$2::jsonb)",
        [
          JSON.stringify(payload()),
          JSON.stringify({
            session_id: crypto.randomUUID(),
            page_path: "/admin",
          }),
        ],
      ),
    ).rejects.toThrow();
    expect(
      (await db.query("select count(*)::text from public.enquiries")).rows,
    ).toEqual(before.rows);
  });
  it("limits admin enquiry writes to status and grants no event reads", async () => {
    await asRole(
      "authenticated",
      admin,
      "update public.enquiries set status='contacted'",
    );
    await expect(
      asRole("authenticated", admin, "update public.enquiries set user_id=$1", [
        admin,
      ]),
    ).rejects.toThrow(/permission denied/);
    for (const role of ["anon", "authenticated"] as const)
      await expect(
        asRole(role, admin, "select * from public.activity_events"),
      ).rejects.toThrow(/permission denied/);
  });
  it("persists/deduplicates allowlisted events and server conversions only after success", async () => {
    const session = crypto.randomUUID();
    const event = {
      event_type: "product_view",
      session_id: session,
      page_path: "/products/published-test",
      product_id: product,
      metadata: { surface: "product" },
    };
    await asRole(
      "service_role",
      null,
      "select public.record_activity($1::jsonb,$2::uuid)",
      [JSON.stringify(event), customer],
    );
    await asRole(
      "service_role",
      null,
      "select public.record_activity($1::jsonb,$2::uuid)",
      [JSON.stringify(event), customer],
    );
    expect(
      (
        await db.query(
          "select event_type from public.activity_events where session_id=$1",
          [session],
        )
      ).rows,
    ).toEqual([{ event_type: "product_view" }]);
    await expect(
      asRole(
        "service_role",
        null,
        "select public.record_activity($1::jsonb,null)",
        [JSON.stringify({ ...event, event_type: "enquiry_submitted" })],
      ),
    ).rejects.toThrow();
    await expect(
      asRole(
        "service_role",
        null,
        "select public.record_activity($1::jsonb,null)",
        [
          JSON.stringify({
            ...event,
            metadata: { email: "private@example.test" },
          }),
        ],
      ),
    ).rejects.toThrow();
    const input = payload();
    const tracking = JSON.stringify({
      session_id: session,
      page_path: "/wholesale",
    });
    await asRole(
      "service_role",
      null,
      "select public.create_enquiry($1::jsonb,null,$2::jsonb)",
      [JSON.stringify(input), tracking],
    );
    await asRole(
      "service_role",
      null,
      "select public.create_enquiry($1::jsonb,null,$2::jsonb)",
      [JSON.stringify(input), tracking],
    );
    expect(
      (
        await db.query(
          "select event_type from public.activity_events where event_type='enquiry_submitted'",
        )
      ).rows,
    ).toHaveLength(1);
  });
  it("expires only events older than configurable retention", async () => {
    await db.exec(
      "update public.activity_events set created_at=now()-interval '91 days' where event_type='product_view'",
    );
    const result = await asRole(
      "service_role",
      null,
      "select public.purge_activity_events(90) as removed",
    );
    expect(result.rows).toEqual([{ removed: 1 }]);
    expect(
      (await db.query("select event_type from public.activity_events")).rows,
    ).toEqual([{ event_type: "enquiry_submitted" }]);
    await expect(
      asRole("service_role", null, "select public.purge_activity_events(0)"),
    ).rejects.toThrow();
  });
});

async function report(days = 7, top = 5): Promise<AnalyticsReport> {
  const result = await asRole(
    "authenticated",
    admin,
    "select public.admin_analytics($1,$2) as report",
    [days, top],
  );
  return (result.rows[0] as { report: AnalyticsReport }).report;
}
async function addEvent(
  session: string,
  type: string,
  at: string,
  options: { product?: string; source?: string; dedupe?: string } = {},
) {
  await db.query(
    "insert into public.activity_events(event_type,session_id,page_path,product_id,referrer_source,dedupe_key,created_at) values ($1,$2,'/wholesale',$3,$4,$5,$6)",
    [
      type,
      session,
      options.product ?? null,
      options.source ?? null,
      options.dedupe ?? crypto.randomUUID(),
      at,
    ],
  );
}
describe("Sprint 3 actual PostgreSQL reports", () => {
  beforeEach(async () => {
    await db.exec(
      "begin; delete from public.activity_events; delete from public.enquiries; update public.profiles set created_at=now()-interval '100 days';",
    );
  });
  afterEach(async () => {
    await db.exec("rollback;");
  });
  it.each([7, 30, 90])(
    "zero fills %s IST dates and returns null conversion",
    async (days) => {
      const data = await report(days);
      expect(data).toMatchObject({
        visitors: 0,
        pageViews: 0,
        productViews: 0,
        users: 0,
        enquiries: 0,
        conversion: null,
        reportingTimezone: "Asia/Kolkata",
        products: [],
        sources: [],
      });
      expect(data.traffic).toHaveLength(days);
      expect(data.enquiryTrend).toHaveLength(days);
      expect(
        data.traffic.every(
          (p) => p.visitors === 0 && p.pageViews === 0 && p.productViews === 0,
        ),
      ).toBe(true);
      expect(data.funnel.map((s) => s.value)).toEqual([0, 0, 0, 0]);
      expect(data.funnel.every((s) => s.percentage === null)).toBe(true);
    },
  );
  it("uses half-open IST boundaries without UTC-day leakage", async () => {
    const { dateRange } = await report();
    expect(new Date(dateRange.from).toISOString().slice(11)).toBe(
      "18:30:00.000Z",
    );
    const at = Date.parse(dateRange.from);
    for (const time of [at - 1, at, at + 1, Date.parse(dateRange.to)])
      await addEvent(
        crypto.randomUUID(),
        "page_view",
        new Date(time).toISOString(),
      );
    const data = await report();
    expect(data.pageViews).toBe(2);
    expect(data.traffic[0].pageViews).toBe(2);
    expect(data.traffic[0].date).toBe(
      new Date(at + 19800000).toISOString().slice(0, 10),
    );
  });
  it("counts distinct conversion, ordered session funnel and first-source attribution", async () => {
    const start = Date.parse((await report()).dateRange.from);
    const at = (n: number) => new Date(start + n * 1000).toISOString();
    const a = crypto.randomUUID(),
      b = crypto.randomUUID(),
      c = crypto.randomUUID();
    await addEvent(a, "page_view", at(1), { source: "search" });
    await addEvent(a, "wholesale_view", at(2), { source: "social" });
    await addEvent(a, "enquiry_started", at(3));
    // b starts before interaction: it must not count in sequential stage 3.
    await addEvent(b, "enquiry_started", at(1), { source: "campaign" });
    await addEvent(b, "product_view", at(2), { product });
    await addEvent(c, "page_view", at(1));
    for (let n = 0; n < 2; n++) {
      const result = await asRole(
        "service_role",
        null,
        "select public.create_enquiry($1::jsonb,null,null) as receipt",
        [JSON.stringify(payload())],
      );
      const reference = (result.rows[0] as { receipt: { reference: string } })
        .receipt.reference;
      const lead = await db.query<{ id: string }>(
        "update public.enquiries set created_at=$1 where reference=$2 returning id",
        [at(4 + n), reference],
      );
      await addEvent(a, "enquiry_submitted", at(4 + n), {
        dedupe: "enquiry:" + lead.rows[0].id,
      });
    }
    // An unlinked event must never count as a persisted conversion.
    await addEvent(b, "enquiry_submitted", at(6));
    const data = await report();
    expect(data).toMatchObject({
      visitors: 3,
      enquiries: 2,
      conversion: 33.33,
    });
    expect(data.funnel.map((s) => s.value)).toEqual([3, 2, 1, 1]);
    expect(data.sources).toEqual(
      expect.arrayContaining([
        { name: "Organic search", value: 1 },
        { name: "Campaign", value: 1 },
        { name: "Direct or unknown", value: 1 },
      ]),
    );
    expect(data.sources.reduce((sum, s) => sum + s.value, 0)).toBe(
      data.visitors,
    );
    expect(data.enquiryProducts).toEqual([
      { name: "Published Test", value: 2 },
    ]);
  });
  it("counts customers without admins and reports historical inactive product top N", async () => {
    await db.exec("update public.profiles set created_at=now();");
    const at = new Date().toISOString();
    await addEvent(crypto.randomUUID(), "product_view", at, { product });
    await addEvent(crypto.randomUUID(), "product_view", at, { product });
    await addEvent(crypto.randomUUID(), "product_view", at, { product: draft });
    await db.query("update public.products set is_active=false where id=$1", [
      product,
    ]);
    const data = await report(7, 1);
    expect(data.users).toBe(2);
    expect(data.products).toEqual([
      { id: product, name: "Published Test", value: 2 },
    ]);
  });
  it("paginates sanitized activity with exact filters and bounds", async () => {
    const at = new Date().toISOString();
    for (let n = 0; n < 3; n++)
      await addEvent(crypto.randomUUID(), "whatsapp_clicked", at);
    await addEvent(crypto.randomUUID(), "product_view", at, { product });
    const result = await asRole(
      "authenticated",
      admin,
      "select public.admin_activity(7,2,2,'whatsapp_clicked') as activity",
    );
    const activity = (
      result.rows[0] as {
        activity: { items: unknown[]; total: number; page: number };
      }
    ).activity;
    expect(activity).toMatchObject({ total: 3, page: 2 });
    expect(activity.items).toHaveLength(1);
    expect(JSON.stringify(activity)).not.toMatch(
      /session_id|email|metadata|user_id|example.test/,
    );
    await expect(
      asRole(
        "authenticated",
        admin,
        "select public.admin_activity(7,0,20,null)",
      ),
    ).rejects.toThrow();
  });
  it("denies report execution to anon and customers and validates database inputs", async () => {
    for (const sql of [
      "select public.admin_analytics()",
      "select public.admin_activity()",
    ]) {
      await expect(asRole("anon", null, sql)).rejects.toThrow(
        /permission denied/,
      );
      // A failed PostgreSQL statement aborts the transaction; restore it for the next check.
      await db.exec("rollback; begin;");
      await expect(asRole("authenticated", customer, sql)).rejects.toThrow(
        /Administrator required/,
      );
      await db.exec("rollback; begin;");
    }
    await expect(report(365)).rejects.toThrow(/Invalid reporting/);
  });
});
