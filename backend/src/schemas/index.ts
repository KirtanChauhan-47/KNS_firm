import { z } from "zod";

export const categories = [
  "Fresh mushrooms",
  "Dried mushrooms",
  "Mushroom powder",
  "Value-added products",
] as const;
export const statuses = [
  "new",
  "contacted",
  "qualified",
  "quoted",
  "converted",
  "closed",
] as const;
export const frequencies = [
  "One-time",
  "Weekly",
  "Fortnightly",
  "Monthly",
  "To discuss",
] as const;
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
export const uuid = z.uuid();
export const slug = z
  .string()
  .min(1)
  .max(140)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const pagination = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
});
export const productQuery = pagination
  .extend({
    category: z.enum(categories).optional(),
    publication: z.enum(["published", "draft"]).optional(),
  })
  .strict();
const date = z.iso.date();
export const enquiryQuery = pagination
  .extend({
    status: z.enum(statuses).optional(),
    from: date.optional(),
    to: date.optional(),
  })
  .strict()
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    message: "Start date must precede end date.",
    path: ["from"],
  });
const image = z
  .string()
  .max(2048)
  .refine(
    (v) =>
      !v ||
      /^\/images\/[a-zA-Z0-9_.-]+$/.test(v) ||
      (() => {
        try {
          const u = new URL(v);
          return u.protocol === "https:" && !u.username && !u.password;
        } catch {
          return false;
        }
      })(),
    "Use a local image path or HTTPS URL.",
  );
export const productInput = z
  .object({
    name: z.string().trim().min(2).max(120),
    slug: slug.optional(),
    short_description: z.string().trim().max(300).default(""),
    description: z.string().trim().min(10).max(2000),
    category: z.enum(categories),
    image_url: image.default(""),
    image_alt: z.string().trim().max(180).default(""),
    image_caption: z
      .string()
      .trim()
      .max(180)
      .default("Illustrative product photography"),
    specifications: z
      .object({
        text: z.string().max(180).default(""),
        applications: z
          .array(z.string().trim().min(1).max(100))
          .max(10)
          .default([]),
      })
      .strict()
      .default({ text: "", applications: [] }),
    packaging_information: z
      .string()
      .trim()
      .max(180)
      .default("Available on request"),
    availability_status: z.enum(["enquire", "planned"]).default("planned"),
    is_active: z.boolean().default(false),
  })
  .strict();
export const productPatch = z
  .object({
    name: productInput.shape.name.optional(),
    slug: slug.optional(),
    short_description: productInput.shape.short_description.unwrap().optional(),
    description: productInput.shape.description.optional(),
    category: productInput.shape.category.optional(),
    image_url: image.optional(),
    image_alt: productInput.shape.image_alt.unwrap().optional(),
    image_caption: productInput.shape.image_caption.unwrap().optional(),
    specifications: productInput.shape.specifications.unwrap().optional(),
    packaging_information: productInput.shape.packaging_information
      .unwrap()
      .optional(),
    availability_status: productInput.shape.availability_status
      .unwrap()
      .optional(),
    is_active: z.boolean().optional(),
  })
  .strict()
  .refine(
    (v) => Object.keys(v).length > 0,
    "Supply at least one product field.",
  );
export const statusInput = z.object({ status: z.enum(statuses) }).strict();
export const publicPath = z
  .string()
  .max(200)
  .regex(
    /^\/(?:products(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?|wholesale|our-farm|about|contact|privacy|terms|login|register)?$/,
  );
export const tracking = z
  .object({ session_id: uuid, page_path: publicPath })
  .strict();
const phone = z
  .string()
  .trim()
  .max(30)
  .refine(
    (v) =>
      !v ||
      (/^[+\d][\d ().-]*$/.test(v) &&
        v.replace(/\D/g, "").length >= 7 &&
        v.replace(/\D/g, "").length <= 15),
    "Enter 7–15 phone digits.",
  );
export const enquiryInput = z
  .object({
    kind: z.enum(["wholesale", "contact"]),
    contact_name: z.string().trim().min(2).max(100),
    company_name: z.string().trim().max(120),
    business_type: z.union([z.enum(businessTypes), z.literal("")]),
    email: z.email().max(254),
    phone,
    city: z.string().trim().max(100),
    state: z.string().trim().max(100),
    order_frequency: z.enum(frequencies),
    additional_requirements: z.string().trim().max(1500),
    privacy_accepted: z.literal(true),
    request_key: uuid,
    turnstile_token: z.string().max(2048).default(""),
    tracking: tracking.optional(),
    items: z
      .array(
        z
          .object({
            product_id: uuid.nullable(),
            product_name: z.string().trim().min(1).max(120),
            quantity: z.number().positive().max(1000000).multipleOf(0.001),
            unit: z.enum(["kg", "g", "boxes", "units"]),
            frequency: z.enum(frequencies),
          })
          .strict()
          .refine(
            (v) =>
              v.product_id !== null || v.product_name === "Other / to discuss",
            "Choose a published product or Other / to discuss.",
          ),
      )
      .max(10),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.kind === "wholesale") {
      for (const field of [
        "company_name",
        "business_type",
        "phone",
        "city",
        "state",
      ] as const)
        if (v[field].length < 2)
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: "This field is required for wholesale enquiries.",
          });
      if (!v.items.length)
        ctx.addIssue({
          code: "custom",
          path: ["items"],
          message: "Add a product requirement.",
        });
    } else if (v.items.length || v.additional_requirements.length < 10)
      ctx.addIssue({
        code: "custom",
        path: ["additional_requirements"],
        message:
          "Contact messages need at least 10 characters and no product items.",
      });
  });
export const clientEventTypes = [
  "page_view",
  "product_view",
  "wholesale_view",
  "enquiry_started",
  "whatsapp_clicked",
  "user_registered",
  "user_login",
] as const;
export const eventInput = tracking
  .extend({
    event_type: z.enum(clientEventTypes),
    product_id: uuid.optional(),
    referrer_source: z
      .enum(["direct", "search", "social", "referral", "campaign", "other"])
      .optional(),
    metadata: z
      .object({
        surface: z
          .enum(["navigation", "product", "wholesale", "contact", "auth"])
          .optional(),
      })
      .strict()
      .default({}),
  })
  .strict()
  .refine((v) => v.event_type !== "product_view" || !!v.product_id, {
    path: ["product_id"],
    message: "Product views require a product.",
  });
export type ProductInput = z.infer<typeof productInput>;
export type ProductPatch = z.infer<typeof productPatch>;
export type EnquiryInput = z.infer<typeof enquiryInput>;
export type EventInput = z.infer<typeof eventInput>;
export type ListQuery = z.infer<typeof pagination>;
export type ProductQuery = z.infer<typeof productQuery>;
export type EnquiryQuery = z.infer<typeof enquiryQuery>;

export const analyticsQuery = z
  .object({
    range: z.enum(["7d", "30d", "90d"]).default("30d"),
    timezone: z.literal("Asia/Kolkata").default("Asia/Kolkata"),
    top: z.coerce.number().int().min(1).max(20).default(5),
  })
  .strict();
export const activityQuery = z
  .object({
    range: analyticsQuery.shape.range,
    timezone: analyticsQuery.shape.timezone,
    page: pagination.shape.page,
    pageSize: pagination.shape.pageSize,
    type: z
      .enum([
        "user_registered",
        "enquiry_submitted",
        "product_view",
        "whatsapp_clicked",
      ])
      .optional(),
  })
  .strict();
export type AnalyticsQuery = z.infer<typeof analyticsQuery>;
export type ActivityQuery = z.infer<typeof activityQuery>;
