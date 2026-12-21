import { getDefaultStore } from "jotai";
import { shopifyRequest } from "~/lib/shopify-client";
import type { Cart } from "~/lib/types";
import { deleteCookie, getCookie, KEYS, saveCookie } from "~/lib/utils";
import { cartAtom } from "~/store/cart.store";
import {
  addToCartMutation,
  createCartMutation,
  getCartQuery,
  removeCartLineMutation,
  updateBuyerIdentityMutation,
  updateCartLineMutation,
  updateDiscountCodesMutation,
} from "../queries/cart.query";
import type { SCartNode, SCartPayload } from "../types";
import { toCart } from "../utils";
import { getAccessToken } from "../customer-account/auth";

export class CartError extends Error {
  name = "CartError";
}

const CART_COOKIE_DAYS = 7;

function storeCart(cartNode: SCartNode | null): Cart | null {
  const cart = cartNode ? toCart(cartNode) : null;
  getDefaultStore().set(cartAtom, cart);

  if (cart) {
    saveCookie({ key: KEYS.CART_ID, value: cart.id, options: { expires: CART_COOKIE_DAYS } });
  } else {
    deleteCookie(KEYS.CART_ID);
  }
  return cart;
}

/** Stores the cart from a mutation payload, or throws its first user error. */
function handlePayload(payload: SCartPayload): Cart | null {
  if (payload.userErrors.length > 0) {
    throw new CartError(payload.userErrors[0].message);
  }
  return storeCart(payload.cart);
}

/** Loads the saved cart into the store. Clears the cookie if the cart has expired. */
export async function getCart(): Promise<Cart | null> {
  const cartId = getCookie(KEYS.CART_ID);
  if (!cartId) return null;

  const data = await shopifyRequest<{ cart: SCartNode | null }>(getCartQuery, { cartId });
  return storeCart(data.cart);
}

async function createCart(variantId: string, quantity: number) {
  const data = await shopifyRequest<{ cartCreate: SCartPayload }>(createCartMutation, {
    input: { lines: [{ merchandiseId: variantId, quantity }] },
  });
  const cart = handlePayload(data.cartCreate);

  // Link new carts to a signed-in customer. Best effort: never block adding to cart.
  const accessToken = await getAccessToken().catch(() => null);
  if (accessToken) return (await linkCartToCustomer(accessToken).catch(() => null)) ?? cart;
  return cart;
}

export async function addToCart(variantId: string, quantity = 1) {
  if (!variantId) throw new CartError("This product is not available right now.");

  const cartId = getCookie(KEYS.CART_ID);
  if (!cartId) return createCart(variantId, quantity);

  const data = await shopifyRequest<{ cartLinesAdd: SCartPayload }>(addToCartMutation, {
    cartId,
    lines: [{ merchandiseId: variantId, quantity }],
  });

  // The saved cart has expired or was completed: start a new one.
  if (!data.cartLinesAdd.cart) return createCart(variantId, quantity);
  return handlePayload(data.cartLinesAdd);
}

export async function updateCartQuantity(lineId: string, quantity: number) {
  const cartId = getCookie(KEYS.CART_ID);
  if (!cartId) return null;

  const data = await shopifyRequest<{ cartLinesUpdate: SCartPayload }>(
    updateCartLineMutation,
    { cartId, lineId, quantity },
  );
  return handlePayload(data.cartLinesUpdate);
}

export async function removeCartItem(lineId: string) {
  const cartId = getCookie(KEYS.CART_ID);
  if (!cartId) return null;

  const data = await shopifyRequest<{ cartLinesRemove: SCartPayload }>(
    removeCartLineMutation,
    { cartId, lineIds: [lineId] },
  );
  return handlePayload(data.cartLinesRemove);
}

/**
 * Applies discount codes to the cart (an empty list removes them all).
 * Shopify accepts unknown codes and marks them `applicable: false`.
 */
export async function setDiscountCodes(codes: string[]) {
  const cartId = getCookie(KEYS.CART_ID);
  if (!cartId) throw new CartError("Add an item to your cart before using a discount code.");

  const data = await shopifyRequest<{ cartDiscountCodesUpdate: SCartPayload }>(
    updateDiscountCodesMutation,
    { cartId, discountCodes: codes },
  );
  return handlePayload(data.cartDiscountCodesUpdate);
}

/** Links the saved cart to a logged-in customer so checkout uses their account. */
export async function linkCartToCustomer(customerAccessToken: string) {
  const cartId = getCookie(KEYS.CART_ID);
  if (!cartId) return null;

  const data = await shopifyRequest<{ cartBuyerIdentityUpdate: SCartPayload }>(
    updateBuyerIdentityMutation,
    { cartId, buyerIdentity: { customerAccessToken } },
  );
  return handlePayload(data.cartBuyerIdentityUpdate);
}

/** Forgets the saved cart locally (used on logout). */
export function clearCart() {
  storeCart(null);
}
