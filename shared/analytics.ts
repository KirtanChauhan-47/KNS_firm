/** Public contract of the admin-only aggregate API; never raw event metadata. */
export interface Count {
  name: string;
  value: number;
}
export interface TrafficPoint {
  date: string;
  visitors: number;
  pageViews: number;
  productViews: number;
}
export interface AnalyticsReport {
  dateRange: { range: "7d" | "30d" | "90d"; from: string; to: string };
  reportingTimezone: "Asia/Kolkata";
  generatedAt: string;
  visitors: number;
  pageViews: number;
  productViews: number;
  users: number;
  enquiries: number;
  conversion: number | null;
  traffic: TrafficPoint[];
  products: (Count & { id: string })[];
  sources: Count[];
  funnel: (Count & { percentage: number | null })[];
  enquiryStatus: Count[];
  enquiryBusinessTypes: Count[];
  enquiryProducts: Count[];
  enquiryTrend: { date: string; value: number }[];
  availability: {
    trackingEnabled: boolean;
    retentionDays: number;
    oldestEvent: string | null;
    limitations: string;
  };
}
export interface ActivityEntry {
  id: string;
  createdAt: string;
  type?: string;
  label: string;
}
