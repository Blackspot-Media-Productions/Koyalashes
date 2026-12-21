export const pageByHandleQuery = `
  query PageByHandle($handle: String!) {
    page(handle: $handle) {
      title
      body
    }
  }
`;

export const shopPoliciesQuery = `
  query ShopPolicies {
    shop {
      privacyPolicy {
        title
        body
      }
      termsOfService {
        title
        body
      }
      refundPolicy {
        title
        body
      }
      shippingPolicy {
        title
        body
      }
    }
  }
`;
