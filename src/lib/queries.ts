import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  getCollections,
  getStoreFilters,
  searchProducts,
} from "~/shopify/requests/product";
import { getTimeFromMinutes } from "./utils";

const THIRTY_MINUTES = getTimeFromMinutes(30);

export const collectionsQueryOptions = queryOptions({
  queryKey: ["collections"],
  queryFn: () => getCollections(),
  staleTime: THIRTY_MINUTES,
});

export const storeFiltersQueryOptions = queryOptions({
  queryKey: ["store-filters"],
  queryFn: getStoreFilters,
  staleTime: THIRTY_MINUTES,
});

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
