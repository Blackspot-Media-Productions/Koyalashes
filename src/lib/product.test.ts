import { describe, expect, it } from "vitest";
import { imageFit, isColourOption, productBadge, swatchColor, responsiveImage, sizedImage } from "./product";

const variant = (availableForSale: boolean) => ({ availableForSale }) as never;
const base = {
  variants: [variant(true)],
  collections: [] as { slug: string }[],
  createdAt: "2026-01-01T00:00:00Z",
};
const now = new Date("2026-12-21T00:00:00Z").getTime();

describe("productBadge", () => {
  it("prefers sold out, then best seller, then new", () => {
    expect(productBadge({ ...base, variants: [variant(false)], collections: [{ slug: "best-sellers" }] } as never, now))
      .toEqual({ label: "Sold out", tone: "dark" });
    expect(productBadge({ ...base, collections: [{ slug: "best-sellers" }] } as never, now)?.label).toBe("Best seller");
    expect(productBadge({ ...base, createdAt: "2026-12-10T00:00:00Z" } as never, now)?.label).toBe("New");
  });

  it("shows nothing for an older product in stock", () => {
    expect(productBadge(base as never, now)).toBeNull();
  });
});

describe("imageFit", () => {
  it("shows square photos whole and fills the frame with portrait or landscape ones", () => {
    expect(imageFit({ width: 1000, height: 1000 })).toBe("contain");
    expect(imageFit({ width: 800, height: 1200 })).toBe("cover");
    expect(imageFit({ width: 1600, height: 1200 })).toBe("cover");
    expect(imageFit(undefined)).toBe("cover");
  });
});

describe("swatchColor", () => {
  it("maps common hair colours and leaves unknown names as text", () => {
    expect(swatchColor("Rose gold")).toBe("#c9917a");
    expect(swatchColor("Brown")).toBe("#5a3a2a");
    expect(swatchColor("Ashy Blonde")).toBe("#d8cdb4");
    expect(swatchColor("Ombre Sunset")).toBeNull();
  });

  it("recognises colour options in either spelling", () => {
    expect(isColourOption("Color")).toBe(true);
    expect(isColourOption("Colour")).toBe(true);
    expect(isColourOption("Length")).toBe(false);
  });
});

describe("responsive images", () => {
  const shopify = "https://cdn.shopify.com/s/files/1/0/files/wig.jpg?v=123";

  it("adds a width to Shopify images and keeps the version", () => {
    const url = new URL(sizedImage(shopify, 400));
    expect(url.searchParams.get("width")).toBe("400");
    expect(url.searchParams.get("v")).toBe("123");
  });

  it("leaves other images alone", () => {
    expect(sizedImage("/img/hero-image.jpg", 400)).toBe("/img/hero-image.jpg");
    expect(responsiveImage("/img/hero-image.jpg", "100vw")).toEqual({ src: "/img/hero-image.jpg" });
  });

  it("offers copies up to the largest width asked for", () => {
    const image = responsiveImage(shopify, "50vw", 800);
    expect(image.srcSet?.split(", ")).toHaveLength(4);
    expect(image.src).toContain("width=800");
    expect(image.sizes).toBe("50vw");
  });
});
