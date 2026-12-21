import { createFileRoute } from "@tanstack/react-router";
import ContentPage from "~/components/ContentPage";
import RouteError from "~/components/RouteError";
import { routeHead } from "~/lib/head";
import { contentPageSeo } from "~/lib/seo";
import { getPolicy } from "~/shopify/requests/content";

export const Route = createFileRoute("/privacy-policy")({
  loader: () => getPolicy("privacyPolicy"),
  head: ({ loaderData }) => routeHead(contentPageSeo("/privacy-policy", loaderData)),
  component: RouteComponent,
  errorComponent: RouteError,
});

function RouteComponent() {
  const page = Route.useLoaderData();
  return <ContentPage page={page} fallbackTitle="Privacy policy" />;
}
