import { getDefaultStore } from "jotai";
import { shopifyRequest } from "~/lib/shopify-client";
import type { Customer } from "~/lib/types";
import { deleteCookie, getCookie, KEYS, saveCookie } from "~/lib/utils";
import { customerAtom } from "~/store/auth.store";
import {
  createAccessTokenMutation,
  fetchCustomerQuery,
  logoutCustomerMutation,
  signupMutation,
} from "../queries/auth.query";
import type { SCustomerAccessToken, SCustomerUserError } from "../types";
import { clearCart, linkCartToCustomer } from "./cart";

export type CustomerInput = {
  acceptsMarketing: boolean;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
};

export class AuthError extends Error {
  name = "AuthError";
}

const FRIENDLY_MESSAGES: Record<string, string> = {
  UNIDENTIFIED_CUSTOMER: "Incorrect email or password.",
  TAKEN: "An account with this email already exists. Try signing in instead.",
};

function throwUserErrors(errors: SCustomerUserError[]) {
  const [first] = errors;
  if (first) {
    throw new AuthError((first.code && FRIENDLY_MESSAGES[first.code]) || first.message);
  }
}

/** Fetches the customer for a token and stores it. Returns null for an invalid token. */
export async function fetchCustomer(accessToken: string): Promise<Customer | null> {
  const data = await shopifyRequest<{ customer: Customer | null }>(fetchCustomerQuery, {
    customerAccessToken: accessToken,
  });
  getDefaultStore().set(customerAtom, data.customer);
  return data.customer;
}

/**
 * Logs a customer in: creates an access token, saves it as a cookie, links any
 * saved cart to the customer, and loads their profile.
 */
export async function loginCustomer(input: { email: string; password: string }) {
  const data = await shopifyRequest<{
    customerAccessTokenCreate: {
      customerAccessToken: SCustomerAccessToken | null;
      customerUserErrors: SCustomerUserError[];
    };
  }>(createAccessTokenMutation, { input });

  const { customerAccessToken, customerUserErrors } = data.customerAccessTokenCreate;
  throwUserErrors(customerUserErrors);
  if (!customerAccessToken) throw new AuthError("Incorrect email or password.");

  saveCookie({
    key: KEYS.CUSTOMER_TOKEN_COOKIE,
    value: customerAccessToken.accessToken,
    options: { expires: new Date(customerAccessToken.expiresAt) },
  });

  // Linking the cart is a convenience; a failure must not block login.
  await linkCartToCustomer(customerAccessToken.accessToken).catch(() => null);

  return fetchCustomer(customerAccessToken.accessToken);
}

/** Creates a customer account, then logs the new customer in. */
export async function createCustomer(input: CustomerInput) {
  const data = await shopifyRequest<{
    customerCreate: { customerUserErrors: SCustomerUserError[] };
  }>(signupMutation, { input });

  throwUserErrors(data.customerCreate.customerUserErrors);
  return loginCustomer({ email: input.email, password: input.password });
}

/** Restores the logged-in customer from the token cookie after a page load. */
export async function restoreSession() {
  const accessToken = getCookie(KEYS.CUSTOMER_TOKEN_COOKIE);
  if (!accessToken) return null;

  try {
    const customer = await fetchCustomer(accessToken);
    if (!customer) deleteCookie(KEYS.CUSTOMER_TOKEN_COOKIE);
    return customer;
  } catch {
    // Network trouble: keep the cookie and try again on the next page load.
    return null;
  }
}

/** Logs out locally in every case, and revokes the token on Shopify when possible. */
export async function logoutCustomer() {
  const accessToken = getCookie(KEYS.CUSTOMER_TOKEN_COOKIE);

  if (accessToken) {
    await shopifyRequest(logoutCustomerMutation, {
      customerAccessToken: accessToken,
    }).catch(() => null);
  }

  getDefaultStore().set(customerAtom, null);
  clearCart();
  deleteCookie(KEYS.CUSTOMER_TOKEN_COOKIE);
  deleteCookie(KEYS.LEGACY_CHECKOUT_URL);
}
