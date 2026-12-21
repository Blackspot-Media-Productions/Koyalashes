import type { Customer, CustomerOrder } from "~/lib/types";
import { clearSession, CustomerAuthError, discover, getAccessToken } from "./auth";

/** Calls the Customer Account API as the signed-in customer. */
async function customerRequest<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const accessToken = await getAccessToken();
  if (!accessToken) throw new CustomerAuthError("Please sign in to continue.");

  const { graphqlEndpoint } = await discover();
  const response = await fetch(graphqlEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: accessToken },
    body: JSON.stringify({ query, variables }),
  });

  if (response.status === 401) {
    clearSession();
    throw new CustomerAuthError("Your session has expired. Please sign in again.");
  }
  if (!response.ok) {
    throw new CustomerAuthError("Couldn't load your account. Please try again.");
  }

  const json = (await response.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length || !json.data) {
    throw new CustomerAuthError(json.errors?.[0]?.message || "Couldn't load your account.");
  }
  return json.data;
}

const customerFields = `
  id
  firstName
  lastName
  displayName
  emailAddress {
    emailAddress
  }
`;

type SCustomer = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
  emailAddress: { emailAddress: string | null } | null;
};

function toCustomer(customer: SCustomer): Customer {
  return {
    id: customer.id,
    firstName: customer.firstName ?? "",
    lastName: customer.lastName ?? "",
    displayName: customer.displayName,
    email: customer.emailAddress?.emailAddress ?? "",
  };
}

export async function fetchCustomerProfile(): Promise<Customer> {
  const data = await customerRequest<{ customer: SCustomer }>(`
    query Customer {
      customer {
        ${customerFields}
      }
    }
  `);
  return toCustomer(data.customer);
}

export async function updateCustomerName(input: { firstName: string; lastName: string }) {
  const data = await customerRequest<{
    customerUpdate: {
      customer: SCustomer | null;
      userErrors: { field: string[] | null; message: string; code: string | null }[];
    };
  }>(
    `
    mutation UpdateCustomer($input: CustomerUpdateInput!) {
      customerUpdate(input: $input) {
        customer {
          ${customerFields}
        }
        userErrors {
          field
          message
          code
        }
      }
    }
  `,
    { input },
  );

  const { customer, userErrors } = data.customerUpdate;
  if (userErrors.length > 0) throw new CustomerAuthError(userErrors[0].message);
  if (!customer) throw new CustomerAuthError("Couldn't save your details. Please try again.");
  return toCustomer(customer);
}

export async function fetchOrders(first = 20): Promise<CustomerOrder[]> {
  const data = await customerRequest<{
    customer: {
      orders: {
        nodes: (Omit<CustomerOrder, "items"> & {
          lineItems: { nodes: { title: string; quantity: number }[] };
        })[];
      };
    };
  }>(
    `
    query Orders($first: Int!) {
      customer {
        orders(first: $first, sortKey: PROCESSED_AT, reverse: true) {
          nodes {
            id
            name
            processedAt
            financialStatus
            fulfillmentStatus
            statusPageUrl
            totalPrice {
              amount
              currencyCode
            }
            lineItems(first: 5) {
              nodes {
                title
                quantity
              }
            }
          }
        }
      }
    }
  `,
    { first },
  );

  return data.customer.orders.nodes.map(({ lineItems, ...order }) => ({
    ...order,
    items: lineItems.nodes,
  }));
}
