import { QueryClient } from "@tanstack/react-query";
import type { DateRange } from "../types/domain";
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: false, refetchOnWindowFocus: false },
    },
  });
}
export const isPrivateQuery = (query: { queryKey: readonly unknown[] }) =>
  ["admin", "history", "auth-recovery"].includes(String(query.queryKey[0]));
export async function clearPrivateQueries(client: QueryClient) {
  await client.cancelQueries({ predicate: isPrivateQuery });
  client.removeQueries({ predicate: isPrivateQuery });
  client.getMutationCache().clear();
}
export const keys = {
  session: ["session"] as const,
  products: ["products"] as const,
  product: (slug: string) => ["products", slug] as const,
  history: (id: string) => ["history", id] as const,
  adminProducts: ["admin", "products"] as const,
  adminEnquiries: (sample: boolean) => ["admin", "enquiries", sample] as const,
  adminUsers: (sample: boolean) => ["admin", "users", sample] as const,
  analytics: (range: DateRange, sample: boolean) =>
    ["admin", "analytics", range, sample] as const,
  activity: (range: DateRange, sample: boolean) =>
    ["admin", "activity", range, sample] as const,
};

export class ServiceError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export function errorMessage(error: unknown) {
  return error instanceof ServiceError
    ? error.message
    : "Something went wrong. Please try again.";
}
