import { createFileRoute } from "@tanstack/react-router";
import ContentPage from "~/components/ContentPage";
import RouteError from "~/components/RouteError";
import { getPage } from "~/shopify/requests/content";

export const Route = createFileRoute("/faqs")({
  loader: () => getPage("faqs"),
  component: RouteComponent,
  errorComponent: RouteError,
});

function RouteComponent() {
  const page = Route.useLoaderData();
  return <ContentPage page={page} fallbackTitle="FAQs" />;
}
