import {
  demoCredentials,
  loginSchema,
  registerSchema,
  password,
  forgotSchema,
} from "../features/auth/schemas";
import { contactSchema, wholesaleSchema } from "../features/enquiries/schemas";
import { ServiceError } from "../lib/query";
import type { Enquiry, Profile, Receipt, Role, Session } from "../types/domain";
import { catalogue } from "./catalogue";
import type { Services } from "./contracts";
import {
  analyticsFor,
  dateBefore,
  sampleActivity,
  sampleEnquiries,
  sampleUsers,
} from "./sample";

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
function requireValid(result: { success: boolean }) {
  if (!result.success)
    throw new ServiceError(
      "INVALID",
      "Check the submitted details and try again.",
    );
}
function receipt(prefix: string): Receipt {
  return {
    id: prefix + "-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    createdAt: new Date().toISOString(),
  };
}

export function createMockServices(preview: boolean, latency = 250): Services {
  let session: Session | null = null;
  const products = structuredClone(catalogue);
  const submissions: Enquiry[] = [];
  let fixtures: Enquiry[] | undefined;
  let resetRequested = false;
  const wait = () => delay(latency);

  function requirePreview() {
    if (!preview)
      throw new ServiceError(
        "DISABLED",
        "This feature is available in development or an explicit preview.",
      );
  }
  function requireRole(role: Role) {
    requirePreview();
    if (session?.profile.role !== role)
      throw new ServiceError(
        "FORBIDDEN",
        "You do not have access to this workspace.",
      );
    return session.profile;
  }

  return {
    auth: {
      async session() {
        return preview ? session : null;
      },
      async login(input) {
        requirePreview();
        await wait();
        requireValid(loginSchema.safeParse(input));
        const role = (["customer", "admin"] as const).find(
          (key) =>
            demoCredentials[key].email === input.email.toLowerCase() &&
            demoCredentials[key].password === input.password,
        );
        if (!role)
          throw new ServiceError(
            "INVALID",
            "These details do not match a preview account.",
          );
        const profile: Profile = {
          id: "preview-" + role,
          name: role === "admin" ? "Preview Administrator" : "Preview Buyer",
          company: "Example Kitchens",
          email: demoCredentials[role].email,
          role,
          status: "Active",
          createdAt: dateBefore(30),
        };
        session = { profile };
        return session;
      },
      async register(input) {
        requirePreview();
        await wait();
        requireValid(registerSchema.safeParse(input));
      },
      async requestReset(email) {
        requirePreview();
        await wait();
        requireValid(forgotSchema.safeParse({ email }));
        resetRequested = true;
      },
      async resetPassword(value) {
        requirePreview();
        await wait();
        if (!resetRequested)
          throw new ServiceError(
            "INVALID",
            "Start a new preview password reset first.",
          );
        requireValid(password.safeParse(value));
        resetRequested = false;
      },
      async logout() {
        session = null;
        resetRequested = false;
        submissions.length = 0;
        fixtures = undefined;
        products.splice(0, products.length, ...structuredClone(catalogue));
      },
    },
    products: {
      async list() {
        return structuredClone(products.filter((item) => item.active));
      },
      async get(slug) {
        return structuredClone(
          products.find((item) => item.active && item.slug === slug) ?? null,
        );
      },
      async adminList() {
        await wait();
        requireRole("admin");
        return structuredClone(products);
      },
      async save(product, existingSlug) {
        await wait();
        requireRole("admin");
        const slug =
          existingSlug ??
          product.name
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
        const index = products.findIndex((item) => item.slug === slug);
        if (!slug || (!existingSlug && index >= 0))
          throw new ServiceError(
            "INVALID",
            "Use a unique product name with letters or numbers.",
          );
        if (existingSlug && index < 0)
          throw new ServiceError(
            "NOT_FOUND",
            "This product could not be found.",
          );
        const record = { ...structuredClone(product), slug };
        if (index >= 0) products[index] = record;
        else products.push(record);
        return structuredClone(record);
      },
    },
    enquiries: {
      async submit(input) {
        const ownerId =
          session?.profile.role === "customer" ? session.profile.id : undefined;
        await wait();
        const parsed = wholesaleSchema.safeParse(input);
        if (!parsed.success)
          throw new ServiceError(
            "INVALID",
            "Check the submitted details and try again.",
          );
        const { privacy: acknowledged, ...details } = parsed.data;
        const result = receipt("PREVIEW");
        if (
          preview &&
          acknowledged &&
          (!ownerId || session?.profile.id === ownerId)
        ) {
          submissions.push({ ...details, ...result, status: "New", ownerId });
        }
        return result;
      },
      async contact(input) {
        await wait();
        requireValid(contactSchema.safeParse(input));
        return receipt("PREVIEW");
      },
      async history() {
        await wait();
        const profile = requireRole("customer");
        return structuredClone(
          submissions.filter((item) => item.ownerId === profile.id).reverse(),
        );
      },
      async adminList(sample) {
        await wait();
        requireRole("admin");
        if (sample) fixtures ??= sampleEnquiries();
        return structuredClone([
          ...submissions.slice().reverse(),
          ...(sample ? (fixtures ?? []) : []),
        ]);
      },
      async setStatus(id, status) {
        await wait();
        requireRole("admin");
        const item =
          submissions.find((entry) => entry.id === id) ??
          fixtures?.find((entry) => entry.id === id);
        if (!item)
          throw new ServiceError(
            "NOT_FOUND",
            "This enquiry could not be found.",
          );
        item.status = status;
        return structuredClone(item);
      },
    },
    analytics: {
      async summary(range, sample) {
        await wait();
        requireRole("admin");
        return analyticsFor(range, sample);
      },
    },
    activity: {
      async recent(range, sample) {
        await wait();
        requireRole("admin");
        return sample ? sampleActivity(range) : [];
      },
    },
    adminUsers: {
      async list(sample) {
        await wait();
        requireRole("admin");
        return sample ? sampleUsers() : [];
      },
    },
  };
}
