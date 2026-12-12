import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  api: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  getUser: vi.fn(),
}));
vi.mock("./api", () => ({ api: mocks.api }));
vi.mock("./supabase", async () => {
  const { ServiceError } = await import("../lib/query");
  const client = { auth: mocks };
  return {
    supabase: client,
    requireSupabase: () => client,
    authRedirect: (path: string) => window.location.origin + path,
    authError: (error: unknown) => {
      if (error) throw new ServiceError("AUTH_ERROR", "Authentication failed.");
    },
  };
});
import { createRealServices } from "./real";
const id = "11111111-1111-4111-8111-111111111111";
const product = {
  id,
  slug: "test-product",
  name: "Test Product",
  category: "Fresh mushrooms",
  description: "Illustrative test product.",
  availability_status: "planned",
  image_url: "",
  image_alt: "",
  image_caption: "Illustrative",
  packaging_information: "To discuss",
  specifications: { text: "To discuss", applications: [] },
  is_active: true,
};
const profile = {
  id,
  full_name: "Test Buyer",
  company_name: "Example Kitchens",
  email: "buyer@example.test",
  role: "customer",
  created_at: "2026-12-12T00:00:00Z",
};
beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  mocks.getSession.mockResolvedValue({
    data: { session: { access_token: "test-token" } },
    error: null,
  });
  mocks.signInWithPassword.mockResolvedValue({ error: null });
  mocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
  mocks.signOut.mockResolvedValue({ error: null });
  mocks.api.mockResolvedValue(profile);
});
describe("real frontend services", () => {
  it("restores session and takes role from the verified API profile", async () => {
    expect(await createRealServices().auth.session()).toMatchObject({
      profile: { id, role: "customer", status: "Registered" },
    });
    expect(mocks.api).toHaveBeenCalledWith("/auth/me");
  });
  it("uses Supabase direct login and never falls back after errors", async () => {
    await createRealServices().auth.login({
      email: profile.email,
      password: "test-password",
    });
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: profile.email,
      password: "test-password",
    });
    mocks.signInWithPassword.mockResolvedValue({
      error: { code: "invalid_credentials" },
    });
    await expect(
      createRealServices().auth.login({
        email: profile.email,
        password: "wrong",
      }),
    ).rejects.toThrow();
  });
  it("registers with permitted metadata and a fixed verification callback", async () => {
    await createRealServices().auth.register({
      name: profile.full_name,
      company: profile.company_name,
      email: profile.email,
      password: "test-password",
    });
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: profile.email,
      password: "test-password",
      options: {
        data: {
          full_name: profile.full_name,
          company_name: profile.company_name,
        },
        emailRedirectTo: window.location.origin + "/auth/callback",
      },
    });
  });
  it("resets through provider only with authenticated user and fixed redirect", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    await createRealServices().auth.requestReset(profile.email);
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith(profile.email, {
      redirectTo: window.location.origin + "/reset-password",
    });
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    await expect(
      createRealServices().auth.resetPassword("new-password"),
    ).rejects.toThrow();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("clears invalid restored sessions and signs out through provider", async () => {
    const { ServiceError } = await import("../lib/query");
    mocks.api.mockRejectedValue(new ServiceError("INVALID_SESSION", "Expired"));
    expect(await createRealServices().auth.session()).toBeNull();
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
  it("maps catalogue data, passes pagination and exposes failures", async () => {
    mocks.api.mockResolvedValue({
      items: [product],
      total: 1,
      page: 2,
      pageSize: 12,
    });
    const services = createRealServices();
    expect(
      await services.pages.products({
        search: "oyster",
        page: 2,
        pageSize: 12,
      }),
    ).toMatchObject({
      items: [{ id, availability: "Planned", active: true }],
      page: 2,
    });
    expect(mocks.api).toHaveBeenCalledWith(
      "/products?search=oyster&page=2&pageSize=12",
      {},
      false,
    );
    mocks.api.mockRejectedValue(new Error("Offline"));
    await expect(services.products.list()).rejects.toThrow("Offline");
  });
  it("submits stable request keys and product UUIDs without client identity/status", async () => {
    mocks.api.mockImplementation(async (path: string) =>
      path.startsWith("/products")
        ? { items: [product], total: 1, page: 1, pageSize: 100 }
        : { reference: "TEST-REF", created_at: profile.created_at },
    );
    const services = createRealServices();
    const receipt = await services.enquiries.submit({
      name: profile.full_name,
      company: profile.company_name,
      businessType: "Restaurant or hotel",
      email: profile.email,
      phone: "+91 12345 67890",
      city: "Vadodara",
      state: "Gujarat",
      notes: "",
      privacy: true,
      requestKey: id,
      turnstileToken: "test-challenge",
      requirements: [
        { product: product.name, quantity: 5, unit: "kg", frequency: "Weekly" },
      ],
    });
    expect(receipt.id).toBe("TEST-REF");
    const options = mocks.api.mock.calls.find(
      (call) => call[0] === "/enquiries",
    )?.[1];
    const body = JSON.parse(options.body);
    expect(body).toMatchObject({
      request_key: id,
      turnstile_token: "test-challenge",
      items: [{ product_id: id }],
    });
    expect(body).not.toHaveProperty("user_id");
    expect(body).not.toHaveProperty("status");
  });
  it("updates products by UUID and calls real analytics and activity endpoints", async () => {
    mocks.api.mockResolvedValue(product);
    const services = createRealServices();
    await services.products.save(
      {
        name: product.name,
        category: "Fresh mushrooms",
        description: product.description,
        availability: "Planned",
        image: "",
        imageAlt: "",
        imageCaption: "Illustrative",
        packaging: "To discuss",
        specification: "To discuss",
        applications: [],
        active: false,
      },
      id,
    );
    expect(mocks.api).toHaveBeenCalledWith(
      "/admin/products/" + id,
      expect.objectContaining({ method: "PATCH" }),
    );
    mocks.api.mockResolvedValue({ visitors: 0 });
    expect(await services.analytics.summary(30, false)).toEqual({
      visitors: 0,
    });
    expect(mocks.api).toHaveBeenLastCalledWith("/admin/analytics?range=30d");
    await services.pages.activity(7, {
      page: 2,
      pageSize: 10,
      type: "product_view",
    });
    expect(mocks.api).toHaveBeenLastCalledWith(
      "/admin/activity?page=2&pageSize=10&type=product_view&range=7d",
    );
    mocks.api.mockRejectedValue(new Error("Unavailable"));
    await expect(services.analytics.summary(30, false)).rejects.toThrow(
      "Unavailable",
    );
  });
});
