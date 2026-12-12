import { z } from "zod";

export const businessTypes = [
  "Restaurant or hotel",
  "Distributor",
  "Wholesaler",
  "Retailer",
  "Cloud kitchen",
  "Food processor",
  "Institutional buyer",
  "Other",
] as const;
export const units = ["kg", "g", "boxes", "units"] as const;
export const frequencies = [
  "One-time",
  "Weekly",
  "Fortnightly",
  "Monthly",
  "To discuss",
] as const;

export const personName = z
  .string()
  .trim()
  .min(2, "Enter at least two characters.")
  .max(100);
export const email = z.email("Enter a valid email address.").max(254);
const phone = z
  .string()
  .trim()
  .regex(/^[+\d][\d ().-]*$/, "Enter a valid phone number.")
  .refine((value) => {
    const digits = value.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15;
  }, "Enter 7–15 phone digits.");
const acknowledgement = z
  .boolean()
  .refine(Boolean, "Acknowledge the privacy notice to continue.");

export const wholesaleSchema = z.object({
  name: personName,
  company: z.string().trim().min(2, "Enter your business name.").max(120),
  businessType: z.enum(businessTypes, { error: "Select a business type." }),
  email,
  phone,
  city: z.string().trim().min(2, "Enter a city.").max(100),
  state: z.string().trim().min(2, "Enter a state.").max(100),
  requirements: z
    .array(
      z.object({
        product: z.string().min(1, "Select a product.").max(120),
        quantity: z
          .number({ error: "Enter a quantity." })
          .positive("Enter a quantity greater than zero.")
          .max(1000000)
          .multipleOf(0.001, "Use at most three decimal places."),
        unit: z.enum(units, { error: "Select a unit." }),
        frequency: z.enum(frequencies, { error: "Select an order frequency." }),
      }),
    )
    .min(1)
    .max(10),
  notes: z.string().trim().max(1500),
  privacy: acknowledgement,
});

export const contactSchema = z.object({
  name: personName,
  email,
  phone: z.union([z.literal(""), phone]),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters).")
    .max(1500),
  privacy: acknowledgement,
});
