/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SHOPIFY_STORE_DOMAIN: string;
  readonly VITE_SHOPIFY_STOREFRONT_TOKEN: string;
  readonly VITE_SHOPIFY_API_VERSION: string;
  /** Optional: customer accounts are disabled until this is set. */
  readonly VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
