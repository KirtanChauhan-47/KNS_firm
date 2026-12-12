import { createClient } from "@supabase/supabase-js";
import { config } from "../config/site";
import { ServiceError } from "../lib/query";
export const supabase =
  config.supabaseUrl && config.supabaseKey
    ? createClient(config.supabaseUrl, config.supabaseKey, {
        auth: {
          flowType: "pkce",
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      })
    : null;
export function requireSupabase() {
  if (!supabase)
    throw new ServiceError(
      "NOT_CONFIGURED",
      "Accounts are not configured yet. Please contact the business directly.",
    );
  return supabase;
}
export function authError(error: { code?: string } | null) {
  if (!error) return;
  const messages: Record<string, string> = {
    email_not_confirmed: "Verify your email before signing in.",
    invalid_credentials: "Email or password is incorrect.",
    over_email_send_rate_limit:
      "Too many email requests. Please wait before trying again.",
    otp_expired: "This verification link expired. Request another email.",
    weak_password: "Choose a stronger password.",
  };
  throw new ServiceError(
    error.code ?? "AUTH_ERROR",
    messages[error.code ?? ""] ??
      "Authentication could not be completed. Please try again.",
  );
}
export function authRedirect(path: "/auth/callback" | "/reset-password") {
  return new URL(path, window.location.origin).href;
}
