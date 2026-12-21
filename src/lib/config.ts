/**
 * Store-level settings that are brand decisions rather than data.
 * Product data (categories, price ranges, collections) comes from Shopify.
 */

/** The brand as shown across the site, in page titles and in link previews. */
export const BRAND_NAME = "Sharn Anastacia";
export const BRAND_TAGLINE = "Lashes and wigs made to turn heads.";

/** Handle of the Shopify collection used for the home page spotlight and "featured" sorting. */
export const FEATURED_COLLECTION = "featured";

/** Handle of the collection behind "Customer favourites" and the "Best seller" badge. */
export const BEST_SELLERS_COLLECTION = "best-sellers";

/** Products created within this many days get a "New" badge. */
export const NEW_PRODUCT_DAYS = 30;

/**
 * Text for the thin bar above the navigation, e.g. a delivery offer or a
 * discount code. Leave empty to hide the bar.
 */
export const ANNOUNCEMENT = "";

/**
 * Store promises shown in the strip under the home page hero and beside "Add
 * to cart". Each needs real details from the business, so an item with an
 * empty `detail` is hidden. "Secure checkout" is always true with Shopify.
 */
export const STORE_PROMISES: { icon: "delivery" | "dispatch" | "returns" | "secure"; title: string; detail: string }[] = [
  { icon: "delivery", title: "UK delivery", detail: "" }, // e.g. "Free on orders over £50"
  { icon: "dispatch", title: "Fast dispatch", detail: "" }, // e.g. "Ships within 2 working days"
  { icon: "returns", title: "Easy returns", detail: "" }, // e.g. "14 days on unopened items"
  { icon: "secure", title: "Secure checkout", detail: "Powered by Shopify" },
];

/** Social profiles for the footer and the Instagram section. Empty links are hidden. */
export const SOCIAL_LINKS = {
  instagram: "", // e.g. "https://www.instagram.com/yourhandle"
  instagramHandle: "", // e.g. "@yourhandle"
  tiktok: "",
  email: "", // e.g. "hello@yourdomain.com"
};

/** Currency used when Shopify does not return one (empty cart, missing price). */
export const DEFAULT_CURRENCY = "GBP";

/** Products shown per page on the /products listing. */
export const PRODUCTS_PER_PAGE = 6;

/**
 * Friendly URL slugs, labels and home page tiles for Shopify taxonomy
 * categories. Keyed by the category name Shopify returns. Categories not
 * listed here still work: their slug is derived from the Shopify name and
 * their tile uses the hero photo.
 */
export const CATEGORY_ALIASES: Record<string, { slug: string; label: string; image?: string; blurb?: string }> = {
  "False Eyelashes": {
    slug: "eyelashes",
    label: "Lashes",
    image: "/img/loading-screen.jpg",
    blurb: "Wispy, fluffy, bold and bridal",
  },
  Wigs: { slug: "wigs", label: "Wigs", image: "/img/wigs-category.jpg", blurb: "Lace, bands and colour" },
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
