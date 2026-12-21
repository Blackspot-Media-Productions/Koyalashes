import { CATEGORY_ALIASES, DEFAULT_CURRENCY } from "~/lib/config";
import type {
  Cart,
  Collection,
  Product,
  StoreCategory,
  StoreFilters,
} from "~/lib/types";
import type { SCartNode, SCollectionNode, SFilter, SProductNode } from "./types";

export function toCollection(collection: SCollectionNode): Collection {
  return {
    id: collection.id,
    slug: collection.handle,
    title: collection.title,
    image: collection.image,
    ...(collection.products ? { hasProducts: collection.products.nodes.length > 0 } : {}),
  };
}

export function toProduct(product: SProductNode): Product {
  return {
    id: product.id,
    slug: product.handle,
    title: product.title,
    description: product.description,
    category: product.category,
    collections: product.collections.nodes.map(toCollection),
    images: product.images.nodes,
    options: product.options.map((option) => ({
      name: option.name,
      values: option.optionValues.map((value) => value.name),
    })),
    variants: product.variants.nodes,
    priceRange: product.priceRange,
    createdAt: product.createdAt,
  };
}

export function toCart(cart: SCartNode): Cart {
  return {
    id: cart.id,
    checkoutUrl: cart.checkoutUrl,
    totalQuantity: cart.totalQuantity,
    subtotal: cart.cost.subtotalAmount ?? {
      amount: "0",
      currencyCode: DEFAULT_CURRENCY,
    },
    discountCodes: cart.discountCodes,
    items: cart.lines.nodes.filter((line) => line.merchandise?.id),
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Builds the category list and price ceiling from Shopify's search filters. */
export function toStoreFilters(filters: SFilter[]): StoreFilters {
  const categories: StoreCategory[] = [];
  let priceMax = 0;

  for (const filter of filters) {
    if (filter.id === "filter.p.t.category") {
      for (const value of filter.values) {
        const id = (JSON.parse(value.input) as { category?: { id?: string } })
          .category?.id;
        if (!id) continue;
        const alias = CATEGORY_ALIASES[value.label];
        categories.push({
          id,
          slug: alias?.slug ?? slugify(value.label),
          label: alias?.label ?? value.label,
        });
      }
    }

    if (filter.type === "PRICE_RANGE") {
      const input = JSON.parse(filter.values[0]?.input ?? "{}") as {
        price?: { max?: number };
      };
      priceMax = Math.max(priceMax, Math.ceil(input.price?.max ?? 0));
    }
  }

  return { categories, priceMax: priceMax || 100 };
}

/** Finds the store category a product belongs to (Shopify returns a full GID on products). */
export function categoryOfProduct(
  categories: StoreCategory[],
  product: Pick<Product, "category">,
) {
  const productCategoryId = product.category?.id;
  if (!productCategoryId) return undefined;
  return categories.find(
    (category) =>
      productCategoryId === category.id ||
      productCategoryId.endsWith(`/${category.id}`),
  );
}
