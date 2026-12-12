import { Hono } from "hono";
import type { AppEnv } from "../types/index";
export const health = new Hono<AppEnv>().get("/", (c) =>
  c.json({ data: { status: "ok" } }),
);
