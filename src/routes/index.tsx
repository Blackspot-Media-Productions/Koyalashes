import { createFileRoute } from "@tanstack/react-router";
import Homepage from "~/app/Home";
import { routeHead } from "~/lib/head";
import { staticPageSeo } from "~/lib/seo";

export const Route = createFileRoute("/")({
  head: () => routeHead(staticPageSeo("/")!),
  component: Homepage,
});
