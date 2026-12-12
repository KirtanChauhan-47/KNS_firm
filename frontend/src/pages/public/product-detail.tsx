import { useEffect } from "react";
import { track } from "../../features/analytics/tracking";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import {
  ErrorState,
  Eyebrow,
  Loading,
  QuoteButton,
  WhatsAppButton,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import {
  ProductCard,
  ProductImage,
  useProducts,
} from "../../features/products/products";
import { keys } from "../../lib/query";
import { services } from "../../services";
import { NotFound } from "./information";

export default function ProductDetail() {
  const slug = useParams().slug ?? "";
  const product = useQuery({
    queryKey: keys.product(slug),
    queryFn: () => services.products.get(slug),
  });
  const products = useProducts();
  useEffect(() => {
    if (product.data?.id)
      track("product_view", { productId: product.data.id, surface: "product" });
  }, [product.data?.id]);
  if (product.isPending)
    return (
      <div className="container section">
        <Loading label="Loading product…" />
      </div>
    );
  if (product.isError)
    return (
      <div className="container section">
        <ErrorState
          error={product.error}
          retry={() => void product.refetch()}
        />
      </div>
    );
  const item = product.data;
  if (!item) return <NotFound />;
  const related =
    products.data?.filter((entry) => entry.slug !== item.slug).slice(0, 3) ??
    [];
  return (
    <>
      <Seo
        title={item.name}
        path={"/products/" + item.slug}
        description={item.description}
        image={item.image || undefined}
      />
      <section className="section detail-section">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/products">Products</Link>
            <span>/</span>
            <span aria-current="page">{item.name}</span>
          </nav>
          <div className="detail-grid">
            <figure className="feature-image">
              <ProductImage item={item} eager />
              <figcaption>{item.imageCaption}</figcaption>
            </figure>
            <div>
              <Eyebrow>{item.category}</Eyebrow>
              <h1>{item.name}</h1>
              <p className="lead">{item.description}</p>
              <dl className="facts">
                <div>
                  <dt>Availability</dt>
                  <dd>{item.availability}</dd>
                </div>
                <div>
                  <dt>Specifications</dt>
                  <dd>{item.specification}</dd>
                </div>
                <div>
                  <dt>Packaging</dt>
                  <dd>{item.packaging}</dd>
                </div>
                <div>
                  <dt>Potential uses</dt>
                  <dd>{item.applications.join(", ")}</dd>
                </div>
              </dl>
              <div className="button-row">
                <QuoteButton
                  to={"/wholesale?product=" + item.slug + "#enquiry"}
                />
                <WhatsAppButton
                  message={
                    "Hello, I would like to enquire about " + item.name + "."
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section plans-section">
          <div className="container">
            <h2>Related products</h2>
            <div className="product-grid">
              {related.map((entry) => (
                <ProductCard key={entry.slug} item={entry} />
              ))}
            </div>
            <p className="image-note">Catalogue imagery is illustrative.</p>
          </div>
        </section>
      )}
    </>
  );
}
