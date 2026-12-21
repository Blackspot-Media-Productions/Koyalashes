function requireEnv(key: "VITE_SHOPIFY_STORE_DOMAIN" | "VITE_SHOPIFY_STOREFRONT_TOKEN"): string {
  const value = import.meta.env[key];
  if (!value) {
    throw new Error(
      `Missing environment variable ${key}. Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value;
}

export const env = {
  storeDomain: requireEnv("VITE_SHOPIFY_STORE_DOMAIN"),
  storefrontToken: requireEnv("VITE_SHOPIFY_STOREFRONT_TOKEN"),
  apiVersion: import.meta.env.VITE_SHOPIFY_API_VERSION || "2026-10",
  /**
   * Customer Account API client ID (Shopify admin > Sales channels > Headless >
   * Customer Account API). Optional: without it, sign-in is shown as unavailable
   * instead of breaking the site.
   */
  customerAccountClientId: import.meta.env.VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID || "",
};
