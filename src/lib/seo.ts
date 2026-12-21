/**
 * Page titles, descriptions, social previews and structured data.
 *
 * Shared by the app (src/components/SeoHead.tsx keeps the tags in step while
 * people browse) and the Vercel function (api/seo.ts puts them in the HTML
 * that crawlers and link previews receive). Keep this file free of browser
 * APIs, `import.meta.env` and `~/` imports, so both can load it.
 */
// ".js" so Node can load this file once compiled (Vite and TypeScript map it to config.ts).
import { BRAND_NAME, CATEGORY_ALIASES } from "./config.js";

export const SITE_NAME = BRAND_NAME;
export const DEFAULT_TITLE = `${SITE_NAME} | Lashes & Wigs`;
export const DEFAULT_DESCRIPTION = `Shop lashes and wigs from ${SITE_NAME}: wispy, fluffy and bold lash styles, and wigs made to turn heads.`;
/** Social preview image used when a page has none of its own. */
export const DEFAULT_IMAGE_PATH = "/img/hero-image.jpg";

export type Seo = {
  /** Page title without the site name; empty for the home page. */
  title: string;
  description: string;
  /** Path of the page's canonical URL, e.g. `/product/holly`. */
  path: string;
  /** Absolute URL, or a path on this site. */
  image?: string;
  type?: "website" | "product";
  /** Keep the page out of search results (account pages, missing products). */
  noindex?: boolean;
  /** schema.org data for search engines. */
  jsonLd?: Record<string, unknown>;
};

export type HeadTag =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };

export function fullTitle(title: string) {
  return title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

/** Plain text from HTML or long copy, cut to `max` characters at a word break. */
export function toDescription(text: string | null | undefined, max = 160) {
  const plain = (text ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, (entity) => ENTITIES[entity] ?? " ")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

function absolute(origin: string, pathOrUrl: string) {
  return /^https?:\/\//.test(pathOrUrl) ? pathOrUrl : `${origin}${pathOrUrl}`;
}

export function canonicalUrl(origin: string, path: string) {
  return `${origin}${path === "/" ? "/" : path.replace(/\/+$/, "")}`;
}

/** Title, description, robots and social preview tags for a page. */
export function headTags(seo: Seo, origin: string): HeadTag[] {
  const title = fullTitle(seo.title);
  const description = seo.description || DEFAULT_DESCRIPTION;
  const image = absolute(origin, seo.image || DEFAULT_IMAGE_PATH);
  return [
    { title },
    { name: "description", content: description },
    { name: "robots", content: seo.noindex ? "noindex, follow" : "index, follow" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: seo.type ?? "website" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: canonicalUrl(origin, seo.path) },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
  ];
}

// ---------- page builders ----------

type StaticPage = { title: string; description: string; noindex?: boolean };

/** Pages whose title and description don't depend on store data. */
export const STATIC_PAGES: Record<string, StaticPage> = {
  "/": { title: "", description: DEFAULT_DESCRIPTION },
  "/products": {
    title: "Shop all lashes & wigs",
    description: `Browse every ${SITE_NAME} lash style and wig. Filter by category, collection and price.`,
  },
  "/about": { title: "About us", description: `The story behind ${SITE_NAME}.` },
  "/faqs": {
    title: "FAQs",
    description: `Answers to common questions about ${SITE_NAME} orders, delivery, returns and products.`,
  },
  "/contact": { title: "Contact us", description: `Get in touch with the ${SITE_NAME} team.` },
  "/privacy-policy": { title: "Privacy policy", description: `How ${SITE_NAME} collects and uses your data.` },
  "/terms": { title: "Terms & conditions", description: `The terms that apply when you shop with ${SITE_NAME}.` },
  "/refund-policy": { title: "Refund policy", description: `How returns and refunds work at ${SITE_NAME}.` },
  "/account": { title: "My account", description: `Your ${SITE_NAME} orders and details.`, noindex: true },
  "/account/callback": { title: "Signing in", description: `Signing you in to ${SITE_NAME}.`, noindex: true },
};

export function staticPageSeo(path: string): Seo | null {
  const page = STATIC_PAGES[path.replace(/\/+$/, "") || "/"];
  return page ? { ...page, path } : null;
}

/** The products page, titled after the category when one is chosen. */
export function productsPageSeo(productType?: string): Seo {
  const base = STATIC_PAGES["/products"];
  const slugs = (productType ?? "").split(",").filter(Boolean);
  if (slugs.length !== 1) return { ...base, path: "/products" };

  const category = Object.values(CATEGORY_ALIASES).find((alias) => alias.slug === slugs[0]);
  if (!category) return { ...base, path: "/products" };
  return {
    title: `Shop ${category.label.toLowerCase()}`,
    description: `Shop ${SITE_NAME} ${category.label.toLowerCase()}. Filter by collection and price.`,
    path: `/products?productType=${category.slug}`,
  };
}

/** A page or policy written in Shopify admin. */
export function contentPageSeo(
  path: string,
  page: { title: string; body: string } | null | undefined,
): Seo {
  const fallback = staticPageSeo(path) ?? { title: "", description: DEFAULT_DESCRIPTION, path };
  if (!page) return fallback;
  return {
    title: page.title || fallback.title,
    description: toDescription(page.body) || fallback.description,
    path,
  };
}

export type SeoProduct = {
  title: string;
  slug: string;
  description: string;
  imageUrls: string[];
  minPrice: { amount: string; currencyCode: string };
  maxPrice: { amount: string; currencyCode: string };
  available: boolean;
  brand?: string;
};

export function productSeo(product: SeoProduct, origin: string): Seo {
  const path = `/product/${product.slug}`;
  const url = canonicalUrl(origin, path);
  const availability = product.available
    ? "https://schema.org/InStock"
    : "https://schema.org/OutOfStock";
  const low = Number(product.minPrice.amount);
  const high = Number(product.maxPrice.amount);

  const offers =
    high > low
      ? {
          "@type": "AggregateOffer",
          priceCurrency: product.minPrice.currencyCode,
          lowPrice: low.toFixed(2),
          highPrice: high.toFixed(2),
          availability,
          url,
        }
      : {
          "@type": "Offer",
          priceCurrency: product.minPrice.currencyCode,
          price: low.toFixed(2),
          availability,
          url,
        };

  const description =
    toDescription(product.description) || `Shop ${product.title} from ${SITE_NAME}.`;

  return {
    title: product.title,
    description,
    path,
    image: product.imageUrls[0],
    type: "product",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      description,
      image: product.imageUrls,
      url,
      brand: { "@type": "Brand", name: product.brand || SITE_NAME },
      // A £0 price is a placeholder, not an offer, so leave it out.
      ...(low > 0 ? { offers } : {}),
    },
  };
}

export function notFoundSeo(path: string): Seo {
  return {
    title: "Page not found",
    description: "This page doesn't exist or is no longer available.",
    path,
    noindex: true,
  };
}

// ---------- HTML output (server) ----------

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** JSON for a `<script type="application/ld+json">`, safe to put in HTML. */
export function jsonLdText(data: Record<string, unknown>) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** The `<head>` markup for a page: replaces the page's `<title>` in index.html. */
export function renderHeadHtml(seo: Seo, origin: string) {
  const lines = headTags(seo, origin).map((tag) => {
    if ("title" in tag) return `<title>${escapeHtml(tag.title)}</title>`;
    const key = "name" in tag ? `name="${escapeHtml(tag.name)}"` : `property="${escapeHtml(tag.property)}"`;
    return `<meta ${key} content="${escapeHtml(tag.content)}" />`;
  });
  lines.push(`<link rel="canonical" href="${escapeHtml(canonicalUrl(origin, seo.path))}" />`);
  if (seo.jsonLd) {
    lines.push(`<script type="application/ld+json" id="seo-jsonld">${jsonLdText(seo.jsonLd)}</script>`);
  }
  return lines.join("\n    ");
}
