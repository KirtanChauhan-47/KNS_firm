import { Hono } from "hono";
import { adminOnly, authenticated } from "../middleware/authorization";
import { jsonBody, validate } from "../middleware/validation";
import {
  analyticsQuery,
  activityQuery,
  enquiryQuery,
  pagination,
  productInput,
  productPatch,
  productQuery,
  statusInput,
  uuid,
} from "../schemas/index";
import type { AppEnv } from "../types/index";
import { ApiError } from "../utils/errors";
export const admin = new Hono<AppEnv>()
  .use("*", authenticated, adminOnly)
  .get("/users", async (c) =>
    c.json({
      data: await c
        .get("repository")
        .users(validate(pagination.strict(), c.req.query())),
    }),
  )
  .get("/enquiries", async (c) =>
    c.json({
      data: await c
        .get("repository")
        .enquiries(validate(enquiryQuery, c.req.query())),
    }),
  )
  .get("/enquiries/:id", async (c) => {
    const item = await c
      .get("repository")
      .enquiry(validate(uuid, c.req.param("id")));
    if (!item) throw new ApiError(404, "NOT_FOUND", "Enquiry not found.");
    return c.json({ data: item });
  })
  .patch("/enquiries/:id", async (c) => {
    const id = validate(uuid, c.req.param("id"));
    const { status } = validate(statusInput, await jsonBody(c, 1024));
    return c.json({ data: await c.get("repository").setStatus(id, status) });
  })
  .get("/products", async (c) =>
    c.json({
      data: await c
        .get("repository")
        .products(validate(productQuery, c.req.query()), true),
    }),
  )
  .post("/products", async (c) => {
    const input = validate(productInput, await jsonBody(c, 16384));
    input.slug ??= input.name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return c.json(
      {
        data: await c
          .get("repository")
          .saveProduct(validate(productInput, input)),
      },
      201,
    );
  })
  .patch("/products/:id", async (c) =>
    c.json({
      data: await c
        .get("repository")
        .saveProduct(
          validate(productPatch, await jsonBody(c, 16384)),
          validate(uuid, c.req.param("id")),
        ),
    }),
  )
  .get("/analytics", async (c) =>
    c.json({
      data: await c
        .get("repository")
        .analytics(validate(analyticsQuery, c.req.query())),
    }),
  )
  .get("/activity", async (c) =>
    c.json({
      data: await c
        .get("repository")
        .activity(validate(activityQuery, c.req.query())),
    }),
  );
