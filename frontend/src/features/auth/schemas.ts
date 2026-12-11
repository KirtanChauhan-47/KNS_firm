import { z } from "zod";
import { email, personName } from "../enquiries/schemas";

export const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128);
export const loginSchema = z.object({ email, password });
export const registerSchema = loginSchema.extend({
  name: personName,
  company: z.string().trim().max(120),
});
export const forgotSchema = z.object({ email });
export const resetSchema = z
  .object({ password, confirmation: z.string() })
  .refine((values) => values.password === values.confirmation, {
    path: ["confirmation"],
    message: "Passwords must match.",
  });

export const demoCredentials = {
  customer: { email: "buyer@example.test", password: "preview-only" },
  admin: { email: "admin@example.test", password: "preview-only" },
};
