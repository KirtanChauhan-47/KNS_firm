import type { IntegratedServices } from "./pagination";
import { createRealServices } from "./real";
import { previewPagination } from "./pagination";

export const services: IntegratedServices =
  (import.meta.env.DEV || import.meta.env.MODE === "preview") &&
  import.meta.env.VITE_ENABLE_PREVIEW === "true"
    ? previewPagination((await import("./mock")).createMockServices(true))
    : createRealServices();
