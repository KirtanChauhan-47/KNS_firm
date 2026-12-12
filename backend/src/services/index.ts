import { origins, supabase } from "../config/supabase";
import { createRepository } from "../repositories/supabase";
import type { Dependencies, Receipt } from "../types/index";
import { ApiError, databaseError } from "../utils/errors";
export const dependencies: Dependencies = {
  repository: createRepository,
  async verify(env, token) {
    const { data, error } = await supabase(env).auth.getUser(token);
    if (error && error.status && error.status >= 500)
      throw new ApiError(
        503,
        "AUTH_UNAVAILABLE",
        "Authentication is temporarily unavailable.",
      );
    if (error || !data.user || !data.user.email_confirmed_at)
      throw new ApiError(
        401,
        "INVALID_SESSION",
        "Sign in with a verified account to continue.",
      );
    return data.user.id;
  },
  async submit(env, input, userId, track) {
    const { turnstile_token: _token, tracking, ...payload } = input;
    void _token;
    const { data, error } = await supabase(env, undefined, true).rpc(
      "create_enquiry",
      {
        p_payload: payload,
        p_user_id: userId,
        p_tracking: track ? (tracking ?? null) : null,
      },
    );
    databaseError(error);
    return data as Receipt;
  },
  async event(env, input, userId) {
    const { error } = await supabase(env, undefined, true).rpc(
      "record_activity",
      { p_event: input, p_user_id: userId },
    );
    databaseError(error);
  },
  async turnstile(env, token, requestKey) {
    if (!env.TURNSTILE_SECRET_KEY) {
      if (env.APP_ENV === "development" || env.APP_ENV === "test") return;
      throw new ApiError(
        503,
        "ABUSE_CONTROL_UNAVAILABLE",
        "Form protection is not configured yet.",
      );
    }
    if (!token)
      throw new ApiError(
        400,
        "TURNSTILE_REQUIRED",
        "Complete the form security check.",
      );
    let result: { success?: boolean; hostname?: string; action?: string };
    try {
      const response = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            secret: env.TURNSTILE_SECRET_KEY,
            response: token,
            idempotency_key: requestKey,
          }),
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!response.ok) throw new Error();
      result = await response.json();
    } catch {
      throw new ApiError(
        503,
        "ABUSE_CONTROL_UNAVAILABLE",
        "The security check is temporarily unavailable. Try again.",
      );
    }
    const hosts = origins(env).map((v) => new URL(v).hostname);
    if (
      !result.success ||
      result.action !== "enquiry" ||
      !result.hostname ||
      !hosts.includes(result.hostname)
    )
      throw new ApiError(
        400,
        "TURNSTILE_FAILED",
        "The security check expired or failed. Please try again.",
      );
  },
};
