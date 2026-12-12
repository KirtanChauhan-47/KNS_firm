import { createMiddleware } from "hono/factory";
import type { AppEnv, Dependencies } from "../types/index";
import { ApiError } from "../utils/errors";
export function optionalAuth(deps: Dependencies) {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (c.get("identity")) {
      await next();
      return;
    }
    const header = c.req.header("Authorization");
    if (header !== undefined) {
      const token = /^Bearer ([^\s]{1,8192})$/i.exec(header)?.[1];
      if (!token)
        throw new ApiError(
          401,
          "INVALID_SESSION",
          "Sign in again to continue.",
        );
      const id = await deps.verify(c.env, token);
      const repository = deps.repository(c.env, token);
      const profile = await repository.profile(id);
      if (!profile || !["admin", "customer"].includes(profile.role))
        throw new ApiError(
          403,
          "PROFILE_UNAVAILABLE",
          "Your account profile is not available.",
        );
      c.set("identity", { profile, token });
      c.set("repository", repository);
    }
    await next();
  });
}
