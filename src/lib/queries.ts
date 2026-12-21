import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  getCollections,
  getStoreFilters,
  searchProducts,
} from "~/shopify/requests/product";
import { env } from "./env";
import { readPersisted, writePersisted } from "./persisted";
import { getTimeFromMinutes } from "./utils";

const THIRTY_MINUTES = getTimeFromMinutes(30);

/**
 * Query options for store-wide data that is also kept in the browser between
 * visits. A saved copy is shown at once; once it is older than staleTime,
 * React Query fetches a fresh copy in the background and saves that.
 */
function persistedQuery<T>(key: string, fetch: () => Promise<T>) {
  const storageKey = `sa-cache-${key}`;
  const saved = readPersisted<T>(storageKey, env.storeDomain);
  return queryOptions({
    queryKey: [key],
    queryFn: async () => {
      const data = await fetch();
      writePersisted(storageKey, env.storeDomain, data);
      return data;
    },
    initialData: saved?.data,
    initialDataUpdatedAt: saved?.savedAt,
    staleTime: THIRTY_MINUTES,
  });
}

export const collectionsQueryOptions = persistedQuery("collections", () => getCollections());

export const storeFiltersQueryOptions = persistedQuery("store-filters", getStoreFilters);

/** Every product in one store category, newest first. */
export const categoryProductsQueryOptions = (categoryId: string | undefined) =>
  queryOptions({
    queryKey: ["category-products", categoryId],
    queryFn: async () => {
      const products = await searchProducts({
        categoryIds: categoryId ? [categoryId] : [],
      });
      return products.toSorted(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    },
    enabled: Boolean(categoryId),
    staleTime: THIRTY_MINUTES,
  });

/** Collections and categories are loaded by the root route before any page renders. */
export function useCollections() {
  return useSuspenseQuery(collectionsQueryOptions).data;
}

export function useStoreFilters() {
  return useSuspenseQuery(storeFiltersQueryOptions).data;
}
