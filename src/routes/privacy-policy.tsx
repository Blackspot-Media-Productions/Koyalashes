import { createFileRoute } from "@tanstack/react-router";
import ContentPage from "~/components/ContentPage";
import RouteError from "~/components/RouteError";
import { getPolicy } from "~/shopify/requests/content";

export const Route = createFileRoute("/privacy-policy")({
  loader: () => getPolicy("privacyPolicy"),
  component: RouteComponent,
  errorComponent: RouteError,
});

function RouteComponent() {
  const page = Route.useLoaderData();
  return <ContentPage page={page} fallbackTitle="Privacy policy" />;
}
