import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Explicitly opt in on an isolated, already migrated test project. No migrations or accounts are created here.
const enabled = process.env.RUN_LIVE_INTEGRATION === "true";
let publicDb: SupabaseClient,
  customer: SupabaseClient,
  other: SupabaseClient,
  admin: SupabaseClient,
  secret: SupabaseClient;
let customerId: string, productId: string, draftId: string;
const enquiryIds: string[] = [];
const sessionId = crypto.randomUUID();
const tag = "integration-" + crypto.randomUUID();
describe.skipIf(!enabled)(
  "live managed Supabase integration (isolated test project only)",
  () => {
    it("serves bounded admin reports and denies public/customer RPC reads", async () => {
      for (const db of [publicDb, customer]) {
        expect(
          (await db.rpc("admin_analytics", { p_days: 7, p_top: 5 })).error,
        ).not.toBeNull();
        expect(
          (
            await db.rpc("admin_activity", {
              p_days: 7,
              p_page: 1,
              p_page_size: 5,
            })
          ).error,
        ).not.toBeNull();
      }
      const report = await admin.rpc("admin_analytics", {
        p_days: 7,
        p_top: 5,
      });
      expect(report.error).toBeNull();
      expect(report.data.traffic).toHaveLength(7);
      expect(report.data.reportingTimezone).toBe("Asia/Kolkata");
      const activity = await admin.rpc("admin_activity", {
        p_days: 7,
        p_page: 1,
        p_page_size: 5,
      });
      expect(activity.error).toBeNull();
      expect(activity.data.items.length).toBeLessThanOrEqual(5);
    });
    beforeAll(async () => {
      const required = [
        "TEST_SUPABASE_URL",
        "TEST_SUPABASE_PUBLISHABLE_KEY",
        "TEST_SUPABASE_SECRET_KEY",
        "TEST_CUSTOMER_EMAIL",
        "TEST_CUSTOMER_PASSWORD",
        "TEST_OTHER_EMAIL",
        "TEST_OTHER_PASSWORD",
        "TEST_ADMIN_EMAIL",
        "TEST_ADMIN_PASSWORD",
      ];
      for (const name of required)
        if (!process.env[name])
          throw new Error(`Missing ${name}; use an isolated test project.`);
      const client = (key = process.env.TEST_SUPABASE_PUBLISHABLE_KEY!) =>
        createClient(process.env.TEST_SUPABASE_URL!, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
      publicDb = client();
      customer = client();
      other = client();
      admin = client();
      secret = client(process.env.TEST_SUPABASE_SECRET_KEY!);
      for (const [db, prefix] of [
        [customer, "TEST_CUSTOMER"],
        [other, "TEST_OTHER"],
        [admin, "TEST_ADMIN"],
      ] as const) {
        const { error } = await db.auth.signInWithPassword({
          email: process.env[prefix + "_EMAIL"]!,
          password: process.env[prefix + "_PASSWORD"]!,
        });
        expect(error?.message ?? null).toBeNull();
      }
      const { data } = await customer.auth.getUser();
      customerId = data.user!.id;
      for (const active of [true, false]) {
        const { data, error } = await admin
          .from("products")
          .insert({
            name: "Illustrative integration product",
            slug: tag + (active ? "-published" : "-draft"),
            description:
              "Isolated integration test product, not a commercial record.",
            category: "Fresh mushrooms",
            is_active: active,
          })
          .select("id")
          .single();
        expect(error?.message ?? null).toBeNull();
        if (active) productId = data!.id;
        else draftId = data!.id;
      }
    }, 30000);
    afterAll(async () => {
      if (!secret) return;
      await secret.from("activity_events").delete().eq("session_id", sessionId);
      if (enquiryIds.length)
        await secret.from("enquiries").delete().in("id", enquiryIds);
      if (productId || draftId)
        await secret
          .from("products")
          .delete()
          .in("id", [productId, draftId].filter(Boolean));
      for (const db of [customer, other, admin])
        await db?.auth.signOut({ scope: "local" });
    });
    it("hides unpublished products through direct Data API access", async () => {
      expect(
        (await publicDb.from("products").select("id").eq("id", draftId)).data,
      ).toEqual([]);
      expect(
        (await customer.from("products").select("id").eq("id", draftId)).data,
      ).toEqual([]);
      expect(
        (await admin.from("products").select("id").eq("id", draftId)).data,
      ).toHaveLength(1);
    });
    it("denies role promotion, guest private reads and raw event reads", async () => {
      expect(
        (
          await customer
            .from("profiles")
            .update({ role: "admin" })
            .eq("id", customerId)
        ).error,
      ).not.toBeNull();
      expect(
        (await publicDb.from("enquiries").select("id")).error,
      ).not.toBeNull();
      expect(
        (await customer.from("activity_events").select("id")).error,
      ).not.toBeNull();
    });
    it("persists atomic enquiries, enforces ownership and rejects invalid later items", async () => {
      const payload = {
        kind: "wholesale",
        contact_name: "Integration Test Buyer",
        company_name: "Example Integration Company",
        business_type: "Other",
        email: "integration@example.test",
        phone: "+91 12345 67890",
        city: "Test City",
        state: "Test State",
        order_frequency: "To discuss",
        additional_requirements: "Isolated test only.",
        privacy_accepted: true,
        request_key: crypto.randomUUID(),
        items: [
          {
            product_id: productId,
            product_name: "untrusted",
            quantity: 1,
            unit: "kg",
            frequency: "To discuss",
          },
        ],
      };
      const result = await secret.rpc("create_enquiry", {
        p_payload: payload,
        p_user_id: customerId,
        p_tracking: { session_id: sessionId, page_path: "/wholesale" },
      });
      expect(result.error?.message ?? null).toBeNull();
      const created = await secret
        .from("enquiries")
        .select("id")
        .eq("reference", result.data.reference)
        .single();
      const ownedId = created.data!.id;
      enquiryIds.push(ownedId);
      expect(
        (await customer.from("enquiries").select("id").eq("id", ownedId)).data,
      ).toHaveLength(1);
      expect(
        (await other.from("enquiries").select("id").eq("id", ownedId)).data,
      ).toEqual([]);
      expect(
        (
          await other
            .from("enquiry_items")
            .select("id")
            .eq("enquiry_id", ownedId)
        ).data,
      ).toEqual([]);
      const bad = {
        ...payload,
        request_key: crypto.randomUUID(),
        items: [...payload.items, { ...payload.items[0], quantity: 0 }],
      };
      expect(
        (
          await secret.rpc("create_enquiry", {
            p_payload: bad,
            p_user_id: null,
            p_tracking: null,
          })
        ).error,
      ).not.toBeNull();
      expect(
        (
          await secret
            .from("enquiries")
            .select("id")
            .eq("request_key", bad.request_key)
        ).data,
      ).toEqual([]);
      expect(
        (
          await secret
            .from("activity_events")
            .select("event_type")
            .eq("session_id", sessionId)
        ).data,
      ).toEqual([{ event_type: "enquiry_submitted" }]);
    });
  },
);
