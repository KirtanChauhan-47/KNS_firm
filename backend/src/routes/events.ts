import { Hono } from "hono";
import { rateLimit } from "../middleware/abuse";
import { jsonBody, validate } from "../middleware/validation";
import { eventInput } from "../schemas/index";
import type { AppEnv, Dependencies } from "../types/index";
export function eventRoutes(deps: Dependencies) {
  return new Hono<AppEnv>().post("/", async (c) => {
    await rateLimit(c, "event");
    const input = validate(eventInput, await jsonBody(c, 2048));
    const identity = c.get("identity");
    if (
      c.env.APP_ENV === "production" &&
      c.env.TRACKING_ENABLED === "true" &&
      identity?.profile.role !== "admin"
    ) {
      if (
        !["user_login", "user_registered"].includes(input.event_type) ||
        identity
      )
        await deps.event(c.env, input, identity?.profile.id ?? null);
    }
    return c.json({ data: { accepted: true } }, 202);
  });
}
