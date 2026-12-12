import { test as base, expect, type Page } from "@playwright/test";
import type { AnalyticsReport, ActivityEntry } from "../../shared/analytics";
const customer = "11111111-1111-4111-8111-111111111111",
  admin = "22222222-2222-4222-8222-222222222222";
const created = "2026-12-12T00:00:00Z";
function token(id: string) {
  return [
    Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
      "base64url",
    ),
    Buffer.from(
      JSON.stringify({
        sub: id,
        exp: Math.floor(Date.now() / 1000) + 3600,
        role: "authenticated",
      }),
    ).toString("base64url"),
    "illustrative-signature",
  ].join(".");
}
function profile(id: string) {
  return {
    id,
    full_name: id === admin ? "Fixture Administrator" : "Fixture Buyer",
    company_name: "Illustrative Test Company",
    phone: "",
    email: id === admin ? "admin@example.test" : "buyer@example.test",
    role: id === admin ? "admin" : "customer",
    created_at: created,
    updated_at: created,
  };
}
export function fixtureProducts() {
  return Array.from({ length: 25 }, (_, i) => ({
    id: `44444444-4444-4444-8444-${String(i + 1).padStart(12, "0")}`,
    name: `Illustrative Product ${String(i + 1).padStart(2, "0")}`,
    slug: `illustrative-product-${i + 1}`,
    category: i % 2 ? "Dried mushrooms" : "Fresh mushrooms",
    short_description: "Illustrative browser fixture",
    description: "Illustrative test product for browser verification only.",
    image_url: "/images/fresh.webp",
    image_alt: "Illustrative oyster mushrooms",
    image_caption: "Illustrative test photography",
    specifications: { text: "To discuss", applications: ["Test use"] },
    packaging_information: "To discuss",
    availability_status: i % 2 ? "planned" : "enquire",
    is_active: true,
    created_at: created,
    updated_at: created,
  }));
}
export interface BrowserState {
  failAnalytics: boolean;
  failProfile: boolean;
  failLogout: boolean;
  expired: boolean;
  promoted: boolean;
  activity: ActivityEntry[];
  products: ReturnType<typeof fixtureProducts>;
  enquiries: Record<string, unknown>[];
  submissions: Record<string, unknown>[];
  events: unknown[];
  failProducts: boolean;
}
async function intercept(page: Page, state: BrowserState) {
  const users = Array.from({ length: 25 }, (_, i) => ({
    ...profile(customer),
    id: `33333333-3333-4333-8333-${String(i + 1).padStart(12, "0")}`,
    full_name: `Fixture Buyer ${i + 1}`,
  }));
  await page.route("**/auth/v1/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.pathname.endsWith("/logout"))
      return state.failLogout
        ? route.fulfill({
            status: 500,
            json: { msg: "Sign out temporarily unavailable." },
          })
        : route.fulfill({ status: 204 });
    if (url.pathname.endsWith("/recover") || url.pathname.endsWith("/signup"))
      return route.fulfill({
        json: { id: customer, email: "buyer@example.test", identities: [] },
      });
    const body = req.postDataJSON() as { email?: string } | null;
    const id = body?.email?.startsWith("admin") ? admin : customer;
    const user = {
      id,
      email: profile(id).email,
      aud: "authenticated",
      role: "authenticated",
      email_confirmed_at: created,
      created_at: created,
      app_metadata: { provider: "email" },
      user_metadata: { full_name: profile(id).full_name },
    };
    if (url.pathname.endsWith("/user")) return route.fulfill({ json: user });
    return route.fulfill({
      json: {
        access_token: token(id),
        refresh_token: "illustrative-refresh-token",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user,
      },
    });
  });
  await page.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname.replace(/^\/api/, ""),
      method = req.method();
    const bearer = req.headers().authorization ?? "";
    const owner = bearer.includes(token(admin))
      ? admin
      : bearer
        ? customer
        : null;
    // Compare decoded fixture subject rather than a changing exp value.
    let identity = owner;
    try {
      if (bearer)
        identity = JSON.parse(
          Buffer.from(bearer.split(".")[1], "base64url").toString(),
        ).sub;
    } catch {
      identity = null;
    }
    const ok = (data: unknown, status = 200) =>
      route.fulfill({ status, json: { data } });
    const error = (code: string, message: string, status: number) =>
      route.fulfill({ status, json: { error: { code, message } } });
    const pageValue = Number(url.searchParams.get("page") ?? 1),
      pageSize = Number(url.searchParams.get("pageSize") ?? 20),
      search = (url.searchParams.get("search") ?? "").toLowerCase();
    const paginated = (items: unknown[]) => ({
      items: items.slice((pageValue - 1) * pageSize, pageValue * pageSize),
      total: items.length,
      page: pageValue,
      pageSize,
    });
    if (path === "/auth/me")
      return state.failProfile
        ? error("SERVICE_UNAVAILABLE", "Profile temporarily unavailable.", 503)
        : identity && !state.expired
          ? ok({
              ...profile(identity),
              role:
                state.promoted && identity === customer
                  ? "admin"
                  : profile(identity).role,
            })
          : error("AUTH_REQUIRED", "Sign in.", 401);
    if (
      path.startsWith("/admin") &&
      identity !== admin &&
      !(state.promoted && identity === customer)
    )
      return error("FORBIDDEN", "Administrator access required.", 403);
    if (path === "/admin/analytics")
      return state.failAnalytics
        ? error("SERVICE_UNAVAILABLE", "Reports temporarily unavailable.", 503)
        : ok(
            fixtureAnalytics(
              Number((url.searchParams.get("range") ?? "30d").slice(0, -1)),
            ),
          );
    if (path === "/admin/activity") {
      const type = url.searchParams.get("type");
      return ok(
        paginated(state.activity.filter((item) => !type || item.type === type)),
      );
    }
    if (path === "/products" || path === "/admin/products") {
      if (state.failProducts)
        return error(
          "SERVICE_UNAVAILABLE",
          "Catalogue is temporarily unavailable.",
          503,
        );
      if (method === "POST") {
        const input = req.postDataJSON();
        const record = {
          ...fixtureProducts()[0],
          ...input,
          id: "55555555-5555-4555-8555-555555555555",
          slug: "browser-created-product",
        };
        state.products.push(record);
        return ok(record, 201);
      }
      const category = url.searchParams.get("category"),
        publication = url.searchParams.get("publication");
      return ok(
        paginated(
          state.products.filter(
            (p) =>
              (path.startsWith("/admin") || p.is_active) &&
              (!category || p.category === category) &&
              (!publication || p.is_active === (publication === "published")) &&
              (p.name + " " + p.description).toLowerCase().includes(search),
          ),
        ),
      );
    }
    if (path.startsWith("/products/")) {
      const product = state.products.find(
        (p) => p.slug === path.split("/").pop() && p.is_active,
      );
      return product
        ? ok(product)
        : error("NOT_FOUND", "Product not found.", 404);
    }
    if (path.startsWith("/admin/products/") && method === "PATCH") {
      const product = state.products.find(
        (p) => p.id === path.split("/").pop(),
      );
      if (!product) return error("NOT_FOUND", "Missing product.", 404);
      Object.assign(product, req.postDataJSON());
      return ok(product);
    }
    if (path === "/enquiries" && method === "POST") {
      const body = req.postDataJSON() as Record<string, unknown>;
      state.submissions.push(body);
      const enquiry = {
        ...body,
        id: `66666666-6666-4666-8666-${String(state.enquiries.length + 1).padStart(12, "0")}`,
        reference: "TEST-ENQUIRY-" + (state.enquiries.length + 1),
        created_at: created,
        updated_at: created,
        user_id: identity,
        status: "new",
      };
      state.enquiries.push(enquiry);
      return ok({ reference: enquiry.reference, created_at: created }, 201);
    }
    if (path === "/enquiries/me" || path === "/admin/enquiries") {
      const status = url.searchParams.get("status"),
        from = url.searchParams.get("from"),
        to = url.searchParams.get("to");
      return ok(
        paginated(
          state.enquiries.filter(
            (e) =>
              (path.startsWith("/admin") || e.user_id === identity) &&
              (!status || e.status === status) &&
              JSON.stringify(e).toLowerCase().includes(search) &&
              (!from || created.slice(0, 10) >= from) &&
              (!to || created.slice(0, 10) <= to),
          ),
        ),
      );
    }
    if (path.startsWith("/admin/enquiries/")) {
      const item = state.enquiries.find((e) => e.id === path.split("/").pop());
      if (!item) return error("NOT_FOUND", "Missing enquiry.", 404);
      if (method === "PATCH") Object.assign(item, req.postDataJSON());
      return ok(item);
    }
    if (path === "/admin/users")
      return ok(
        paginated(
          users.filter((u) => JSON.stringify(u).toLowerCase().includes(search)),
        ),
      );
    if (path === "/events") {
      state.events.push(req.postDataJSON());
      return ok({ accepted: true }, 202);
    }
    return error("NOT_FOUND", "Fixture endpoint not found.", 404);
  });
}
export const test = base.extend<{ state: BrowserState }>({
  state: async ({ page }, provide) => {
    const state: BrowserState = {
      failAnalytics: false,
      failProfile: false,
      failLogout: false,
      expired: false,
      promoted: false,
      activity: [],
      products: fixtureProducts(),
      enquiries: [],
      submissions: [],
      events: [],
      failProducts: false,
    };
    await intercept(page, state);
    await provide(state);
  },
});
export function fixtureAnalytics(days: number): AnalyticsReport {
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const end = Date.parse(today + "T00:00:00+05:30") + 86400000;
  return {
    dateRange: {
      range: (days + "d") as AnalyticsReport["dateRange"]["range"],
      from: new Date(end - days * 86400000).toISOString(),
      to: new Date(end).toISOString(),
    },
    reportingTimezone: "Asia/Kolkata",
    generatedAt: new Date().toISOString(),
    visitors: 0,
    pageViews: 0,
    productViews: 0,
    users: 0,
    enquiries: 0,
    conversion: null,
    traffic: Array.from({ length: days }, (_, i) => ({
      date: new Date(end - (days - i) * 86400000 + 19800000)
        .toISOString()
        .slice(0, 10),
      visitors: 0,
      pageViews: 0,
      productViews: 0,
    })),
    products: [],
    sources: [],
    funnel: [
      { name: "Tracked sessions", value: 0, percentage: null },
      { name: "Product or wholesale interaction", value: 0, percentage: null },
      { name: "Enquiry started", value: 0, percentage: null },
      { name: "Enquiry submitted", value: 0, percentage: null },
    ],
    enquiryStatus: [],
    enquiryBusinessTypes: [],
    enquiryProducts: [],
    enquiryTrend: [],
    availability: {
      trackingEnabled: false,
      retentionDays: 90,
      oldestEvent: null,
      limitations: "Illustrative intercepted browser response only.",
    },
  };
}
export { expect };
export async function login(page: Page, admin = false) {
  await page.goto("/login");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill(admin ? "admin@example.test" : "buyer@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("illustrative-test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(admin ? /\/admin$/ : /\/account$/);
}
export async function fillEnquiry(page: Page) {
  await page.getByLabel("Contact name", { exact: true }).fill("Fixture Buyer");
  await page.getByLabel("Business name").fill("Illustrative Test Company");
  await page.getByLabel("Business type").selectOption("Restaurant or hotel");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("buyer@example.test");
  await page.getByLabel("Phone number").fill("+91 12345 67890");
  await page.getByLabel("City", { exact: true }).fill("Vadodara");
  await page.getByLabel("State", { exact: true }).fill("Gujarat");
  await page.getByLabel("Required quantity").fill("5");
  await page.getByRole("checkbox").check();
}
