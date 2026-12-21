function requireEnv(key: keyof ImportMetaEnv): string {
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
};
