import { Hono } from "hono";
import { authenticated } from "../middleware/authorization";
import type { AppEnv } from "../types/index";
export const auth = new Hono<AppEnv>()
  .use("*", authenticated)
  .get("/me", (c) => c.json({ data: c.get("identity")!.profile }));
