import type { Product } from "../types/domain";

export const catalogue: Product[] = [
  {
    slug: "fresh-oyster-mushrooms",
    name: "Fresh Oyster Mushrooms",
    category: "Fresh mushrooms",
    description:
      "Delicate, fan-shaped oyster mushrooms with a tender bite. A versatile ingredient for menus, produce counters and wholesale sourcing discussions.",
    availability: "Enquire for availability",
    image: "/images/fresh.webp",
    imageAlt: "Fresh grey oyster mushrooms arranged on olive linen",
    imageCaption: "Illustrative product photography",
    packaging: "Available on request",
    specification: "Available on request",
    applications: ["Restaurant menus", "Produce retail", "Food service"],
    active: true,
  },
  {
    slug: "dried-oyster-mushrooms",
    name: "Dried Oyster Mushrooms",
    category: "Dried mushrooms",
    description:
      "A proposed dried format for preparing broths, sauces and other dishes where mushroom flavour is central.",
    availability: "Planned",
    image: "/images/dried.webp",
    imageAlt: "Dried oyster mushrooms on an earthenware plate",
    imageCaption: "Illustrative product photography",
    packaging: "Available on request",
    specification: "Available on request",
    applications: ["Stocks and broths", "Food processing", "Pantry ranges"],
    active: true,
  },
  {
    slug: "oyster-mushroom-powder",
    name: "Oyster Mushroom Powder",
    category: "Mushroom powder",
    description:
      "A proposed ground mushroom ingredient for savoury blends and food product development.",
    availability: "Planned",
    image: "/images/powder.webp",
    imageAlt: "Mushroom powder in a dark ceramic bowl",
    imageCaption: "Illustrative product photography",
    packaging: "Available on request",
    specification: "Available on request",
    applications: ["Seasonings", "Sauces and mixes", "Ingredient development"],
    active: true,
  },
  {
    slug: "value-added-mushrooms",
    name: "Value-Added Mushrooms",
    category: "Value-added products",
    description:
      "A proposed product range exploring mushroom snacks, pickles and ready-to-cook formats.",
    availability: "Planned",
    image: "/images/value.webp",
    imageAlt: "Prepared oyster mushrooms on a ceramic plate",
    imageCaption: "Illustrative product photography",
    packaging: "Available on request",
    specification: "Available on request",
    applications: [
      "Specialty retail",
      "Food service",
      "New product development",
    ],
    active: true,
  },
];
