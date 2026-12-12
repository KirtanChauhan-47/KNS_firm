import { describe, expect, it } from "vitest";
import {
  enquiryInput,
  eventInput,
  pagination,
  productInput,
  productPatch,
} from "../src/schemas/index";
export const id = "11111111-1111-4111-8111-111111111111";
export const validEnquiry = {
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
  turnstile_token: "test-challenge",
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
export const validProduct = {
  name: "Test Product",
  description: "Illustrative test product only.",
  category: "Fresh mushrooms",
  availability_status: "planned",
  is_active: false,
};
describe("bounded strict request schemas", () => {
  it("accepts wholesale/contact but rejects status/identity assignment", () => {
    expect(enquiryInput.safeParse(validEnquiry).success).toBe(true);
    expect(
      enquiryInput.safeParse({
        ...validEnquiry,
        kind: "contact",
        items: [],
        additional_requirements: "Please contact this test buyer.",
      }).success,
    ).toBe(true);
    for (const extra of [
      { user_id: id },
      { status: "converted" },
      { role: "admin" },
    ])
      expect(
        enquiryInput.safeParse({ ...validEnquiry, ...extra }).success,
      ).toBe(false);
  });
  it.each([0, -1, 1000001, 0.0001, Infinity, NaN])(
    "rejects quantity %s",
    (quantity) =>
      expect(
        enquiryInput.safeParse({
          ...validEnquiry,
          items: [{ ...validEnquiry.items[0], quantity }],
        }).success,
      ).toBe(false),
  );
  it("requires a real product or explicit general requirement and consent", () => {
    expect(
      enquiryInput.safeParse({
        ...validEnquiry,
        items: [{ ...validEnquiry.items[0], product_id: null }],
      }).success,
    ).toBe(false);
    expect(
      enquiryInput.safeParse({
        ...validEnquiry,
        items: [
          {
            ...validEnquiry.items[0],
            product_id: null,
            product_name: "Other / to discuss",
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      enquiryInput.safeParse({ ...validEnquiry, privacy_accepted: false })
        .success,
    ).toBe(false);
  });
  it.each([
    { page: 0 },
    { pageSize: 101 },
    { pageSize: 0 },
    { page: 1.1 },
    { page: 10001 },
  ])("rejects unsafe pagination %j", (query) =>
    expect(pagination.safeParse(query).success).toBe(false),
  );
  it("defaults products to unpublished/planned and rejects mass assignment", () => {
    expect(
      productInput.parse({
        name: "Test Product",
        description: "Illustrative test product.",
        category: "Fresh mushrooms",
      }),
    ).toMatchObject({ is_active: false, availability_status: "planned" });
    expect(productInput.safeParse({ ...validProduct, id }).success).toBe(false);
    expect(productPatch.safeParse({}).success).toBe(false);
    expect(productPatch.parse({ is_active: false })).toEqual({
      is_active: false,
    });
  });
  it("rejects sensitive metadata, raw URLs, arbitrary timestamps and client conversions", () => {
    const event = {
      event_type: "page_view",
      session_id: id,
      page_path: "/products",
      metadata: { surface: "navigation" },
    };
    expect(eventInput.safeParse(event).success).toBe(true);
    for (const extra of [
      { event_type: "enquiry_submitted" },
      { user_id: id },
      { created_at: "now" },
      { page_path: "/admin" },
      { page_path: "/products?email=private" },
      { referrer_source: "https://private.example/secret" },
      { metadata: { email: "private@example.test" } },
      { metadata: { surface: null } },
      { metadata: { password: "private" } },
    ])
      expect(eventInput.safeParse({ ...event, ...extra }).success).toBe(false);
  });
});
