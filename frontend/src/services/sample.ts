import type {
  Activity,
  Analytics,
  DateRange,
  Enquiry,
  Profile,
} from "../types/domain";

export const dateBefore = (days: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
};

export function sampleUsers(): Profile[] {
  const names = [
    "Asha Shah",
    "Ravi Mehta",
    "Neel Desai",
    "Ira Patel",
    "Mira Joshi",
    "Dev Rao",
    "Tara Kapur",
  ];
  return names.map((name, i) => ({
    id: "sample-user-" + i,
    name,
    company: ["Example Kitchens", "Sample Produce", "Demo Foods"][i % 3],
    email: name.toLowerCase().replace(" ", ".") + "@example.test",
    status: i % 3 === 0 ? "Pending" : "Active",
    role: i === 2 ? "admin" : "customer",
    createdAt: dateBefore(3 + i * 4),
  }));
}

export function sampleEnquiries(): Enquiry[] {
  return sampleUsers()
    .slice(0, 5)
    .map((user, i) => ({
      id: "SAMPLE-00" + (i + 1),
      createdAt: dateBefore(i * 2 + 1),
      name: user.name,
      company: user.company,
      businessType: "Food processor",
      email: user.email,
      phone: "—",
      city: "Sample city",
      state: "Gujarat",
      requirements: [
        {
          product: "Fresh Oyster Mushrooms",
          quantity: 6 + i * 2,
          unit: "kg",
          frequency: "Weekly",
        },
      ],
      notes: "Illustrative request for the enquiry workflow.",
      status: (
        ["New", "Contacted", "Qualified", "Quoted", "Converted"] as const
      )[i],
    }));
}

export function sampleActivity(range: DateRange): Activity[] {
  return [
    {
      id: "a1",
      label: "Sample wholesale enquiry received",
      createdAt: dateBefore(1),
    },
    {
      id: "a2",
      label: "Sample buyer account registered",
      createdAt: dateBefore(3),
    },
    {
      id: "a3",
      label: "Sample enquiry marked as qualified",
      createdAt: dateBefore(5),
    },
    {
      id: "a4",
      label: "Sample product record updated",
      createdAt: dateBefore(12),
    },
  ].filter((item) => item.createdAt >= dateBefore(range - 1));
}

export function analyticsFor(range: DateRange, sample: boolean): Analytics {
  if (!sample) {
    return {
      visitors: 0,
      pageViews: 0,
      productViews: 0,
      users: 0,
      enquiries: 0,
      conversion: null,
      traffic: [],
      products: [],
      sources: [],
      funnel: [],
    };
  }
  const traffic = Array.from({ length: range }, (_, i) => {
    const day = range - 1 - i;
    const visitors = 18 + ((day * 17) % 36) + (day % 3) * 4;
    return {
      date: dateBefore(day).slice(0, 10),
      visitors,
      pageViews: visitors + 15 + ((day * 7) % 28),
      productViews: Math.floor((visitors + 15 + ((day * 7) % 28)) * 0.51),
    };
  });
  const visitors = traffic.reduce((sum, item) => sum + item.visitors, 0);
  const pageViews = traffic.reduce((sum, item) => sum + item.pageViews, 0);
  const productViews = traffic.reduce(
    (sum, item) => sum + item.productViews,
    0,
  );
  const enquiries = Math.floor(visitors * 0.045);
  return {
    visitors,
    pageViews,
    productViews,
    users: Math.floor(visitors * 0.07),
    enquiries,
    conversion: visitors ? (enquiries / visitors) * 100 : null,
    traffic,
    products: [
      { name: "Fresh oyster", value: Math.floor(productViews * 0.58) },
      { name: "Dried oyster", value: Math.floor(productViews * 0.28) },
      {
        name: "Mushroom powder",
        value:
          productViews -
          Math.floor(productViews * 0.58) -
          Math.floor(productViews * 0.28),
      },
    ],
    sources: [
      { name: "Direct or unknown", value: Math.floor(visitors * 0.48) },
      { name: "Organic search", value: Math.floor(visitors * 0.32) },
      {
        name: "Referral",
        value:
          visitors - Math.floor(visitors * 0.48) - Math.floor(visitors * 0.32),
      },
    ],
    funnel: [
      { name: "Tracked sessions", value: visitors },
      {
        name: "Product or wholesale interaction",
        value: Math.floor(visitors * 0.5),
      },
      { name: "Enquiry started", value: enquiries * 2 },
      { name: "Enquiry submitted", value: enquiries },
    ],
  };
}
