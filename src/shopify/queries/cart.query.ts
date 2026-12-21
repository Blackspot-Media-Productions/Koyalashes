const userErrors = `
  userErrors {
    field
    message
  }
`;

/** Every cart mutation returns the full cart so the UI updates in one round trip. */
const cartFields = `
  id
  checkoutUrl
  totalQuantity
  cost {
    subtotalAmount {
      amount
      currencyCode
    }
  }
  discountCodes {
    code
    applicable
  }
  lines(first: 100) {
    nodes {
      id
      quantity
      cost {
        totalAmount {
          amount
          currencyCode
        }
      }
      merchandise {
        ... on ProductVariant {
          id
          title
          selectedOptions {
            name
            value
          }
          image {
            url
            altText
          }
          product {
            title
            handle
          }
        }
      }
    }
  }
`;

export const getCartQuery = `
  query GetCart($cartId: ID!) {
    cart(id: $cartId) {
      ${cartFields}
    }
  }
`;

export const createCartMutation = `
  mutation CreateCart($input: CartInput!) {
    cartCreate(input: $input) {
      cart {
        ${cartFields}
      }
      ${userErrors}
    }
  }
`;

export const addToCartMutation = `
  mutation AddToCart($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        ${cartFields}
      }
      ${userErrors}
    }
  }
`;

export const updateCartLineMutation = `
  mutation UpdateCartLine($cartId: ID!, $lineId: ID!, $quantity: Int!) {
    cartLinesUpdate(cartId: $cartId, lines: [{ id: $lineId, quantity: $quantity }]) {
      cart {
        ${cartFields}
      }
      ${userErrors}
    }
  }
`;

export const removeCartLineMutation = `
  mutation RemoveCartLine($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        ${cartFields}
      }
      ${userErrors}
    }
  }
`;

export const updateDiscountCodesMutation = `
  mutation UpdateDiscountCodes($cartId: ID!, $discountCodes: [String!]!) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart {
        ${cartFields}
      }
      ${userErrors}
    }
  }
`;

export const updateBuyerIdentityMutation = `
  mutation UpdateBuyerIdentity($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!) {
    cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
      cart {
        ${cartFields}
      }
      ${userErrors}
    }
  }
`;
