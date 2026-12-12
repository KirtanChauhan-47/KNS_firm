import type { Context } from "hono";
import type { AppEnv } from "../types/index";
import { ApiError } from "../utils/errors";
export async function rateLimit(c: Context<AppEnv>, type: "enquiry" | "event") {
  const binding =
    type === "enquiry" ? c.env.ENQUIRY_LIMITER : c.env.EVENT_LIMITER;
  if (!binding || !c.env.RATE_LIMIT_SALT) {
    if (c.env.APP_ENV === "development" || c.env.APP_ENV === "test") return;
    throw new ApiError(
      503,
      "ABUSE_CONTROL_UNAVAILABLE",
      "Public submissions are temporarily unavailable.",
    );
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(c.env.RATE_LIMIT_SALT),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const value = `${type}:${c.req.header("CF-Connecting-IP") ?? "unknown"}`;
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value),
  );
  const bucket = Array.from(new Uint8Array(signature))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
  if (!(await binding.limit({ key: bucket })).success) {
    c.header("Retry-After", "60");
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Too many requests. Please wait a minute.",
    );
  }
}
