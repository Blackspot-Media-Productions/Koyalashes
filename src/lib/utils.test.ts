import { describe, expect, it, vi } from "vitest";
import { debounce, errorMessage, formatMoney, formatPriceRange } from "./utils";

describe("formatMoney", () => {
  it("shows whole amounts without decimals and others with two", () => {
    expect(formatMoney({ amount: "150.0", currencyCode: "GBP" })).toBe("£150");
    expect(formatMoney({ amount: "9.65", currencyCode: "GBP" })).toBe("£9.65");
    expect(formatMoney({ amount: "12.5", currencyCode: "GBP" })).toBe("£12.50");
  });

  it("treats missing money as zero in the default currency", () => {
    expect(formatMoney(null)).toBe("£0");
  });
});

describe("formatPriceRange", () => {
  const gbp = (amount: string) => ({ amount, currencyCode: "GBP" });

  it("shows a single price when all variants cost the same", () => {
    expect(formatPriceRange({ minVariantPrice: gbp("10"), maxVariantPrice: gbp("10") })).toBe("£10");
  });

  it("shows 'From' when variant prices differ", () => {
    expect(formatPriceRange({ minVariantPrice: gbp("14.99"), maxVariantPrice: gbp("20") })).toBe(
      "From £14.99",
    );
  });
});

describe("errorMessage", () => {
  it("reads Shopify user errors, Error objects, and falls back otherwise", () => {
    expect(errorMessage([{ message: "Code not valid" }])).toBe("Code not valid");
    expect(errorMessage(new Error("Boom"))).toBe("Boom");
    expect(errorMessage("weird", "Fallback")).toBe("Fallback");
  });
});

describe("debounce", () => {
  it("only calls once, with the last arguments, after the pause", () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 300);
    debounced("a");
    debounced("b");
    vi.advanceTimersByTime(299);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith("b");
    vi.useRealTimers();
  });
});
