/**
 * Vercel function that serves every page's HTML with the right <head>.
 *
 * The app renders in the browser, so without this every URL would share one
 * title, and link previews (WhatsApp, Instagram, iMessage, Facebook), which
 * never run JavaScript, would show nothing useful. This fills in the title,
 * description, social preview, canonical URL and product data, returns a real
 * 404 for missing pages, and serves robots.txt and sitemap.xml.
 *
 * vercel.json rewrites page requests here; static files are served directly.
 * If Shopify is slow or down, pages still load with the default tags.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { CATEGORY_ALIASES } from "../src/lib/config.js";
import {
  contentPageSeo,
  notFoundSeo,
  productSeo,
  productsPageSeo,
  renderHeadHtml,
  staticPageSeo,
  STATIC_PAGES,
  type Seo,
} from "../src/lib/seo.js";

// Past this, the page is sent with default tags rather than keeping the visitor waiting.
const STOREFRONT_TIMEOUT_MS = 1500;
const CONTENT_PAGES = new Set(["/about", "/faqs", "/contact"]);
const POLICY_PAGES = ["/privacy-policy", "/terms", "/refund-policy"];

// ---------- helpers ----------

function originOf(request: Request) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return new URL(request.url).origin;
  const proto = request.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

let shellCache: string | null = null;

/** The built index.html (bundled with this function by vercel.json). */
async function loadShell(origin: string): Promise<string> {
  if (shellCache) return shellCache;
  try {
    shellCache = await readFile(path.join(process.cwd(), "dist", "index.html"), "utf8");
    return shellCache;
  } catch {
    // Fall back to the deployed copy. Preview deployments behind Vercel
    // Authentication need the automation bypass secret for this.
    const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    const response = await fetch(`${origin}/index.html`, {
      headers: bypass ? { "x-vercel-protection-bypass": bypass } : {},
    });
    if (!response.ok) throw new Error(`index.html unavailable (${response.status})`);
    shellCache = await response.text();
    return shellCache;
  }
}

/** Storefront API call. Returns undefined when Shopify can't be reached. */
async function storefront<T>(query: string, variables: Record<string, unknown> = {}): Promise<T | undefined> {
  const domain = process.env.VITE_SHOPIFY_STORE_DOMAIN;
  const token = process.env.VITE_SHOPIFY_STOREFRONT_TOKEN;
  const version = process.env.VITE_SHOPIFY_API_VERSION || "2026-10";
  if (!domain || !token) return undefined;
  try {
    const response = await fetch(`https://${domain}/api/${version}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(STOREFRONT_TIMEOUT_MS),
    });
    if (!response.ok) return undefined;
    const json = (await response.json()) as { data?: T; errors?: unknown[] };
    return json.errors?.length ? undefined : json.data;
  } catch {
    return undefined;
  }
}

// ---------- pages ----------

const PRODUCT_QUERY = `
  query SeoProduct($handle: String!) {
    product(handle: $handle) {
      title
      handle
      description
      vendor
      availableForSale
      images(first: 5) { nodes { url } }
      priceRange {
        minVariantPrice { amount currencyCode }
        maxVariantPrice { amount currencyCode }
      }
    }
  }
`;

type ProductData = {
  product: {
    title: string;
    handle: string;
    description: string;
    vendor: string;
    availableForSale: boolean;
    images: { nodes: { url: string }[] };
    priceRange: {
      minVariantPrice: { amount: string; currencyCode: string };
      maxVariantPrice: { amount: string; currencyCode: string };
    };
  } | null;
};

const PAGE_QUERY = `
  query SeoPage($handle: String!) {
    page(handle: $handle) { title body }
  }
`;

export async function seoForPath(
  pathname: string,
  search: URLSearchParams,
  origin: string,
): Promise<{ seo: Seo; status: number }> {
  const clean = pathname.replace(/\/+$/, "") || "/";

  if (clean === "/products") {
    return { seo: productsPageSeo(search.get("productType") ?? undefined), status: 200 };
  }

  const productMatch = clean.match(/^\/product\/([^/]+)$/);
  if (productMatch) {
    const handle = decodeURIComponent(productMatch[1]);
    const data = await storefront<ProductData>(PRODUCT_QUERY, { handle });
    if (data === undefined) {
      // Shopify unreachable: serve the page anyway, without product details.
      return { seo: { title: "", description: "", path: clean }, status: 200 };
    }
    if (!data.product) return { seo: notFoundSeo(clean), status: 404 };
    const p = data.product;
    return {
      seo: productSeo(
        {
          title: p.title,
          slug: p.handle,
          description: p.description,
          imageUrls: p.images.nodes.map((image) => image.url),
          minPrice: p.priceRange.minVariantPrice,
          maxPrice: p.priceRange.maxVariantPrice,
          available: p.availableForSale,
          brand: p.vendor,
        },
        origin,
      ),
      status: 200,
    };
  }

  if (CONTENT_PAGES.has(clean)) {
    const data = await storefront<{ page: { title: string; body: string } | null }>(PAGE_QUERY, {
      handle: clean.slice(1),
    });
    return { seo: contentPageSeo(clean, data?.page), status: 200 };
  }

  const known = staticPageSeo(clean);
  if (known) return { seo: known, status: 200 };

  return { seo: notFoundSeo(clean), status: 404 };
}

export function injectHead(shell: string, seo: Seo, origin: string) {
  const head = renderHeadHtml(seo, origin);
  return /<title>[\s\S]*?<\/title>/.test(shell)
    ? shell.replace(/<title>[\s\S]*?<\/title>/, head)
    : shell.replace("</head>", `    ${head}\n  </head>`);
}

// ---------- robots.txt and sitemap.xml ----------

export function robotsTxt(origin: string) {
  return ["User-agent: *", "Allow: /", "Disallow: /account", "", `Sitemap: ${origin}/sitemap.xml`, ""].join("\n");
}

const SITEMAP_QUERY = `
  query SeoSitemap($after: String) {
    products(first: 250, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { handle updatedAt }
    }
  }
`;

type SitemapData = {
  products: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: { handle: string; updatedAt: string }[];
  };
};

function xmlEscape(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function sitemapXml(origin: string) {
  const entries: { loc: string; lastmod?: string }[] = [
    "/",
    "/products",
    ...Object.values(CATEGORY_ALIASES).map((c) => `/products?productType=${c.slug}`),
    ...CONTENT_PAGES,
    ...POLICY_PAGES.filter((p) => STATIC_PAGES[p]),
  ].map((p) => ({ loc: `${origin}${p}` }));

  let after: string | null = null;
  for (let page = 0; page < 8; page++) {
    const data: SitemapData | undefined = await storefront<SitemapData>(SITEMAP_QUERY, { after });
    if (!data) break;
    for (const node of data.products.nodes) {
      entries.push({ loc: `${origin}/product/${encodeURIComponent(node.handle)}`, lastmod: node.updatedAt.slice(0, 10) });
    }
    if (!data.products.pageInfo.hasNextPage) break;
    after = data.products.pageInfo.endCursor;
  }

  const urls = entries
    .map((e) => `  <url><loc>${xmlEscape(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}</url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

// ---------- handler ----------

// Fresh for an hour; after that the cached copy is still served instantly while Vercel refreshes it.
const CACHE_OK = "public, max-age=0, s-maxage=3600, stale-while-revalidate=604800";
const CACHE_MISSING = "public, max-age=0, s-maxage=60";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = originOf(request);
  const route = url.searchParams.get("route");

  if (route === "robots") {
    return new Response(robotsTxt(origin), {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": CACHE_OK },
    });
  }
  if (route === "sitemap") {
    return new Response(await sitemapXml(origin), {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": CACHE_OK },
    });
  }

  const pathname = url.searchParams.get("path") || "/";
  const search = new URLSearchParams(url.searchParams);
  search.delete("route");
  search.delete("path");

  const shell = await loadShell(origin);
  const { seo, status } = await seoForPath(pathname, search, origin);
  return new Response(injectHead(shell, seo, origin), {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": status === 200 ? CACHE_OK : CACHE_MISSING,
    },
  });
}
