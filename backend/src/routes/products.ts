import { Hono } from "hono";
import { validate } from "../middleware/validation";
import { productQuery, slug } from "../schemas/index";
import type { AppEnv, Dependencies } from "../types/index";
import { ApiError } from "../utils/errors";
export function productRoutes(deps: Dependencies) {
  return new Hono<AppEnv>()
    .get("/", async (c) =>
      c.json({
        data: await deps
          .repository(c.env)
          .products(validate(productQuery, c.req.query()), false),
      }),
    )
    .get("/:slug", async (c) => {
      const product = await deps
        .repository(c.env)
        .product(validate(slug, c.req.param("slug")));
      if (!product) throw new ApiError(404, "NOT_FOUND", "Product not found.");
      return c.json({ data: product });
    });
}
