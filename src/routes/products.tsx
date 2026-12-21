import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import Collections from "~/app/Products";
import { SORT_OPTIONS } from "~/lib/config";
import { routeHead } from "~/lib/head";
import { productsPageSeo } from "~/lib/seo";

const productsSearchSchema = z.object({
  /** Category slugs, comma-separated. Empty means all categories. */
  productType: z.string().optional().catch(undefined),
  /** Collection handles, comma-separated. */
  collections: z.string().optional().catch(undefined),
  /** "min,max" in whole currency units. Empty means the store's full range. */
  priceRange: z
    .string()
    .regex(/^\d+,\d+$/)
    .optional()
    .catch(undefined),
  sortBy: z.enum(SORT_OPTIONS).optional().catch(undefined),
  q: z.string().optional().catch(undefined),
  page: z.coerce.number().int().positive().optional().catch(undefined),
});

export type ProductsSearch = z.infer<typeof productsSearchSchema>;

export const Route = createFileRoute("/products")({
  validateSearch: (search) => productsSearchSchema.parse(search),
  head: ({ match }) => routeHead(productsPageSeo(match.search.productType)),
  component: Collections,
});
