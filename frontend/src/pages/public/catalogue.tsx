import { Search } from "lucide-react";
import { useSearchParams } from "react-router";
import {
  Empty,
  ErrorState,
  Loading,
  PageIntro,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { Button } from "../../components/ui/button";
import { Field } from "../../components/ui/fields";
import { categories } from "../../config/site";
import { useQuery } from "@tanstack/react-query";
import { services } from "../../services";
import { Pagination } from "../../components/ui/pagination";
import { ProductCard } from "../../features/products/products";

export default function Catalogue() {
  const [params, setParams] = useSearchParams();
  const term = params.get("q") ?? "";
  const category =
    categories.find((value) => value === params.get("category")) ?? "";
  const page = Math.max(1, Math.min(10000, Number(params.get("page")) || 1));
  const products = useQuery({
    queryKey: ["products", "catalogue", term, category, page],
    queryFn: () =>
      services.pages.products({ search: term, category, page, pageSize: 12 }),
  });
  const items = products.data?.items ?? [];
  function update(filter: string, value: string) {
    const next = new URLSearchParams(params);
    if (filter !== "page") next.delete("page");
    if (value) next.set(filter, value);
    else next.delete(filter);
    setParams(next, { replace: true, preventScrollReset: true });
  }
  return (
    <>
      <Seo
        title="Products"
        path="/products"
        description="Browse fresh oyster mushrooms and planned dried, powdered and value-added formats."
      />
      <PageIntro eyebrow="Product catalogue" title="Explore our mushrooms.">
        Browse formats for food service, retail and processing. Contact us to
        discuss availability or share interest in a planned product.
      </PageIntro>
      <section className="section catalogue-section">
        <div className="container">
          <div className="catalogue-filters">
            <Field label="Search products">
              <input
                type="search"
                placeholder="e.g. oyster mushrooms"
                value={term}
                onChange={(event) => update("q", event.target.value)}
              />
            </Field>
            <Field label="Category">
              <select
                value={category}
                onChange={(event) => update("category", event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            {(term || category) && (
              <Button
                variant="outline"
                onClick={() => setParams({}, { replace: true })}
              >
                Clear filters
              </Button>
            )}
          </div>
          {products.isPending ? (
            <Loading label="Loading products…" />
          ) : products.isError ? (
            <ErrorState
              error={products.error}
              retry={() => void products.refetch()}
            />
          ) : (
            <>
              <p className="results-count" aria-live="polite">
                <Search size={15} aria-hidden="true" />
                {products.data?.total ?? 0}{" "}
                {products.data?.total === 1 ? "product" : "products"}
              </p>
              {items.length ? (
                <>
                  <div className="product-grid">
                    {items.map((item) => (
                      <ProductCard key={item.slug} item={item} />
                    ))}
                  </div>
                  <Pagination
                    page={page}
                    pageSize={12}
                    total={products.data?.total ?? 0}
                    onPage={(value) => update("page", String(value))}
                  />
                  <p className="image-note">
                    Catalogue imagery is illustrative.
                  </p>
                </>
              ) : (
                <Empty
                  title={
                    term || category
                      ? "No matching products"
                      : "No products to display"
                  }
                >
                  {term || category
                    ? "Try clearing the filters or searching for another product."
                    : "Check again later or contact us about your requirements."}
                </Empty>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
