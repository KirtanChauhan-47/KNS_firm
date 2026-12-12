import { config } from "../config/site";
import { ServiceError } from "../lib/query";
import { supabase } from "./supabase";
export async function api<T>(
  path: string,
  options: RequestInit = {},
  authenticated = true,
  policy: { optional?: boolean } = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (authenticated && supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error)
      throw new ServiceError(
        "INVALID_SESSION",
        "Your session expired. Sign in again.",
      );
    if (data.session)
      headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }
  let response: Response;
  try {
    response = await fetch(config.apiBaseUrl.replace(/\/$/, "") + path, {
      ...options,
      headers,
      signal: options.signal ?? AbortSignal.timeout(15000),
    });
  } catch {
    throw new ServiceError(
      "NETWORK_ERROR",
      "Unable to reach the service. Please try again.",
    );
  }
  const body = (await response.json().catch(() => null)) as {
    data: T;
    error?: { code: string; message: string };
  } | null;
  if (!response.ok || !body || !("data" in body)) {
    if (response.status === 401 && !policy.optional)
      window.dispatchEvent(new Event("kns:session-expired"));
    throw new ServiceError(
      body?.error?.code ?? "SERVICE_ERROR",
      body?.error?.message ?? "The service is temporarily unavailable.",
    );
  }
  return body.data;
}
