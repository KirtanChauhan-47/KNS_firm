import type { Services } from "./contracts";
import type {
  Activity,
  DateRange,
  Enquiry,
  Product,
  Profile,
} from "../types/domain";
export interface ListOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  status?: string;
  publication?: string;
  from?: string;
  to?: string;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface IntegratedServices extends Services {
  pages: {
    activity(
      range: DateRange,
      query: { page: number; pageSize: number; type?: string },
      sample?: boolean,
    ): Promise<Page<Activity>>;
    products(query: ListOptions, admin?: boolean): Promise<Page<Product>>;
    enquiries(
      query: ListOptions,
      admin?: boolean,
      sample?: boolean,
    ): Promise<Page<Enquiry>>;
    users(query: ListOptions, sample?: boolean): Promise<Page<Profile>>;
    enquiry(id: string): Promise<Enquiry>;
  };
}
export function previewPagination(base: Services): IntegratedServices {
  function paginate<T>(items: T[], q: ListOptions): Page<T> {
    const page = q.page ?? 1,
      pageSize = q.pageSize ?? 20;
    return {
      items: items.slice((page - 1) * pageSize, page * pageSize),
      total: items.length,
      page,
      pageSize,
    };
  }
  return {
    ...base,
    pages: {
      async activity(range, q, sample = false) {
        return paginate(await base.activity.recent(range, sample), q);
      },
      async products(q, admin = false) {
        const all = await (admin
          ? base.products.adminList()
          : base.products.list());
        return paginate(
          all.filter(
            (p) =>
              (!q.category || p.category === q.category) &&
              (!q.publication ||
                p.active === (q.publication === "published")) &&
              (p.name + " " + p.description)
                .toLowerCase()
                .includes((q.search ?? "").toLowerCase()),
          ),
          q,
        );
      },
      async enquiries(q, admin = false, sample = false) {
        const all = await (admin
          ? base.enquiries.adminList(sample)
          : base.enquiries.history());
        return paginate(
          all.filter(
            (e) =>
              (!q.status || e.status === q.status) &&
              JSON.stringify(e)
                .toLowerCase()
                .includes((q.search ?? "").toLowerCase()) &&
              (!q.from || e.createdAt.slice(0, 10) >= q.from) &&
              (!q.to || e.createdAt.slice(0, 10) <= q.to),
          ),
          q,
        );
      },
      async users(q, sample = false) {
        const all = await base.adminUsers.list(sample);
        return paginate(
          all.filter((u) =>
            [u.name, u.email, u.company]
              .join(" ")
              .toLowerCase()
              .includes((q.search ?? "").toLowerCase()),
          ),
          q,
        );
      },
      async enquiry(id) {
        const all = await base.enquiries.adminList(true);
        const item = all.find((e) => e.id === id);
        if (!item) throw new Error("Enquiry not found.");
        return item;
      },
    },
  };
}
