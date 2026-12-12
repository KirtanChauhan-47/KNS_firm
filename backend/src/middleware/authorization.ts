import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../types/index";
import { ApiError } from "../utils/errors";
export const authenticated = createMiddleware<AppEnv>(async (c, next) => {
  if (!c.get("identity"))
    throw new ApiError(401, "AUTH_REQUIRED", "Sign in to continue.");
  await next();
});
export const adminOnly = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get("identity")?.profile.role !== "admin")
    throw new ApiError(403, "FORBIDDEN", "Administrator access is required.");
  await next();
});
