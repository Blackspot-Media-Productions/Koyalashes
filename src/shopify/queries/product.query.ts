/**
 * Product fields shared by every product query. Interpolated into each query
 * so the shape always matches `SProductNode` in ../types.ts.
 */
const productFields = ({ images = 3, variants = 20 } = {}) => `
  id
  title
  description
  handle
  createdAt
  category {
    id
    name
  }
  collections(first: 20) {
    nodes {
      id
      title
      handle
      image {
        url
        altText
      }
    }
  }
  images(first: ${images}) {
    nodes {
      id
      url
      width
      height
      altText
    }
  }
  options(first: 10) {
    name
    optionValues {
      name
    }
  }
  variants(first: ${variants}) {
    nodes {
      id
      title
      availableForSale
      quantityAvailable
      price {
        amount
        currencyCode
      }
      selectedOptions {
        name
        value
      }
      image {
        url
        altText
      }
    }
  }
  priceRange {
    minVariantPrice {
      amount
      currencyCode
    }
    maxVariantPrice {
      amount
      currencyCode
    }
  }
`;

const pageInfo = `
  pageInfo {
    hasNextPage
    endCursor
  }
`;

export const productByHandleQuery = `
  query ProductByHandle($handle: String!) {
    product(handle: $handle) {
      ${productFields({ images: 10, variants: 100 })}
    }
  }
`;

export const collectionsQuery = `
  query Collections($first: Int!) {
    collections(first: $first) {
      nodes {
        id
        handle
        title
        image {
          url
          altText
        }
        products(first: 1) {
          nodes {
            id
          }
        }
      }
    }
  }
`;

export const productsByCollectionQuery = `
  query ProductsInCollection($handle: String!, $first: Int!) {
    collection(handle: $handle) {
      id
      title
      products(first: $first, sortKey: BEST_SELLING) {
        nodes {
          ${productFields({ images: 1 })}
        }
      }
    }
  }
`;

export const latestProductsQuery = `
  query LatestProducts($first: Int!) {
    products(first: $first, sortKey: CREATED_AT, reverse: true) {
      nodes {
        ${productFields()}
      }
    }
  }
`;

export const searchProductsQuery = `
  query SearchProducts(
    $query: String!
    $filters: [ProductFilter!]
    $first: Int!
    $after: String
  ) {
    search(
      query: $query
      types: [PRODUCT]
      first: $first
      after: $after
      productFilters: $filters
    ) {
      nodes {
        ... on Product {
          ${productFields()}
        }
      }
      ${pageInfo}
    }
  }
`;

/** Shopify's own filter metadata: the categories sold and the price range. */
export const storeFiltersQuery = `
  query StoreFilters {
    search(query: "*", types: [PRODUCT], first: 1) {
      productFilters {
        id
        label
        type
        values {
          label
          input
        }
      }
    }
  }
`;
