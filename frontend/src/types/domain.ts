import type {
  availabilityOptions,
  categories,
  enquiryStatuses,
} from "../config/site";
export type Category = (typeof categories)[number];
export type Availability = (typeof availabilityOptions)[number];
export type EnquiryStatus = (typeof enquiryStatuses)[number];
export type Role = "customer" | "admin";
export type DateRange = 7 | 30 | 90;

export interface Product {
  id?: string;
  slug: string;
  name: string;
  category: Category;
  description: string;
  availability: Availability;
  image: string;
  imageAlt: string;
  imageCaption: string;
  packaging: string;
  specification: string;
  applications: string[];
  active: boolean;
}
export type ProductDraft = Omit<Product, "slug">;

export interface Profile {
  phone?: string;
  id: string;
  name: string;
  company: string;
  email: string;
  role: Role;
  status: "Active" | "Pending" | "Registered";
  createdAt: string;
}
export interface Session {
  profile: Profile;
}

export interface Requirement {
  product: string;
  quantity: number;
  unit: string;
  frequency: string;
}
export interface WholesaleInput {
  requestKey?: string;
  turnstileToken?: string;
  name: string;
  company: string;
  businessType: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  requirements: Requirement[];
  notes: string;
  privacy: boolean;
}
export interface ContactInput {
  requestKey?: string;
  turnstileToken?: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  privacy: boolean;
}
export interface Receipt {
  id: string;
  createdAt: string;
}
export interface Enquiry extends Receipt, Omit<WholesaleInput, "privacy"> {
  reference?: string;
  ownerId?: string;
  status: EnquiryStatus;
}

export interface TrafficPoint {
  date: string;
  visitors: number;
  pageViews: number;
  productViews?: number;
}
export interface Count {
  name: string;
  value: number;
}
export interface Analytics {
  visitors: number;
  pageViews: number;
  productViews: number;
  users: number;
  enquiries: number;
  conversion: number | null;
  traffic: TrafficPoint[];
  products: Count[];
  sources: Count[];
  funnel: Count[];
  reportingTimezone?: string;
  generatedAt?: string;
  availability?: {
    trackingEnabled: boolean;
    retentionDays: number;
    oldestEvent: string | null;
    limitations: string;
  };
  enquiryStatus?: Count[];
  enquiryBusinessTypes?: Count[];
  enquiryProducts?: Count[];
  enquiryTrend?: { date: string; value: number }[];
}
export interface Activity extends Receipt {
  label: string;
}
