import Cookie from "js-cookie";
import { DEFAULT_CURRENCY } from "./config";
import type { Money } from "./types";

export const KEYS = {
  CART_ID: "shopify-cart-id",
  /** No longer written; kept so old cookies can be cleared for returning visitors. */
  LEGACY_CUSTOMER_TOKEN: "customer_token",
  LEGACY_CHECKOUT_URL: "shopify-checkout-url",
};

type CookieOptions = {
  key: string;
  value: string;
  options?: Cookies.CookieAttributes;
};

type TimeUnits = "milliseconds" | "seconds" | "hours" | "days";

export function saveCookie(params: CookieOptions) {
  Cookie.set(params.key, params.value, {
    expires: params.options?.expires || 7,
    path: "/",
    secure: true,
    sameSite: "Lax",
  });
}

export function getCookie(key: string) {
  return Cookie.get(key);
}

export function deleteCookie(key: string) {
  return Cookie.remove(key, { path: "/" });
}

export function getTimeFromMinutes(
  minutes: number,
  to: TimeUnits = "milliseconds",
) {
  if (to === "days") return minutes / 1440;
  if (to === "hours") return minutes / 60;
  if (to === "seconds") return minutes * 60;
  return minutes * 60 * 1000;
}

export function getCurrencySymbolFromCode(code: string, amount: number) {
  const hasDecimals = !Number.isInteger(amount);

  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: code || DEFAULT_CURRENCY,
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatMoney(money: Money | undefined | null) {
  return getCurrencySymbolFromCode(
    money?.currencyCode || DEFAULT_CURRENCY,
    Number(money?.amount) || 0,
  );
}

export function debounce<Args extends unknown[]>(
  func: (...args: Args) => void,
  wait: number,
): (...args: Args) => void {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  return (...args: Args) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/** Turns any thrown value into a message safe to show a customer. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (Array.isArray(error) && typeof error[0]?.message === "string") return error[0].message as string;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** "£15" for a single price, "From £15" when variants are priced differently. */
export function formatPriceRange(priceRange: { minVariantPrice: Money; maxVariantPrice: Money }) {
  const min = formatMoney(priceRange.minVariantPrice);
  return Number(priceRange.minVariantPrice.amount) < Number(priceRange.maxVariantPrice.amount)
    ? `From ${min}`
    : min;
}
