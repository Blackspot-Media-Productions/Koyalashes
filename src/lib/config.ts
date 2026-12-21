/**
 * Store-level settings that are brand decisions rather than data.
 * Product data (categories, price ranges, collections) comes from Shopify.
 */

/** Handle of the Shopify collection used for the home page hero and "featured" sorting. */
export const FEATURED_COLLECTION = "featured";

/** Currency used when Shopify does not return one (empty cart, missing price). */
export const DEFAULT_CURRENCY = "GBP";

/** Products shown per page on the /products listing. */
export const PRODUCTS_PER_PAGE = 6;

/**
 * Friendly URL slugs and labels for Shopify taxonomy categories.
 * Keyed by the category name Shopify returns. Categories not listed here
 * still work: their slug is derived from the Shopify name.
 */
export const CATEGORY_ALIASES: Record<string, { slug: string; label: string }> = {
  "False Eyelashes": { slug: "eyelashes", label: "Eyelashes" },
  Wigs: { slug: "wigs", label: "Wigs" },
};

/** Sort choices on the /products listing, in menu order. */
export const SORT_OPTIONS = ["newest", "oldest", "featured", "price-asc", "price-desc"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const SORT_LABELS: Record<SortOption, string> = {
  newest: "Newest",
  oldest: "Oldest",
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
};
