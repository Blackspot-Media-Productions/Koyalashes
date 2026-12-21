import { getDefaultStore } from "jotai";
import type { Customer } from "~/lib/types";
import { deleteCookie, KEYS } from "~/lib/utils";
import { customerAtom } from "~/store/auth.store";
import {
  completeLogin,
  endShopifySession,
  getAccessToken,
  hasSession,
  isCustomerAccountsEnabled,
  startLogin,
} from "../customer-account/auth";
import { fetchCustomerProfile } from "../customer-account/api";
import { clearCart, linkCartToCustomer } from "./cart";

export { isCustomerAccountsEnabled, startLogin as signIn };

function setCustomer(customer: Customer | null) {
  getDefaultStore().set(customerAtom, customer);
}

/** Loads the signed-in customer into the store (or null when signed out). */
export async function loadCustomer(): Promise<Customer> {
  const customer = await fetchCustomerProfile();
  setCustomer(customer);
  return customer;
}

/** Restores the signed-in customer after a page load. Never throws. */
export async function restoreSession() {
  // Sessions from the old password-based login can't be reused.
  deleteCookie(KEYS.LEGACY_CUSTOMER_TOKEN);

  if (!isCustomerAccountsEnabled || !hasSession()) return null;
  try {
    return await loadCustomer();
  } catch {
    return null;
  }
}

/**
 * Finishes sign-in on the callback page: stores the tokens, loads the customer
 * and links their cart. Returns the path the customer started from.
 */
export async function finishSignIn(search: URLSearchParams) {
  const returnTo = await completeLogin(search);
  const customer = await loadCustomer();

  // Linking the cart lets checkout use the customer's account. Best effort.
  const accessToken = await getAccessToken();
  if (accessToken) await linkCartToCustomer(accessToken).catch(() => null);

  return { returnTo, customer };
}

/** Signs out locally (clears the customer and cart), then ends the Shopify session. */
export async function signOut() {
  setCustomer(null);
  clearCart();
  deleteCookie(KEYS.LEGACY_CHECKOUT_URL);
  await endShopifySession();
}
