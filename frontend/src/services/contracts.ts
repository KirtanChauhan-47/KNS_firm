import type {
  Activity,
  Analytics,
  ContactInput,
  DateRange,
  Enquiry,
  EnquiryStatus,
  Product,
  ProductDraft,
  Profile,
  Receipt,
  Session,
  WholesaleInput,
} from "../types/domain";

export interface AuthService {
  session(): Promise<Session | null>;
  login(input: { email: string; password: string }): Promise<Session>;
  register(input: {
    name: string;
    company: string;
    email: string;
    password: string;
  }): Promise<void>;
  requestReset(email: string): Promise<void>;
  resetPassword(password: string): Promise<void>;
  logout(): Promise<void>;
}

export interface ProductService {
  list(): Promise<Product[]>;
  get(slug: string): Promise<Product | null>;
  adminList(): Promise<Product[]>;
  save(product: ProductDraft, slug?: string): Promise<Product>;
}

export interface EnquiryService {
  submit(input: WholesaleInput): Promise<Receipt>;
  contact(input: ContactInput): Promise<Receipt>;
  history(): Promise<Enquiry[]>;
  adminList(sample: boolean): Promise<Enquiry[]>;
  setStatus(id: string, status: EnquiryStatus): Promise<Enquiry>;
}

export interface AnalyticsService {
  summary(range: DateRange, sample: boolean): Promise<Analytics>;
}
export interface ActivityService {
  recent(range: DateRange, sample: boolean): Promise<Activity[]>;
}
export interface AdminUserService {
  list(sample: boolean): Promise<Profile[]>;
}

export interface Services {
  auth: AuthService;
  products: ProductService;
  enquiries: EnquiryService;
  analytics: AnalyticsService;
  activity: ActivityService;
  adminUsers: AdminUserService;
}
