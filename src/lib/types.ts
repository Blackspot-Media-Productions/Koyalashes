export type Money = {
  amount: string;
  currencyCode: string;
};

export type SelectedOption = {
  name: string;
  value: string;
};

export type ProductVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  quantityAvailable: number | null;
  price: Money;
  selectedOptions: SelectedOption[];
  image: { url: string; altText: string | null } | null;
};

export type ProductOption = {
  name: string;
  values: string[];
};

export type ProductImage = {
  id: string;
  url: string;
  width: number;
  height: number;
  altText: string | null;
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category?: {
    id: string;
    name: string;
  } | null;
  collections: Collection[];
  images: ProductImage[];
  options: ProductOption[];
  variants: ProductVariant[];
  priceRange: {
    minVariantPrice: Money;
    maxVariantPrice: Money;
  };
  createdAt: string;
};

export type Collection = {
  id: string;
  slug: string;
  title: string;
  /** Set on the store-wide collections list. */
  hasProducts?: boolean;
  image: {
    url: string;
    altText: string | null;
  } | null;
};

export type Customer = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
};

export type CustomerOrder = {
  id: string;
  name: string;
  processedAt: string;
  financialStatus: string | null;
  fulfillmentStatus: string;
  statusPageUrl: string;
  totalPrice: Money;
  items: { title: string; quantity: number }[];
};

export type CartLine = {
  id: string;
  quantity: number;
  cost: {
    totalAmount: Money;
  };
  merchandise: {
    id: string;
    title: string;
    selectedOptions: SelectedOption[];
    image: { url: string; altText: string | null } | null;
    product: { title: string; handle: string };
  };
};

export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  subtotal: Money;
  discountCodes: { code: string; applicable: boolean }[];
  items: CartLine[];
};

/** A Shopify taxonomy category the store sells, with a friendly URL slug. */
export type StoreCategory = {
  id: string;
  slug: string;
  label: string;
};

export type StoreFilters = {
  categories: StoreCategory[];
  /** Highest product price in the store, rounded up to a whole number. */
  priceMax: number;
};

export type ContentPage = {
  title: string;
  body: string;
} | null;
