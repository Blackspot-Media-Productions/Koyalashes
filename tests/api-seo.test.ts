import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:fs/promises", () => ({
  readFile: vi.fn(
    async () =>
      '<!doctype html><html><head><title>Sharn Anastacia</title></head><body><div id="root"></div></body></html>',
  ),
}));

const { GET } = await import("../api/seo.ts");

function storefrontReturns(data: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ data }), { status: 200 })),
  );
}

function request(path: string) {
  return new Request(`https://shop.example${path}`, { headers: { host: "shop.example" } });
}

beforeEach(() => {
  process.env.VITE_SHOPIFY_STORE_DOMAIN = "store.myshopify.com";
  process.env.VITE_SHOPIFY_STOREFRONT_TOKEN = "token";
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api/seo pages", () => {
  it("gives a product page its title, social tags and product data", async () => {
    storefrontReturns({
      product: {
        title: "Holly",
        handle: "holly",
        description: "Soft wispy lashes.",
        vendor: "Sharn Anastacia",
        availableForSale: true,
        images: { nodes: [{ url: "https://cdn.example/holly.jpg" }] },
        priceRange: {
          minVariantPrice: { amount: "10.0", currencyCode: "GBP" },
          maxVariantPrice: { amount: "10.0", currencyCode: "GBP" },
        },
      },
    });

    const response = await GET(request("/api/seo?route=page&path=/product/holly"));
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(html).toContain("<title>Holly | Sharn Anastacia</title>");
    expect(html).toContain('<meta property="og:image" content="https://cdn.example/holly.jpg" />');
    expect(html).toContain('"@type":"Product"');
    expect(html).toContain('<div id="root"></div>');
    expect(html.match(/<title>/g)).toHaveLength(1);
  });

  it("returns a 404 that search engines won't index for a missing product", async () => {
    storefrontReturns({ product: null });
    const response = await GET(request("/api/seo?route=page&path=/product/gone"));
    expect(response.status).toBe(404);
    expect(await response.text()).toContain('content="noindex, follow"');
  });

  it("still serves the page when Shopify is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    const response = await GET(request("/api/seo?route=page&path=/product/holly"));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("<title>Sharn Anastacia | Lashes &amp; Wigs</title>");
  });

  it("titles the products page from the category in the URL", async () => {
    const response = await GET(request("/api/seo?route=page&path=/products&productType=wigs"));
    expect(await response.text()).toContain("<title>Shop wigs | Sharn Anastacia</title>");
  });

  it("returns a 404 for unknown paths", async () => {
    const response = await GET(request("/api/seo?route=page&path=/does-not-exist"));
    expect(response.status).toBe(404);
  });
});

describe("robots.txt and sitemap.xml", () => {
  it("allows crawling except account pages, and points to the sitemap", async () => {
    const text = await (await GET(request("/api/seo?route=robots"))).text();
    expect(text).toContain("Disallow: /account");
    expect(text).toContain("Sitemap: https://shop.example/sitemap.xml");
  });

  it("lists pages and every product", async () => {
    storefrontReturns({
      products: {
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [{ handle: "holly", updatedAt: "2026-11-04T07:42:10Z" }],
      },
    });
    const xml = await (await GET(request("/api/seo?route=sitemap"))).text();
    expect(xml).toContain("<loc>https://shop.example/</loc>");
    expect(xml).toContain("<loc>https://shop.example/products?productType=wigs</loc>");
    expect(xml).toContain(
      "<loc>https://shop.example/product/holly</loc><lastmod>2026-11-04</lastmod>",
    );
  });
});
