import { createMiddleware } from "hono/factory";
import { origins } from "../config/supabase";
import type { AppEnv } from "../types/index";
import { ApiError } from "../utils/errors";
export const cors = createMiddleware<AppEnv>(async (c, next) => {
  const origin = c.req.header("Origin");
  c.header("Vary", "Origin");
  if (origin && !origins(c.env).includes(origin))
    throw new ApiError(403, "ORIGIN_DENIED", "This origin is not allowed.");
  if (origin) c.header("Access-Control-Allow-Origin", origin);
  c.header("Access-Control-Allow-Methods", "GET,POST,PATCH,OPTIONS");
  c.header("Access-Control-Allow-Headers", "Authorization,Content-Type");
  c.header("Access-Control-Max-Age", "600");
  if (c.req.method === "OPTIONS") return c.body(null, 204);
  await next();
});
