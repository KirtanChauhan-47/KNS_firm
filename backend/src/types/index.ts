import type {
  AnalyticsQuery,
  ActivityQuery,
  EnquiryInput,
  EnquiryQuery,
  EventInput,
  ListQuery,
  ProductInput,
  ProductPatch,
  ProductQuery,
} from "../schemas/index";
import type { AnalyticsReport, ActivityEntry } from "../../../shared/analytics";
export interface Bindings {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  ALLOWED_ORIGINS?: string;
  TURNSTILE_SECRET_KEY?: string;
  RATE_LIMIT_SALT?: string;
  APP_ENV?: string;
  TRACKING_ENABLED?: string;
  EVENT_RETENTION_DAYS?: string;
  ENQUIRY_LIMITER?: {
    limit(input: { key: string }): Promise<{ success: boolean }>;
  };
  EVENT_LIMITER?: {
    limit(input: { key: string }): Promise<{ success: boolean }>;
  };
}
export interface Profile {
  id: string;
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  role: "customer" | "admin";
  created_at: string;
  updated_at: string;
}
export interface Product extends Omit<ProductInput, "slug"> {
  id: string;
  slug: string;
  created_at: string;
  updated_at: string;
}
export interface Item {
  id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit: string;
  frequency: string;
}
export interface Enquiry extends Omit<
  EnquiryInput,
  "privacy_accepted" | "request_key" | "turnstile_token" | "tracking" | "items"
> {
  id: string;
  reference: string;
  user_id: string | null;
  status: "new" | "contacted" | "qualified" | "quoted" | "converted" | "closed";
  created_at: string;
  updated_at: string;
  items: Item[];
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface Receipt {
  reference: string;
  created_at: string;
}
export interface Repository {
  analytics(query: AnalyticsQuery): Promise<AnalyticsReport>;
  activity(query: ActivityQuery): Promise<Page<ActivityEntry>>;
  profile(id: string): Promise<Profile | null>;
  products(query: ProductQuery, admin: boolean): Promise<Page<Product>>;
  product(slug: string): Promise<Product | null>;
  saveProduct(
    input: ProductInput | ProductPatch,
    id?: string,
  ): Promise<Product>;
  enquiries(query: EnquiryQuery, ownerId?: string): Promise<Page<Enquiry>>;
  enquiry(id: string): Promise<Enquiry | null>;
  setStatus(id: string, status: Enquiry["status"]): Promise<Enquiry>;
  users(query: ListQuery): Promise<Page<Profile>>;
}
export interface Identity {
  profile: Profile;
  token: string;
}
export interface Dependencies {
  repository(env: Bindings, token?: string): Repository;
  verify(env: Bindings, token: string): Promise<string>;
  submit(
    env: Bindings,
    input: EnquiryInput,
    userId: string | null,
    track: boolean,
  ): Promise<Receipt>;
  event(env: Bindings, input: EventInput, userId: string | null): Promise<void>;
  turnstile(env: Bindings, token: string, requestKey: string): Promise<void>;
}
export type AppEnv = {
  Bindings: Bindings;
  Variables: { identity?: Identity; repository: Repository };
};
