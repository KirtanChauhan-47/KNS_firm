import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Image } from "lucide-react";
import { Link } from "react-router";
import { keys } from "../../lib/query";
import { services } from "../../services";
import type { Product } from "../../types/domain";

export function useProducts() {
  return useQuery({ queryKey: keys.products, queryFn: services.products.list });
}
export function ProductImage({
  item,
  eager = false,
}: {
  item: Product;
  eager?: boolean;
}) {
  return item.image ? (
    <img
      src={item.image}
      alt={item.imageAlt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      width="768"
      height="512"
    />
  ) : (
    <div className="image-placeholder">
      <Image aria-hidden="true" />
      <span>Product image pending</span>
    </div>
  );
}
export function ProductCard({ item }: { item: Product }) {
  return (
    <article className="product-card">
      <Link
        className="product-photo"
        to={"/products/" + item.slug}
        tabIndex={-1}
        aria-hidden="true"
      >
        <ProductImage item={item} />
      </Link>
      <div className="product-topline">
        <span>{item.category}</span>
        <span className="availability">{item.availability}</span>
      </div>
      <h3>
        <Link to={"/products/" + item.slug}>
          {item.name}
          <ArrowUpRight size={20} aria-hidden="true" />
        </Link>
      </h3>
      <p>{item.description}</p>
      <Link
        className="sub-link"
        aria-label={"Wholesale enquiry for " + item.name}
        to={"/wholesale?product=" + item.slug + "#enquiry"}
      >
        Wholesale enquiry
      </Link>
    </article>
  );
}
