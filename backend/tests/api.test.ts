import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/index";
import { createRepository } from "../src/repositories/supabase";
import { dependencies } from "../src/services/index";
import type {
  Bindings,
  Dependencies,
  Enquiry,
  Product,
  Profile,
  Repository,
} from "../src/types/index";
import { ApiError } from "../src/utils/errors";
import type { AnalyticsReport } from "../../shared/analytics";

const id = "11111111-1111-4111-8111-111111111111";
const profile: Profile = {
  id,
  full_name: "Test Buyer",
  company_name: "Example Kitchens",
  phone: "",
  email: "buyer@example.test",
  role: "customer",
  created_at: "2026-12-12T00:00:00Z",
  updated_at: "2026-12-12T00:00:00Z",
};
const product: Product = {
  id,
  slug: "test-product",
  name: "Test Product",
  description: "Illustrative test product.",
  short_description: "",
  category: "Fresh mushrooms",
  image_url: "",
  image_alt: "",
  image_caption: "",
  specifications: { text: "", applications: [] },
  packaging_information: "",
  availability_status: "planned",
  is_active: true,
  created_at: profile.created_at,
  updated_at: profile.created_at,
};
const input = {
  kind: "wholesale",
  contact_name: "Test Buyer",
  company_name: "Example Kitchens",
  business_type: "Restaurant or hotel",
  email: "buyer@example.test",
  phone: "+91 12345 67890",
  city: "Vadodara",
  state: "Gujarat",
  order_frequency: "Weekly",
  additional_requirements: "",
  privacy_accepted: true,
  request_key: id,
  turnstile_token: "challenge",
  items: [
    {
      product_id: id,
      product_name: "Test Product",
      quantity: 5,
      unit: "kg",
      frequency: "Weekly",
    },
  ],
};
let role: Profile["role"];
let repo: Repository;
let deps: Dependencies;
const env: Bindings = {
  APP_ENV: "test",
  ALLOWED_ORIGINS: "http://localhost:3000",
};
function request(
  path: string,
  method = "GET",
  body?: unknown,
  token?: string,
  bindings: Bindings = env,
) {
  return createApp(deps).request(
    "http://worker.test/api" + path,
    {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    },
    bindings,
  );
}
beforeEach(() => {
  role = "customer";
  repo = {
    analytics: vi.fn(async () => ({ visitors: 0 }) as AnalyticsReport),
    activity: vi.fn(async (q) => ({
      items: [],
      total: 0,
      page: q.page,
      pageSize: q.pageSize,
    })),
    profile: vi.fn(async () => ({ ...profile, role })),
    products: vi.fn(async (q) => ({
      items: [product],
      total: 1,
      page: q.page,
      pageSize: q.pageSize,
    })),
    product: vi.fn(async () => product),
    saveProduct: vi.fn(async (p) => ({ ...product, ...p })),
    enquiries: vi.fn(async (q) => ({
      items: [],
      total: 0,
      page: q.page,
      pageSize: q.pageSize,
    })),
    enquiry: vi.fn(async () => null),
    setStatus: vi.fn(async (_id, status) => ({ id, status }) as Enquiry),
    users: vi.fn(async (q) => ({
      items: [profile],
      total: 1,
      page: q.page,
      pageSize: q.pageSize,
    })),
  };
  deps = {
    repository: vi.fn(() => repo),
    verify: vi.fn(async (_env, token) => {
      if (token !== "valid-token")
        throw new ApiError(401, "INVALID_SESSION", "Sign in again.");
      return id;
    }),
    submit: vi.fn(async () => ({
      reference: "TEST-REFERENCE",
      created_at: profile.created_at,
    })),
    event: vi.fn(async () => undefined),
    turnstile: vi.fn(async () => undefined),
  };
});
afterEach(() => vi.unstubAllGlobals());
describe("Worker API", () => {
  it("health needs no credentials and reveals no infrastructure", async () => {
    expect(
      await (await createApp().request("/api/health", {}, {})).json(),
    ).toEqual({ data: { status: "ok" } });
  });
  it("applies public-only product query and slug 404", async () => {
    const response = await request(
      "/products?search=oyster&page=2&pageSize=10",
    );
    expect(response.status).toBe(200);
    expect(repo.products).toHaveBeenCalledWith(
      { search: "oyster", page: 2, pageSize: 10 },
      false,
    );
    vi.mocked(repo.product).mockResolvedValue(null);
    expect((await request("/products/unpublished")).status).toBe(404);
  });
  it("Supabase repository applies publication filters for list and detail", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: RequestInfo | URL) => {
        urls.push(String(url));
        return new Response("[]", {
          headers: {
            "Content-Type": "application/json",
            "Content-Range": "0-0/0",
          },
        });
      }),
    );
    const repository = createRepository({
      SUPABASE_URL: "https://test.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "test-key",
    });
    await repository.products({ page: 1, pageSize: 20 }, false);
    await repository.product("unpublished");
    expect(urls).toHaveLength(2);
    expect(
      urls.every((u) => new URL(u).searchParams.get("is_active") === "eq.true"),
    ).toBe(true);
  });
  it.each(["/auth/me", "/enquiries/me", "/admin/users"])(
    "requires a session for %s",
    async (path) => expect((await request(path)).status).toBe(401),
  );
  it.each(["invalid-token", "expired-token", "eyJ.decoded-only.jwt"])(
    "rejects invalid/expired bearer %s",
    async (token) => {
      expect((await request("/auth/me", "GET", undefined, token)).status).toBe(
        401,
      );
      expect((await request("/enquiries", "POST", input, token)).status).toBe(
        401,
      );
      expect(deps.submit).not.toHaveBeenCalled();
    },
  );
  it("uses the provider user-verification API rather than decoding JWTs", async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL) => {
      void _url;
      return new Response(
        JSON.stringify({ code: "bad_jwt", msg: "invalid JWT" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      dependencies.verify(
        {
          SUPABASE_URL: "https://test.supabase.co",
          SUPABASE_PUBLISHABLE_KEY: "test-key",
        },
        "expired-token",
      ),
    ).rejects.toMatchObject({ status: 401 });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/auth/v1/user");
  });
  it("returns trusted profile and forbids customer administrative calls", async () => {
    expect(
      await (await request("/auth/me", "GET", undefined, "valid-token")).json(),
    ).toMatchObject({ data: { id, role: "customer" } });
    expect(
      (await request("/admin/users", "GET", undefined, "valid-token")).status,
    ).toBe(403);
    expect(
      (
        await request(
          "/admin/products",
          "POST",
          { role: "admin" },
          "valid-token",
        )
      ).status,
    ).toBe(403);
  });
  it("creates guest/authenticated enquiries using only verified identity", async () => {
    expect((await request("/enquiries", "POST", input)).status).toBe(201);
    expect(deps.submit).toHaveBeenLastCalledWith(
      env,
      expect.objectContaining({ contact_name: "Test Buyer" }),
      null,
      false,
    );
    expect(
      (await request("/enquiries", "POST", input, "valid-token")).status,
    ).toBe(201);
    expect(deps.submit).toHaveBeenLastCalledWith(
      env,
      expect.any(Object),
      id,
      false,
    );
    expect(
      (await request("/enquiries", "POST", { ...input, user_id: "attacker" }))
        .status,
    ).toBe(400);
  });
  it("rejects invalid quantities before persistence and scopes history to verified user", async () => {
    expect(
      (
        await request("/enquiries", "POST", {
          ...input,
          items: [{ ...input.items[0], quantity: 0 }],
        })
      ).status,
    ).toBe(400);
    expect(deps.submit).not.toHaveBeenCalled();
    await request("/enquiries/me?page=2", "GET", undefined, "valid-token");
    expect(repo.enquiries).toHaveBeenCalledWith({ page: 2, pageSize: 20 }, id);
  });
  it("allows admin product creation/update and enquiry status only", async () => {
    role = "admin";
    expect(
      (
        await request(
          "/admin/products",
          "POST",
          {
            name: product.name,
            description: product.description,
            category: product.category,
          },
          "valid-token",
        )
      ).status,
    ).toBe(201);
    expect(repo.saveProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "test-product",
        is_active: false,
        availability_status: "planned",
      }),
    );
    expect(
      (
        await request(
          "/admin/products/" + id,
          "PATCH",
          { is_active: false },
          "valid-token",
        )
      ).status,
    ).toBe(200);
    expect(repo.saveProduct).toHaveBeenLastCalledWith({ is_active: false }, id);
    expect(
      (
        await request(
          "/admin/enquiries/" + id,
          "PATCH",
          { status: "quoted" },
          "valid-token",
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await request(
          "/admin/enquiries/" + id,
          "PATCH",
          { status: "lost", user_id: id },
          "valid-token",
        )
      ).status,
    ).toBe(400);
  });
  it("enforces parameter/pagination limits and sanitizes errors", async () => {
    expect((await request("/products?pageSize=101")).status).toBe(400);
    role = "admin";
    expect(
      (
        await request(
          "/admin/enquiries/not-uuid",
          "GET",
          undefined,
          "valid-token",
        )
      ).status,
    ).toBe(400);
    vi.mocked(repo.products).mockRejectedValue(
      new Error("secret database stack and token"),
    );
    const response = await request("/products");
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("secret");
  });
  it("uses exact allowed origins and bounds streamed bodies", async () => {
    const app = createApp(deps);
    const allowed = await app.request(
      "/api/health",
      { headers: { Origin: "http://localhost:3000" } },
      env,
    );
    expect(allowed.headers.get("Access-Control-Allow-Origin")).toBe(
      "http://localhost:3000",
    );
    expect(
      (
        await app.request(
          "/api/health",
          { headers: { Origin: "https://attacker.example" } },
          env,
        )
      ).status,
    ).toBe(403);
    expect(
      (await request("/enquiries", "POST", { padding: "x".repeat(33000) }))
        .status,
    ).toBe(413);
    expect(
      (await app.request("/api/enquiries", { method: "POST", body: "{}" }, env))
        .status,
    ).toBe(415);
    expect(
      (
        await app.request(
          "/api/enquiries",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{",
          },
          env,
        )
      ).status,
    ).toBe(400);
  });
  it("validates event metadata, excludes admins/dev and records server-verified user", async () => {
    const event = {
      event_type: "page_view",
      session_id: id,
      page_path: "/products",
      metadata: { surface: "navigation" },
    };
    expect(
      (
        await request("/events", "POST", {
          ...event,
          metadata: { token: "secret" },
        })
      ).status,
    ).toBe(400);
    await request("/events", "POST", event);
    expect(deps.event).not.toHaveBeenCalled();
    const production = {
      ...env,
      APP_ENV: "production",
      TRACKING_ENABLED: "true",
      RATE_LIMIT_SALT: "test-only-salt",
      EVENT_LIMITER: { limit: vi.fn(async () => ({ success: true })) },
    };
    await request("/events", "POST", event, "valid-token", production);
    expect(deps.event).toHaveBeenCalledWith(production, expect.any(Object), id);
    vi.mocked(deps.event).mockClear();
    role = "admin";
    await request("/events", "POST", event, "valid-token", production);
    expect(deps.event).not.toHaveBeenCalled();
  });
  it("requires production abuse controls and returns 429 from real bindings", async () => {
    expect(
      (
        await request("/enquiries", "POST", input, undefined, {
          ...env,
          APP_ENV: "production",
        })
      ).status,
    ).toBe(503);
    const limiter = vi.fn(async (_input: { key: string }) => {
      void _input;
      return { success: false };
    });
    const response = await request("/enquiries", "POST", input, undefined, {
      ...env,
      APP_ENV: "production",
      RATE_LIMIT_SALT: "test-only",
      ENQUIRY_LIMITER: { limit: limiter },
    });
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(limiter.mock.calls[0]?.[0]).toMatchObject({
      key: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
  });
  it("Turnstile rejects wrong hostname/action and missing production key", async () => {
    const settings = {
      APP_ENV: "production",
      TURNSTILE_SECRET_KEY: "test-secret",
      ALLOWED_ORIGINS: "https://shop.example",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          success: true,
          hostname: "attacker.example",
          action: "enquiry",
        }),
      ),
    );
    await expect(
      dependencies.turnstile(settings, "token", id),
    ).rejects.toMatchObject({ code: "TURNSTILE_FAILED" });
    await expect(
      dependencies.turnstile({ APP_ENV: "production" }, "token", id),
    ).rejects.toMatchObject({ status: 503 });
  });
  it("authorizes bounded analytics and paginated activity without fallbacks", async () => {
    for (const path of ["/admin/analytics", "/admin/activity"]) {
      expect((await request(path)).status).toBe(401);
      expect(
        (await request(path, "GET", undefined, "valid-token")).status,
      ).toBe(403);
    }
    role = "admin";
    expect(
      (await request("/admin/analytics", "GET", undefined, "valid-token"))
        .status,
    ).toBe(200);
    expect(
      (await request("/admin/activity", "GET", undefined, "valid-token"))
        .status,
    ).toBe(200);
    await request(
      "/admin/analytics?range=7d&top=2",
      "GET",
      undefined,
      "valid-token",
    );
    expect(repo.analytics).toHaveBeenLastCalledWith({
      range: "7d",
      timezone: "Asia/Kolkata",
      top: 2,
    });
    await request(
      "/admin/activity?range=90d&page=2&pageSize=5&type=product_view",
      "GET",
      undefined,
      "valid-token",
    );
    expect(repo.activity).toHaveBeenLastCalledWith({
      range: "90d",
      timezone: "Asia/Kolkata",
      page: 2,
      pageSize: 5,
      type: "product_view",
    });
    for (const query of ["range=365d", "timezone=UTC", "top=21"])
      expect(
        (
          await request(
            "/admin/analytics?" + query,
            "GET",
            undefined,
            "valid-token",
          )
        ).status,
      ).toBe(400);
    for (const query of ["type=user_login", "pageSize=101", "page=0"])
      expect(
        (
          await request(
            "/admin/activity?" + query,
            "GET",
            undefined,
            "valid-token",
          )
        ).status,
      ).toBe(400);
    vi.mocked(repo.analytics).mockRejectedValue(
      new Error("private SQL failure"),
    );
    const failed = await request(
      "/admin/analytics",
      "GET",
      undefined,
      "valid-token",
    );
    expect(failed.status).toBe(503);
    expect(await failed.text()).not.toContain("private SQL");
  });
});
