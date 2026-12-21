import { shopifyRequest } from "~/lib/shopify-client";
import type { ContentPage } from "~/lib/types";
import { pageByHandleQuery, shopPoliciesQuery } from "../queries/content.query";

/** A page created in Shopify admin (Online Store > Pages), or null if missing. */
export async function getPage(handle: string): Promise<ContentPage> {
  const data = await shopifyRequest<{ page: { title: string; body: string } | null }>(
    pageByHandleQuery,
    { handle },
  );
  return data.page;
}

export type PolicyKey =
  | "privacyPolicy"
  | "termsOfService"
  | "refundPolicy"
  | "shippingPolicy";

/** A policy set in Shopify admin (Settings > Policies), or null if missing. */
export async function getPolicy(key: PolicyKey): Promise<ContentPage> {
  const data = await shopifyRequest<{
    shop: Record<PolicyKey, { title: string; body: string } | null>;
  }>(shopPoliciesQuery);
  return data.shop[key];
}
