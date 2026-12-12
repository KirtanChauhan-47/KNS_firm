import { supabase } from "../config/supabase";
import type {
  Bindings,
  Enquiry,
  Page,
  Product,
  Profile,
  Repository,
} from "../types/index";
import { ApiError, databaseError } from "../utils/errors";
import type { AnalyticsReport, ActivityEntry } from "../../../shared/analytics";

const profileFields =
  "id,full_name,company_name,phone,email,role,created_at,updated_at";
const enquiryFields =
  "id,reference,user_id,kind,contact_name,company_name,business_type,email,phone,city,state,order_frequency,additional_requirements,status,created_at,updated_at,items:enquiry_items(id,product_id,product_name,quantity,unit,frequency)";
const safeSearch = (value: string) =>
  value.replace(/[^\p{L}\p{N}\s@.+-]/gu, " ").trim();
export function createRepository(env: Bindings, token?: string): Repository {
  const db = supabase(env, token);
  function page<T>(
    data: unknown,
    count: number | null,
    query: { page: number; pageSize: number },
  ): Page<T> {
    return {
      items: data as T[],
      total: count ?? 0,
      page: query.page,
      pageSize: query.pageSize,
    };
  }
  return {
    async analytics(query) {
      const { data, error } = await db.rpc("admin_analytics", {
        p_days: Number(query.range.slice(0, -1)),
        p_top: query.top,
      });
      databaseError(error);
      const report = data as AnalyticsReport;
      return {
        ...report,
        availability: {
          ...report.availability,
          trackingEnabled:
            env.TRACKING_ENABLED === "true" &&
            !["development", "test"].includes(env.APP_ENV ?? ""),
          retentionDays: Number(env.EVENT_RETENTION_DAYS ?? 90),
        },
      };
    },
    async activity(query) {
      const { data, error } = await db.rpc("admin_activity", {
        p_days: Number(query.range.slice(0, -1)),
        p_page: query.page,
        p_page_size: query.pageSize,
        p_type: query.type ?? null,
      });
      databaseError(error);
      return data as Page<ActivityEntry>;
    },
    async profile(id) {
      const { data, error } = await db
        .from("profiles")
        .select(profileFields)
        .eq("id", id)
        .maybeSingle();
      databaseError(error);
      return data as Profile | null;
    },
    async products(query, admin) {
      let request = db.from("products").select("*", { count: "exact" });
      if (!admin) request = request.eq("is_active", true);
      else if (query.publication)
        request = request.eq("is_active", query.publication === "published");
      if (query.category) request = request.eq("category", query.category);
      const search = safeSearch(query.search ?? "");
      if (search)
        request = request.or(
          `name.ilike.%${search}%,description.ilike.%${search}%`,
        );
      const { data, error, count } = await request
        .order("name")
        .order("id")
        .range(
          (query.page - 1) * query.pageSize,
          query.page * query.pageSize - 1,
        );
      databaseError(error);
      return page<Product>(data, count, query);
    },
    async product(slug) {
      const { data, error } = await db
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      databaseError(error);
      return data as Product | null;
    },
    async saveProduct(input, id) {
      const { data, error } = await (
        id
          ? db.from("products").update(input).eq("id", id)
          : db.from("products").insert(input)
      )
        .select("*")
        .maybeSingle();
      databaseError(error);
      if (!data) throw new ApiError(404, "NOT_FOUND", "Product not found.");
      return data as Product;
    },
    async enquiries(query, ownerId) {
      let request = db
        .from("enquiries")
        .select(enquiryFields, { count: "exact" });
      if (ownerId) request = request.eq("user_id", ownerId);
      if (query.status) request = request.eq("status", query.status);
      if (query.from)
        request = request.gte("created_at", query.from + "T00:00:00Z");
      if (query.to)
        request = request.lt(
          "created_at",
          new Date(
            Date.parse(query.to + "T00:00:00Z") + 86400000,
          ).toISOString(),
        );
      const search = safeSearch(query.search ?? "");
      if (search)
        request = request.or(
          `reference.ilike.%${search}%,contact_name.ilike.%${search}%,company_name.ilike.%${search}%,email.ilike.%${search}%`,
        );
      const { data, error, count } = await request
        .order("created_at", { ascending: false })
        .order("id")
        .range(
          (query.page - 1) * query.pageSize,
          query.page * query.pageSize - 1,
        );
      databaseError(error);
      return page<Enquiry>(data, count, query);
    },
    async enquiry(id) {
      const { data, error } = await db
        .from("enquiries")
        .select(enquiryFields)
        .eq("id", id)
        .maybeSingle();
      databaseError(error);
      return data as Enquiry | null;
    },
    async setStatus(id, status) {
      const { data, error } = await db
        .from("enquiries")
        .update({ status })
        .eq("id", id)
        .select(enquiryFields)
        .maybeSingle();
      databaseError(error);
      if (!data) throw new ApiError(404, "NOT_FOUND", "Enquiry not found.");
      return data as Enquiry;
    },
    async users(query) {
      let request = db
        .from("profiles")
        .select(profileFields, { count: "exact" });
      const search = safeSearch(query.search ?? "");
      if (search)
        request = request.or(
          `full_name.ilike.%${search}%,company_name.ilike.%${search}%,email.ilike.%${search}%`,
        );
      const { data, error, count } = await request
        .order("created_at", { ascending: false })
        .order("id")
        .range(
          (query.page - 1) * query.pageSize,
          query.page * query.pageSize - 1,
        );
      databaseError(error);
      return page<Profile>(data, count, query);
    },
  };
}
