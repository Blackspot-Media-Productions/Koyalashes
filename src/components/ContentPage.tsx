import { Link } from "@tanstack/react-router";
import type { ContentPage as ContentPageData } from "~/lib/types";
import PageHero from "./PageHero";

type Props = {
  page: ContentPageData;
  /** Title shown when the page has not been created in Shopify yet. */
  fallbackTitle: string;
};

/**
 * Renders a page or policy written in Shopify admin. The HTML comes from the
 * store's own admin, so it is trusted content.
 */
export default function ContentPage({ page, fallbackTitle }: Props) {
  const hasBody = Boolean(page?.body.trim());

  return (
    <div className="w-full bg-background">
      <PageHero title={page?.title || fallbackTitle} />

      <section className="kl-container py-12 lg:py-16">
        {hasBody ? (
          <div
            className="shopify-content max-w-3xl mx-auto"
            dangerouslySetInnerHTML={{ __html: page!.body }}
          />
        ) : (
          <div className="max-w-xl mx-auto text-center flex flex-col gap-4 items-center">
            <p className="text-muted">
              This page is being updated. Please check back soon.
            </p>
            <Link to="/" className="text-primary underline underline-offset-4">
              Back to the home page
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
