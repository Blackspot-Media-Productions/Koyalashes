import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import Product from "~/app/Product";
import NotFound from "~/components/NotFound";
import RouteError from "~/components/RouteError";
import { productHead, routeHead } from "~/lib/head";
import { notFoundSeo } from "~/lib/seo";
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
  head: ({ loaderData, params }) =>
    loaderData ? productHead(loaderData) : routeHead(notFoundSeo(`/product/${params.slug}`)),
  component: Product,
  notFoundComponent: () => (
    <NotFound
      title="Product not found"
      message="This product is no longer available. Take a look at the rest of the collection."
    />
  ),
  errorComponent: RouteError,
});
