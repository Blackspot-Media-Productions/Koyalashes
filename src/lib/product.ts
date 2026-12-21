import { BEST_SELLERS_COLLECTION, NEW_PRODUCT_DAYS } from "./config";
import type { Product } from "./types";

export function isSoldOut(product: Pick<Product, "variants">) {
  return !product.variants.some((variant) => variant.availableForSale);
}

export type Badge = { label: string; tone: "dark" | "gold" };

/** The one badge a product card or page shows: sold out, best seller, or new. */
export function productBadge(
  product: Pick<Product, "variants" | "collections" | "createdAt">,
  now = Date.now(),
): Badge | null {
  if (isSoldOut(product)) return { label: "Sold out", tone: "dark" };
  if (product.collections.some((c) => c.slug === BEST_SELLERS_COLLECTION)) {
    return { label: "Best seller", tone: "gold" };
  }
  const ageDays = (now - new Date(product.createdAt).getTime()) / 86_400_000;
  if (ageDays >= 0 && ageDays <= NEW_PRODUCT_DAYS) return { label: "New", tone: "gold" };
  return null;
}

/**
 * Square photos (lash shots on white) are shown whole on the grey background;
 * portrait and landscape photos (wigs on models) fill the frame.
 */
export function imageFit(image: { width: number; height: number } | undefined) {
  if (!image || image.width <= 0 || image.height <= 0) return "cover";
  const ratio = image.width / image.height;
  return ratio >= 0.9 && ratio <= 1.1 ? "contain" : "cover";
}

const SWATCHES: [RegExp, string][] = [
  [/rose\s*gold/, "#c9917a"],
  [/ash(y)?\s*blonde|platinum/, "#d8cdb4"],
  [/honey|caramel/, "#b07a3f"],
  [/blonde|613/, "#e3c88f"],
  [/burg(undy)?|wine|99j/, "#6b1f2a"],
  [/auburn|copper|ginger/, "#9a4a24"],
  [/red/, "#b3261e"],
  [/pink/, "#e6a1b5"],
  [/purple|violet/, "#6c4a8c"],
  [/blue/, "#3a5a8c"],
  [/grey|gray|silver/, "#9a9a9a"],
  [/white/, "#f5f5f5"],
  [/dark\s*brown|chocolate|^#?4$/, "#3b2417"],
  [/brown|chestnut|^#?(6|8)$/, "#5a3a2a"],
  [/natural\s*black|1b|off\s*black/, "#1f1a17"],
  [/black|jet|^#?1$/, "#0e0e0e"],
];

/** A swatch colour for a colour option value, or null to show the name instead. */
export function swatchColor(value: string) {
  const name = value.trim().toLowerCase();
  return SWATCHES.find(([pattern]) => pattern.test(name))?.[1] ?? null;
}

export function isColourOption(name: string) {
  return /^colou?r$/i.test(name.trim());
}

const IMAGE_WIDTHS = [200, 400, 600, 800, 1200, 1600];

/** A Shopify CDN image resized to `width` pixels wide. Other images are left as they are. */
export function sizedImage(url: string, width: number) {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("cdn.shopify.com") && !parsed.pathname.includes("/cdn/shop/")) return url;
    parsed.searchParams.set("width", String(width));
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * src, srcSet and sizes for a responsive Shopify image, so the browser downloads
 * a copy close to the size it is shown at. `maxWidth` caps the largest copy.
 */
export function responsiveImage(url: string, sizes: string, maxWidth = 1600) {
  const widths = IMAGE_WIDTHS.filter((w) => w <= maxWidth);
  if (sizedImage(url, 1) === url) return { src: url };
  return {
    src: sizedImage(url, widths.at(-1)!),
    srcSet: widths.map((w) => `${sizedImage(url, w)} ${w}w`).join(", "),
    sizes,
  };
}
