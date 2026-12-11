import { describe, expect, it } from "vitest";
import type { WholesaleInput } from "../../types/domain";
import { contactSchema, wholesaleSchema } from "./schemas";

const buyerEnquiry: WholesaleInput = {
  name: "Preview Buyer",
  company: "Example Kitchens",
  businessType: "Restaurant or hotel",
  email: "buyer@example.test",
  phone: "+91 12345 67890",
  city: "Vadodara",
  state: "Gujarat",
  requirements: [
    {
      product: "Fresh Oyster Mushrooms",
      quantity: 6,
      unit: "kg",
      frequency: "Weekly",
    },
  ],
  notes: "",
  privacy: true,
};

describe("enquiry validation", () => {
  it("accepts more than one complete product line", () => {
    expect(
      wholesaleSchema.safeParse({
        ...buyerEnquiry,
        requirements: [
          ...buyerEnquiry.requirements,
          {
            product: "Dried Oyster Mushrooms",
            quantity: 0.5,
            unit: "kg",
            frequency: "Monthly",
          },
        ],
      }).success,
    ).toBe(true);
  });
  it("rejects missing acknowledgement, non-positive quantities and invalid email", () => {
    const result = wholesaleSchema.safeParse({
      ...buyerEnquiry,
      email: "invalid",
      privacy: false,
      requirements: [{ ...buyerEnquiry.requirements[0], quantity: 0 }],
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues.map((issue) => issue.path.join("."))).toEqual(
        expect.arrayContaining(["email", "privacy", "requirements.0.quantity"]),
      );
  });
  it("allows a contact message without a phone, with consent", () => {
    expect(
      contactSchema.safeParse({
        name: "Sample Buyer",
        email: "buyer@example.test",
        phone: "",
        message: "A sample message.",
        privacy: true,
      }).success,
    ).toBe(true);
  });
});
