import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import Product from "~/app/Product";
import NotFound from "~/components/NotFound";
import RouteError from "~/components/RouteError";
import { getProductBySlug } from "~/shopify/requests/product";

const productSearchSchema = z.object({
  collection: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/product/$slug")({
  validateSearch: (search) => productSearchSchema.parse(search),
  loader: async ({ params }) => {
    const product = await getProductBySlug(params.slug);
    if (!product) throw notFound();
    return product;
  },
  component: Product,
  notFoundComponent: () => (
    <NotFound
      title="Product not found"
      message="This product is no longer available. Take a look at the rest of the collection."
    />
  ),
  errorComponent: RouteError,
});
