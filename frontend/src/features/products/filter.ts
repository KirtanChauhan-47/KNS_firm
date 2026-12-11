import type { Category, Product } from "../../types/domain";

export function filterProducts(
  products: Product[],
  term: string,
  category: Category | "",
) {
  const words = term.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return products.filter((product) => {
    const text = [product.name, product.category, product.description]
      .join(" ")
      .toLocaleLowerCase();
    return (
      (!category || product.category === category) &&
      words.every((word) => text.includes(word))
    );
  });
}
