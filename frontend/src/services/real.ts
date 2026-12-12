import { ServiceError } from "../lib/query";
import type {
  Enquiry,
  Product,
  Profile,
  Session,
  WholesaleInput,
} from "../types/domain";
import { api } from "./api";
import type { IntegratedServices, ListOptions, Page } from "./pagination";
import { authError, authRedirect, requireSupabase, supabase } from "./supabase";
import { track, trackingContext } from "../features/analytics/tracking";
import type { AnalyticsReport, ActivityEntry } from "../../../shared/analytics";

interface ProductDto {
  id: string;
  slug: string;
  name: string;
  category: Product["category"];
  description: string;
  availability_status: "planned" | "enquire";
  image_url: string;
  image_alt: string;
  image_caption: string;
  packaging_information: string;
  specifications: { text: string; applications: string[] };
  is_active: boolean;
}
interface ProfileDto {
  phone?: string;
  id: string;
  full_name: string;
  company_name: string;
  email: string;
  role: Profile["role"];
  created_at: string;
}
interface EnquiryDto {
  id: string;
  reference: string;
  created_at: string;
  user_id: string | null;
  contact_name: string;
  company_name: string;
  business_type: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  additional_requirements: string;
  status: string;
  items: {
    product_name: string;
    quantity: number;
    unit: string;
    frequency: string;
  }[];
}
export const productFromDto = (p: ProductDto): Product => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  category: p.category,
  description: p.description,
  availability:
    p.availability_status === "planned"
      ? "Planned"
      : "Enquire for availability",
  image: p.image_url,
  imageAlt: p.image_alt,
  imageCaption: p.image_caption,
  packaging: p.packaging_information,
  specification: p.specifications.text,
  applications: p.specifications.applications,
  active: p.is_active,
});
const profileFromDto = (p: ProfileDto): Profile => ({
  phone: p.phone,
  id: p.id,
  name: p.full_name,
  company: p.company_name,
  email: p.email,
  role: p.role,
  status: "Registered",
  createdAt: p.created_at,
});
const enquiryFromDto = (e: EnquiryDto): Enquiry => ({
  id: e.id,
  reference: e.reference,
  createdAt: e.created_at,
  ownerId: e.user_id ?? undefined,
  name: e.contact_name,
  company: e.company_name,
  businessType: e.business_type,
  email: e.email,
  phone: e.phone,
  city: e.city,
  state: e.state,
  notes: e.additional_requirements,
  status: (e.status[0].toUpperCase() + e.status.slice(1)) as Enquiry["status"],
  requirements: e.items.map((i) => ({
    product: i.product_name,
    quantity: i.quantity,
    unit: i.unit,
    frequency: i.frequency,
  })),
});
const queryString = (q: ListOptions & { range?: string; type?: string }) => {
  const params = new URLSearchParams();
  Object.entries(q).forEach(([key, value]) => {
    if (value !== undefined && value !== "")
      params.set(
        key,
        String(key === "status" ? String(value).toLowerCase() : value),
      );
  });
  return "?" + params;
};
const mapPage = <A, B>(page: Page<A>, fn: (item: A) => B): Page<B> => ({
  ...page,
  items: page.items.map(fn),
});
async function allPages<T>(
  fetchPage: (q: ListOptions) => Promise<Page<T>>,
): Promise<T[]> {
  const first = await fetchPage({ page: 1, pageSize: 100 });
  const items = [...first.items];
  for (let page = 2; items.length < first.total && page <= 100; page++) {
    const next = await fetchPage({ page, pageSize: 100 });
    items.push(...next.items);
    if (!next.items.length) break;
  }
  return items;
}
export function createRealServices(): IntegratedServices {
  const pages: IntegratedServices["pages"] = {
    activity: (range, q) =>
      api<Page<ActivityEntry>>(
        "/admin/activity" + queryString({ ...q, range: range + "d" }),
      ),
    async products(q, admin = false) {
      return mapPage(
        await api<Page<ProductDto>>(
          (admin ? "/admin/products" : "/products") + queryString(q),
          {},
          admin,
        ),
        productFromDto,
      );
    },
    async enquiries(q, admin = false) {
      return mapPage(
        await api<Page<EnquiryDto>>(
          (admin ? "/admin/enquiries" : "/enquiries/me") + queryString(q),
        ),
        enquiryFromDto,
      );
    },
    async users(q) {
      return mapPage(
        await api<Page<ProfileDto>>("/admin/users" + queryString(q)),
        profileFromDto,
      );
    },
    async enquiry(id) {
      return enquiryFromDto(
        await api<EnquiryDto>("/admin/enquiries/" + encodeURIComponent(id)),
      );
    },
  };
  const session = async (): Promise<Session | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    authError(error);
    if (!data.session) return null;
    try {
      return { profile: profileFromDto(await api<ProfileDto>("/auth/me")) };
    } catch (error) {
      if (
        error instanceof ServiceError &&
        ["INVALID_SESSION", "AUTH_REQUIRED"].includes(error.code)
      ) {
        await supabase.auth.signOut({ scope: "local" });
        return null;
      }
      throw error;
    }
  };
  async function submit(input: WholesaleInput) {
    const products = await allPages((q) => pages.products(q));
    const items = input.requirements.map((line) => {
      const product = products.find(
        (p) => p.id === line.product || p.name === line.product,
      );
      if (!product && line.product !== "Other / to discuss")
        throw new ServiceError("INVALID", "Choose a published product.");
      return {
        product_id: product?.id ?? null,
        product_name: product?.name ?? line.product,
        quantity: line.quantity,
        unit: line.unit,
        frequency: line.frequency,
      };
    });
    return send({
      kind: "wholesale",
      contact_name: input.name,
      company_name: input.company,
      business_type: input.businessType,
      email: input.email,
      phone: input.phone,
      city: input.city,
      state: input.state,
      order_frequency: input.requirements[0]?.frequency ?? "To discuss",
      additional_requirements: input.notes,
      privacy_accepted: input.privacy,
      items,
      request_key: input.requestKey ?? crypto.randomUUID(),
      turnstile_token: input.turnstileToken ?? "",
      tracking: trackingContext(),
    });
  }
  async function send(body: unknown) {
    const receipt = await api<{ reference: string; created_at: string }>(
      "/enquiries",
      { method: "POST", body: JSON.stringify(body) },
    );
    return { id: receipt.reference, createdAt: receipt.created_at };
  }
  return {
    pages,
    auth: {
      session,
      async login(input) {
        const client = requireSupabase();
        const { error } = await client.auth.signInWithPassword(input);
        authError(error);
        const value = await session();
        if (!value)
          throw new ServiceError(
            "INVALID_SESSION",
            "Verify your email and sign in again.",
          );
        track("user_login", { role: value.profile.role });
        return value;
      },
      async register(input) {
        const { data, error } = await requireSupabase().auth.signUp({
          email: input.email,
          password: input.password,
          options: {
            data: { full_name: input.name, company_name: input.company },
            emailRedirectTo: authRedirect("/auth/callback"),
          },
        });
        authError(error);
        if (data.session) track("user_registered");
        else {
          try {
            sessionStorage.setItem("kns:pending-registration", "true");
          } catch {
            /* Optional analytics storage. */
          }
        }
      },
      async requestReset(email) {
        const { error } = await requireSupabase().auth.resetPasswordForEmail(
          email,
          { redirectTo: authRedirect("/reset-password") },
        );
        authError(error);
      },
      async resetPassword(password) {
        const client = requireSupabase();
        const { data } = await client.auth.getUser();
        if (!data.user)
          throw new ServiceError(
            "INVALID_SESSION",
            "Open a valid password recovery link first.",
          );
        const { error } = await client.auth.updateUser({ password });
        authError(error);
        await client.auth.signOut({ scope: "local" });
      },
      async logout() {
        const { error } = await requireSupabase().auth.signOut();
        authError(error);
      },
    },
    products: {
      list: () => allPages((q) => pages.products(q)),
      adminList: () => allPages((q) => pages.products(q, true)),
      async get(slug) {
        try {
          return productFromDto(
            await api<ProductDto>(
              "/products/" + encodeURIComponent(slug),
              {},
              false,
            ),
          );
        } catch (error) {
          if (error instanceof ServiceError && error.code === "NOT_FOUND")
            return null;
          throw error;
        }
      },
      async save(input, existingSlug) {
        let id: string | undefined;
        if (existingSlug) {
          if (/^[0-9a-f-]{36}$/i.test(existingSlug)) id = existingSlug;
          else
            id = (await allPages((q) => pages.products(q, true))).find(
              (p) => p.slug === existingSlug,
            )?.id;
          if (!id) throw new ServiceError("NOT_FOUND", "Product not found.");
        }
        const body = {
          name: input.name,
          description: input.description,
          category: input.category,
          image_url: input.image,
          image_alt: input.imageAlt,
          image_caption: input.imageCaption,
          specifications: {
            text: input.specification,
            applications: input.applications,
          },
          packaging_information: input.packaging,
          availability_status:
            input.availability === "Planned" ? "planned" : "enquire",
          is_active: input.active,
        };
        return productFromDto(
          await api<ProductDto>(
            id ? "/admin/products/" + id : "/admin/products",
            { method: id ? "PATCH" : "POST", body: JSON.stringify(body) },
          ),
        );
      },
    },
    enquiries: {
      submit,
      contact: (input) =>
        send({
          kind: "contact",
          contact_name: input.name,
          company_name: "",
          business_type: "",
          email: input.email,
          phone: input.phone,
          city: "",
          state: "",
          order_frequency: "To discuss",
          additional_requirements: input.message,
          privacy_accepted: input.privacy,
          items: [],
          request_key: input.requestKey ?? crypto.randomUUID(),
          turnstile_token: input.turnstileToken ?? "",
          tracking: trackingContext(),
        }),
      history: () => allPages((q) => pages.enquiries(q)),
      adminList: () => allPages((q) => pages.enquiries(q, true)),
      async setStatus(id, status) {
        return enquiryFromDto(
          await api<EnquiryDto>("/admin/enquiries/" + encodeURIComponent(id), {
            method: "PATCH",
            body: JSON.stringify({ status: status.toLowerCase() }),
          }),
        );
      },
    },
    adminUsers: { list: () => allPages((q) => pages.users(q)) },
    analytics: {
      summary: (range) =>
        api<AnalyticsReport>("/admin/analytics?range=" + range + "d"),
    },
    activity: {
      recent: async (range) =>
        (await pages.activity(range, { page: 1, pageSize: 20 })).items,
    },
  };
}
