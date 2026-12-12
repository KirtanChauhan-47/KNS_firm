export const business = {
  name: "Krishna Narmada Agro Solutions Pvt. Ltd.",
  place: "Chhota Udepur, Gujarat, India",
  founder: "Mrs. Krishna Parmar",
  email: "krishna.narmada.agrosolutions@gmail.com",
  contacts: [
    { name: "Jigar Parmar", phone: "+91 82380 60321", tel: "+918238060321" },
    { name: "Krishna Parmar", phone: "+91 82380 60320", tel: "+918238060320" },
  ],
  whatsapp: "https://wa.me/918238060321",
};

export const config = {
  siteUrl: (
    import.meta.env.VITE_SITE_URL || "https://krishnanarmadaagro.com"
  ).replace(/\/$/, ""),
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || "/api",
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || "",
  supabaseKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "",
  turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY || "",
  tracking:
    import.meta.env.PROD &&
    import.meta.env.MODE !== "preview" &&
    import.meta.env.VITE_TRACKING_ENABLED === "true",
  preview:
    (import.meta.env.DEV || import.meta.env.MODE === "preview") &&
    import.meta.env.VITE_ENABLE_PREVIEW === "true",
};

export const categories = [
  "Fresh mushrooms",
  "Dried mushrooms",
  "Mushroom powder",
  "Value-added products",
] as const;
export const availabilityOptions = [
  "Enquire for availability",
  "Planned",
] as const;
export const enquiryStatuses = [
  "New",
  "Contacted",
  "Qualified",
  "Quoted",
  "Converted",
  "Closed",
] as const;

export const navigation = [
  { label: "Home", to: "/" },
  { label: "Products", to: "/products" },
  { label: "Wholesale", to: "/wholesale" },
  { label: "Our Farm", to: "/our-farm" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

export function whatsappLink(message: string) {
  return business.whatsapp + "?text=" + encodeURIComponent(message);
}
