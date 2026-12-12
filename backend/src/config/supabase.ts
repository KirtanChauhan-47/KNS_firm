import { createClient } from "@supabase/supabase-js";
import type { Bindings } from "../types/index";
import { ApiError } from "../utils/errors";
export function supabase(env: Bindings, token?: string, secret = false) {
  const key = secret
    ? env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY
    : env.SUPABASE_PUBLISHABLE_KEY;
  if (!env.SUPABASE_URL || !key)
    throw new ApiError(
      503,
      "NOT_CONFIGURED",
      "The service is not configured yet.",
    );
  return createClient(env.SUPABASE_URL, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    ...(token
      ? { global: { headers: { Authorization: `Bearer ${token}` } } }
      : {}),
  });
}
export function origins(env: Bindings) {
  return (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}
