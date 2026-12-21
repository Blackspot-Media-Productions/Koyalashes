import { createStorefrontApiClient } from "@shopify/storefront-api-client";
import { env } from "./env";

const client = createStorefrontApiClient({
  apiVersion: env.apiVersion,
  storeDomain: env.storeDomain,
  publicAccessToken: env.storefrontToken,
  retries: 2,
});

export class ShopifyRequestError extends Error {
  readonly details: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.name = "ShopifyRequestError";
    this.details = details;
  }
}

/**
 * Runs a Storefront API request and throws a ShopifyRequestError when the
 * request fails (network or GraphQL errors) or returns no data.
 * User errors inside mutation payloads are left for the caller to handle.
 */
export async function shopifyRequest<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const { data, errors } = await client.request<T>(query, { variables });

  if (errors) {
    const message =
      errors.graphQLErrors?.[0]?.message ||
      errors.message ||
      "Could not reach the store. Please try again.";
    throw new ShopifyRequestError(message, errors);
  }

  if (!data) {
    throw new ShopifyRequestError("The store returned an empty response.");
  }

  return data;
}

export default client;
