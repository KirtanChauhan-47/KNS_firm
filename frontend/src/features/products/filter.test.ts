import { describe, expect, it } from "vitest";
import { catalogue } from "../../services/catalogue";
import { filterProducts } from "./filter";

describe("product filters", () => {
  it("combines normalized text and category", () => {
    expect(
      filterProducts(catalogue, " OYSTER  powder ", "Mushroom powder").map(
        (item) => item.slug,
      ),
    ).toEqual(["oyster-mushroom-powder"]);
  });
  it("handles blank and unmatched searches", () => {
    expect(filterProducts(catalogue, "  ", "")).toHaveLength(catalogue.length);
    expect(filterProducts(catalogue, "pineapple", "Fresh mushrooms")).toEqual(
      [],
    );
  });
});
