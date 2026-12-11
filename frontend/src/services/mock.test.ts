import { describe, expect, it } from "vitest";
import { demoCredentials } from "../features/auth/schemas";
import { createMockServices } from "./mock";

const enquiry = {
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

describe("service adapters", () => {
  it("disables production privilege grants while preserving public browsing and form simulation", async () => {
    const services = createMockServices(false, 0);
    expect(await services.auth.session()).toBeNull();
    await expect(
      services.auth.login(demoCredentials.admin),
    ).rejects.toMatchObject({ code: "DISABLED" });
    await expect(services.analytics.summary(7, true)).rejects.toMatchObject({
      code: "DISABLED",
    });
    await expect(services.products.list()).resolves.toHaveLength(4);
    await expect(services.enquiries.submit(enquiry)).resolves.toMatchObject({
      id: expect.stringMatching(/^PREVIEW-/),
    });
  });

  it("checks buyer ownership and clears account history on sign-out", async () => {
    const services = createMockServices(true, 0);
    await services.enquiries.submit(enquiry);
    await services.auth.login(demoCredentials.customer);
    expect(await services.enquiries.history()).toEqual([]);
    const receipt = await services.enquiries.submit(enquiry);
    expect(await services.enquiries.history()).toMatchObject([
      { id: receipt.id },
    ]);
    await expect(services.enquiries.adminList(true)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await services.auth.logout();
    await services.auth.login(demoCredentials.customer);
    expect(await services.enquiries.history()).toEqual([]);
  });

  it("supports administrator edits while keeping inactive products out of public results", async () => {
    const services = createMockServices(true, 0);
    await services.auth.login(demoCredentials.admin);
    const [item] = await services.products.adminList();
    await services.products.save({ ...item, active: false }, item.slug);
    expect(await services.products.get(item.slug)).toBeNull();
    const [entry] = await services.enquiries.adminList(true);
    await services.enquiries.setStatus(entry.id, "Quoted");
    expect((await services.enquiries.adminList(true))[0].status).toBe("Quoted");
    expect((await services.analytics.summary(7, true)).traffic).toHaveLength(7);
    expect((await services.analytics.summary(90, false)).visitors).toBe(0);
  });

  it("checks and consumes preview reset requests without changing passwords", async () => {
    const services = createMockServices(true, 0);
    await expect(
      services.auth.resetPassword("example-password"),
    ).rejects.toMatchObject({ code: "INVALID" });
    await services.auth.requestReset(demoCredentials.customer.email);
    await services.auth.resetPassword("example-password");
    await expect(
      services.auth.resetPassword("example-password"),
    ).rejects.toMatchObject({ code: "INVALID" });
    await expect(
      services.auth.login(demoCredentials.customer),
    ).resolves.toMatchObject({ profile: { role: "customer" } });
  });
});
