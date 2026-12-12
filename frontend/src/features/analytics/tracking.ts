import { config } from "../../config/site";
import { api } from "../../services/api";
export type EventType =
  | "page_view"
  | "product_view"
  | "wholesale_view"
  | "enquiry_started"
  | "whatsapp_clicked"
  | "user_registered"
  | "user_login";
const knownPath =
  /^\/(?:products(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?|wholesale|our-farm|about|contact|privacy|terms|login|register)?$/;
const recent = new Map<string, number>();
let lastRoute = "";
export function trackingAllowed() {
  try {
    return (
      config.tracking &&
      !config.preview &&
      localStorage.getItem("kns:analytics-consent") === "yes" &&
      navigator.doNotTrack !== "1"
    );
  } catch {
    return false;
  }
}
export function setTrackingPreference(enabled: boolean) {
  try {
    localStorage.setItem("kns:analytics-consent", enabled ? "yes" : "no");
    lastRoute = "";
    if (!enabled) sessionStorage.removeItem("kns:analytics-session");
    window.dispatchEvent(new Event("kns:tracking-preference"));
  } catch {
    /* Optional storage may be unavailable. */
  }
}
export function trackingContext(path = window.location.pathname) {
  if (!trackingAllowed() || !knownPath.test(path)) return undefined;
  try {
    let session = sessionStorage.getItem("kns:analytics-session");
    if (!session) {
      session = crypto.randomUUID();
      sessionStorage.setItem("kns:analytics-session", session);
    }
    return { session_id: session, page_path: path };
  } catch {
    return undefined;
  }
}
function source() {
  try {
    const medium = new URLSearchParams(window.location.search)
      .get("utm_medium")
      ?.toLowerCase();
    if (
      medium &&
      ["email", "cpc", "ppc", "display", "affiliate"].includes(medium)
    )
      return "campaign";
    if (!document.referrer) return "direct";
    const host = new URL(document.referrer).hostname;
    if (host === window.location.hostname) return "direct";
    if (/(^|\.)(google\.[a-z.]+|bing.com|duckduckgo.com)$/.test(host))
      return "search";
    if (/(^|\.)(facebook.com|instagram.com|linkedin.com|t.co)$/.test(host))
      return "social";
    return "referral";
  } catch {
    return "direct";
  }
}
export function track(
  type: EventType,
  options: {
    productId?: string;
    surface?: "navigation" | "product" | "wholesale" | "contact" | "auth";
    role?: string;
    pagePath?: string;
  } = {},
) {
  try {
    if (options.role === "admin") return;
    const context = trackingContext(
      options.pagePath ??
        (type === "user_login"
          ? "/login"
          : type === "user_registered"
            ? "/register"
            : window.location.pathname),
    );
    if (!context) return;
    const key = [
      context.session_id,
      type,
      context.page_path,
      options.productId ?? "",
    ].join(":");
    const now = Date.now();
    if (now - (recent.get(key) ?? 0) < 1000) return;
    recent.set(key, now);
    if (recent.size > 100)
      for (const [entry, time] of recent)
        if (now - time > 60000) recent.delete(entry);
    void api(
      "/events",
      {
        method: "POST",
        body: JSON.stringify({
          ...context,
          event_type: type,
          product_id: options.productId,
          referrer_source: source(),
          metadata: options.surface ? { surface: options.surface } : {},
        }),
        keepalive: true,
      },
      true,
      { optional: true },
    ).catch(() => undefined);
  } catch {
    /* Tracking must never interrupt the site. */
  }
}
export function trackRoute(path: string, role?: string) {
  if (!knownPath.test(path) || role === "admin") {
    lastRoute = "";
    return;
  }
  if (lastRoute === path) return;
  lastRoute = path;
  track("page_view", { pagePath: path, role });
  if (path === "/wholesale") track("wholesale_view", { pagePath: path, role });
}
