import { describe, expect, it } from "vitest";
import {
  contentPageSeo,
  DEFAULT_TITLE,
  fullTitle,
  headTags,
  productSeo,
  productsPageSeo,
  renderHeadHtml,
  staticPageSeo,
  toDescription,
  type SeoProduct,
} from "./seo";

const origin = "https://shop.example";

const product: SeoProduct = {
  title: "Holly",
  slug: "holly",
  description: "<p>Soft, <strong>wispy</strong> lashes &amp; easy to wear.</p>",
  imageUrls: ["https://cdn.example/holly.jpg"],
  minPrice: { amount: "10.0", currencyCode: "GBP" },
  maxPrice: { amount: "10.0", currencyCode: "GBP" },
  available: true,
};

describe("toDescription", () => {
  it("strips HTML and entities and collapses whitespace", () => {
    expect(toDescription(product.description)).toBe("Soft, wispy lashes & easy to wear.");
  });

  it("cuts long text at a word break with an ellipsis", () => {
    const result = toDescription("word ".repeat(60), 50);
    expect(result.length).toBeLessThanOrEqual(50);
    expect(result.endsWith("word…")).toBe(true);
  });

  it("returns an empty string for missing text", () => {
    expect(toDescription(null)).toBe("");
  });
});

describe("titles", () => {
  it("adds the site name, and uses the default on the home page", () => {
    expect(fullTitle("FAQs")).toBe("FAQs | Sharn Anastacia");
    expect(fullTitle("")).toBe(DEFAULT_TITLE);
  });
});

describe("page builders", () => {
  it("knows static pages, ignoring a trailing slash", () => {
    expect(staticPageSeo("/faqs/")?.title).toBe("FAQs");
    expect(staticPageSeo("/nope")).toBeNull();
  });

  it("keeps account pages out of search results", () => {
    expect(staticPageSeo("/account")?.noindex).toBe(true);
  });

  it("titles the products page after a single category", () => {
    expect(productsPageSeo("wigs")).toMatchObject({ title: "Shop wigs", path: "/products?productType=wigs" });
    expect(productsPageSeo("wigs,eyelashes").path).toBe("/products");
    expect(productsPageSeo("unknown").path).toBe("/products");
  });

  it("uses Shopify page content, falling back when the page is missing", () => {
    expect(contentPageSeo("/about", { title: "Our story", body: "<p>Hello there</p>" })).toMatchObject({
      title: "Our story",
      description: "Hello there",
    });
    expect(contentPageSeo("/about", null).title).toBe("About us");
  });
});

describe("productSeo", () => {
  it("builds a single offer for one price", () => {
    expect(productSeo(product, origin).jsonLd).toMatchObject({
      "@type": "Product",
      name: "Holly",
      offers: {
        "@type": "Offer",
        price: "10.00",
        priceCurrency: "GBP",
        availability: "https://schema.org/InStock",
      },
    });
  });

  it("builds a price range for variants with different prices", () => {
    const seo = productSeo(
      { ...product, maxPrice: { amount: "14.5", currencyCode: "GBP" }, available: false },
      origin,
    );
    expect(seo.jsonLd?.offers).toMatchObject({
      "@type": "AggregateOffer",
      lowPrice: "10.00",
      highPrice: "14.50",
      availability: "https://schema.org/OutOfStock",
    });
  });

  it("leaves out offers for £0 placeholder prices", () => {
    const free = { amount: "0.0", currencyCode: "GBP" };
    expect(productSeo({ ...product, minPrice: free, maxPrice: free }, origin).jsonLd).not.toHaveProperty(
      "offers",
    );
  });
});

describe("head output", () => {
  it("makes absolute social image and canonical URLs", () => {
    const tags = headTags({ title: "", description: "", path: "/" }, origin);
    expect(tags).toContainEqual({ property: "og:image", content: `${origin}/img/hero-image.jpg` });
    expect(tags).toContainEqual({ property: "og:url", content: `${origin}/` });
  });

  it("escapes HTML in tags and in structured data", () => {
    const html = renderHeadHtml(
      productSeo({ ...product, title: 'Bold "Glam" </script><b>', description: "x" }, origin),
      origin,
    );
    expect(html).toContain("<title>Bold &quot;Glam&quot; &lt;/script&gt;&lt;b&gt; | Sharn Anastacia</title>");
    expect(html).not.toContain("</script><b>");
    expect(html).toContain('<link rel="canonical" href="https://shop.example/product/holly" />');
  });
});
