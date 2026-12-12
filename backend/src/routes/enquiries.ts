import { Hono } from "hono";
import { rateLimit } from "../middleware/abuse";
import { authenticated } from "../middleware/authorization";
import { jsonBody, validate } from "../middleware/validation";
import { enquiryInput, pagination } from "../schemas/index";
import type { AppEnv, Dependencies } from "../types/index";
export function enquiryRoutes(deps: Dependencies) {
  return new Hono<AppEnv>()
    .post("/", async (c) => {
      await rateLimit(c, "enquiry");
      const input = validate(enquiryInput, await jsonBody(c, 32768));
      await deps.turnstile(c.env, input.turnstile_token, input.request_key);
      const identity = c.get("identity");
      const track =
        c.env.APP_ENV === "production" &&
        c.env.TRACKING_ENABLED === "true" &&
        identity?.profile.role !== "admin";
      return c.json(
        {
          data: await deps.submit(
            c.env,
            input,
            identity?.profile.id ?? null,
            track,
          ),
        },
        201,
      );
    })
    .get("/me", authenticated, async (c) =>
      c.json({
        data: await c
          .get("repository")
          .enquiries(
            validate(pagination.strict(), c.req.query()),
            c.get("identity")!.profile.id,
          ),
      }),
    );
}
