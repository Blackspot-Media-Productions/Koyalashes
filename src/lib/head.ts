import type { Product } from "./types";
import { canonicalUrl, headTags, jsonLdText, productSeo, type Seo, type SeoProduct } from "./seo";

/** Turns page SEO into a TanStack Router `head` result. Browser only. */
export function routeHead(seo: Seo) {
  const origin = window.location.origin;
  return {
    meta: headTags(seo, origin),
    links: [{ rel: "canonical", href: canonicalUrl(origin, seo.path) }],
    scripts: seo.jsonLd
      ? [{ type: "application/ld+json", children: jsonLdText(seo.jsonLd) }]
      : [],
  };
}

export function toSeoProduct(product: Product): SeoProduct {
  return {
    title: product.title,
    slug: product.slug,
    description: product.description,
    imageUrls: product.images.map((image) => image.url),
    minPrice: product.priceRange.minVariantPrice,
    maxPrice: product.priceRange.maxVariantPrice,
    available: product.variants.some((variant) => variant.availableForSale),
  };
}

export function productHead(product: Product) {
  return routeHead(productSeo(toSeoProduct(product), window.location.origin));
}
