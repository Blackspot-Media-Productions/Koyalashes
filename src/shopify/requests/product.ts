import { shopifyRequest } from "~/lib/shopify-client";
import type { Collection, Product, StoreFilters } from "~/lib/types";
import {
  collectionsQuery,
  latestProductsQuery,
  productByHandleQuery,
  productsByCollectionQuery,
  searchProductsQuery,
  storeFiltersQuery,
} from "../queries/product.query";
import type { SCollectionNode, SFilter, SPageInfo, SProductNode } from "../types";
import { toCollection, toProduct, toStoreFilters } from "../utils";

/** Returns the product with this handle, or null when it does not exist. */
export async function getProductBySlug(handle: string): Promise<Product | null> {
  const data = await shopifyRequest<{ product: SProductNode | null }>(
    productByHandleQuery,
    { handle },
  );
  return data.product ? toProduct(data.product) : null;
}

export async function getCollections(first = 100): Promise<Collection[]> {
  const data = await shopifyRequest<{ collections: { nodes: SCollectionNode[] } }>(
    collectionsQuery,
    { first },
  );
  return data.collections.nodes.map(toCollection);
}

/** Best-selling products in a collection. Returns [] when the collection does not exist. */
export async function getProductsByCollection(
  handle: string,
  first = 4,
): Promise<Product[]> {
  const data = await shopifyRequest<{
    collection: { products: { nodes: SProductNode[] } } | null;
  }>(productsByCollectionQuery, { handle, first });
  return data.collection?.products.nodes.map(toProduct) ?? [];
}

export async function getLatestProducts(first = 3): Promise<Product[]> {
  const data = await shopifyRequest<{ products: { nodes: SProductNode[] } }>(
    latestProductsQuery,
    { first },
  );
  return data.products.nodes.map(toProduct);
}

export type ProductSearch = {
  /** Free-text search; empty means every product. */
  text?: string;
  /** Shopify taxonomy category IDs. Several IDs match any of them. */
  categoryIds?: string[];
  price?: { min: number; max: number };
};

const SEARCH_PAGE_SIZE = 100;
const SEARCH_MAX_PAGES = 10;

/**
 * Returns every product matching the search, following Shopify's cursor
 * pagination (up to 1,000 products). Sorting and paging for display happen
 * in the UI, because Shopify search cannot sort by date or filter by collection.
 */
export async function searchProducts(search: ProductSearch): Promise<Product[]> {
  const filters: Record<string, unknown>[] = [
    ...(search.categoryIds ?? []).map((id) => ({ category: { id } })),
  ];
  if (search.price) {
    filters.push({ price: { min: search.price.min, max: search.price.max } });
  }

  const products: Product[] = [];
  let after: string | null = null;

  for (let page = 0; page < SEARCH_MAX_PAGES; page++) {
    const data: { search: { nodes: SProductNode[]; pageInfo: SPageInfo } } =
      await shopifyRequest(searchProductsQuery, {
        query: search.text?.trim() || "*",
        filters,
        first: SEARCH_PAGE_SIZE,
        after,
      });

    // Search can return non-product nodes as empty objects; skip them.
    products.push(...data.search.nodes.filter((node) => node.id).map(toProduct));

    if (!data.search.pageInfo.hasNextPage) break;
    after = data.search.pageInfo.endCursor;
  }

  return products;
}

export async function getStoreFilters(): Promise<StoreFilters> {
  const data = await shopifyRequest<{ search: { productFilters: SFilter[] } }>(
    storeFiltersQuery,
  );
  return toStoreFilters(data.search.productFilters);
}
