/** Raw Storefront API response shapes, before conversion to ~/lib/types. */
import type { Money, SelectedOption } from "~/lib/types";

export type SPageInfo = { hasNextPage: boolean; endCursor: string | null };

export type SUserError = { field: string[] | null; message: string };
export type SCustomerUserError = SUserError & { code: string | null };

export type SCollectionNode = {
  id: string;
  handle: string;
  title: string;
  image: { url: string; altText: string | null } | null;
};

export type SProductNode = {
  id: string;
  handle: string;
  title: string;
  description: string;
  createdAt: string;
  category: { id: string; name: string } | null;
  collections: { nodes: SCollectionNode[] };
  images: {
    nodes: {
      id: string;
      url: string;
      width: number;
      height: number;
      altText: string | null;
    }[];
  };
  options: { name: string; optionValues: { name: string }[] }[];
  variants: {
    nodes: {
      id: string;
      title: string;
      availableForSale: boolean;
      quantityAvailable: number | null;
      price: Money;
      selectedOptions: SelectedOption[];
      image: { url: string; altText: string | null } | null;
    }[];
  };
  priceRange: { minVariantPrice: Money; maxVariantPrice: Money };
};

export type SFilter = {
  id: string;
  label: string;
  type: string;
  values: { label: string; input: string }[];
};

export type SCartNode = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money };
  discountCodes: { code: string; applicable: boolean }[];
  lines: {
    nodes: {
      id: string;
      quantity: number;
      cost: { totalAmount: Money };
      merchandise: {
        id: string;
        title: string;
        selectedOptions: SelectedOption[];
        image: { url: string; altText: string | null } | null;
        product: { title: string; handle: string };
      };
    }[];
  };
};

/** Payload shape shared by every cart mutation. */
export type SCartPayload = { cart: SCartNode | null; userErrors: SUserError[] };

export type SCustomerAccessToken = {
  accessToken: string;
  expiresAt: string;
};
