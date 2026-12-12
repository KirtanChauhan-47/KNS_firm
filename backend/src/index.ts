import { Hono } from "hono";
import { supabase } from "./config/supabase";
import { optionalAuth } from "./middleware/auth";
import { cors } from "./middleware/cors";
import { errors } from "./middleware/errors";
import { admin } from "./routes/admin";
import { auth } from "./routes/auth";
import { enquiryRoutes } from "./routes/enquiries";
import { eventRoutes } from "./routes/events";
import { health } from "./routes/health";
import { productRoutes } from "./routes/products";
import { dependencies } from "./services/index";
import type { AppEnv, Bindings, Dependencies } from "./types/index";
export function createApp(overrides: Partial<Dependencies> = {}) {
  const deps = { ...dependencies, ...overrides };
  const app = new Hono<AppEnv>();
  app.onError(errors);
  app.use("*", async (c, next) => {
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Cache-Control", "no-store");
    c.header("Referrer-Policy", "no-referrer");
    c.header("X-Frame-Options", "DENY");
    c.header("X-Robots-Tag", "noindex, nofollow");
    await next();
  });
  app.use("/api/*", cors);
  app.route("/api/health", health);
  app.route("/api/products", productRoutes(deps));
  app.use("/api/auth/*", optionalAuth(deps));
  app.use("/api/admin/*", optionalAuth(deps));
  app.use("/api/enquiries", optionalAuth(deps));
  app.use("/api/enquiries/*", optionalAuth(deps));
  app.use("/api/events", optionalAuth(deps));
  app.route("/api/auth", auth);
  app.route("/api/admin", admin);
  app.route("/api/enquiries", enquiryRoutes(deps));
  app.route("/api/events", eventRoutes(deps));
  app.notFound((c) =>
    c.json(
      { error: { code: "NOT_FOUND", message: "Endpoint not found." } },
      404,
    ),
  );
  return app;
}
const app = createApp();
export default {
  fetch: app.fetch,
  async scheduled(_controller: ScheduledController, env: Bindings) {
    const days = Number(env.EVENT_RETENTION_DAYS ?? 90);
    if (!Number.isInteger(days) || days < 1 || days > 365)
      throw new Error("Invalid event retention configuration.");
    const { error } = await supabase(env, undefined, true).rpc(
      "purge_activity_events",
      { p_days: days },
    );
    if (error) throw new Error("Event retention cleanup failed.");
  },
};
