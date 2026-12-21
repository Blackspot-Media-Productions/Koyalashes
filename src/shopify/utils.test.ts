import { describe, expect, it } from "vitest";
import { categoryOfProduct, toStoreFilters } from "./utils";

const categoryValue = (label: string, id: string) => ({
  label,
  input: JSON.stringify({ category: { id } }),
});

describe("toStoreFilters", () => {
  it("reads categories (with friendly names) and the price ceiling", () => {
    const filters = toStoreFilters([
      {
        id: "filter.p.t.category",
        label: "Category",
        type: "LIST",
        values: [categoryValue("False Eyelashes", "hb-1-2"), categoryValue("Hair Extensions", "hb-3")],
      },
      {
        id: "filter.v.price",
        label: "Price",
        type: "PRICE_RANGE",
        values: [{ label: "Price", input: JSON.stringify({ price: { min: 0, max: 149.5 } }) }],
      },
    ]);

    expect(filters.categories).toEqual([
      { id: "hb-1-2", slug: "eyelashes", label: "Lashes" },
      { id: "hb-3", slug: "hair-extensions", label: "Hair Extensions" },
    ]);
    expect(filters.priceMax).toBe(150);
  });

  it("falls back to a price ceiling of 100 when Shopify sends none", () => {
    expect(toStoreFilters([]).priceMax).toBe(100);
  });
});

describe("categoryOfProduct", () => {
  const categories = [{ id: "hb-1-2", slug: "eyelashes", label: "Eyelashes" }];

  it("matches a product's full category ID to the store category", () => {
    const product = { category: { id: "gid://shopify/TaxonomyCategory/hb-1-2", name: "False Eyelashes" } };
    expect(categoryOfProduct(categories, product)?.slug).toBe("eyelashes");
  });

  it("returns undefined for uncategorised products", () => {
    expect(categoryOfProduct(categories, { category: null })).toBeUndefined();
  });
});
