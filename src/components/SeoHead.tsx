import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { headTags, notFoundSeo } from "~/lib/seo";

type MetaTag = { title?: string; name?: string; property?: string; content?: string };

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${CSS.escape(key)}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

function setJsonLd(text: string | undefined) {
  let el = document.getElementById("seo-jsonld");
  if (!text) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("script");
    el.id = "seo-jsonld";
    el.setAttribute("type", "application/ld+json");
    document.head.appendChild(el);
  }
  el.textContent = text;
}

/**
 * Applies each route's `head` (title, description, social tags, canonical URL,
 * structured data) to the page as people navigate. Updates the tags the
 * server already put in the HTML instead of adding duplicates.
 */
export default function SeoHead() {
  const matches = useRouterState({ select: (state) => state.matches });
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    const deepest = matches[matches.length - 1];
    const notFound =
      matches.some((match) => match.status === "notFound") ||
      (deepest?.routeId === "__root__" && pathname !== "/");

    let meta = matches.flatMap((match) => (match.meta ?? []) as MetaTag[]);
    let canonical = matches
      .flatMap((match) => (match.links ?? []) as { rel?: string; href?: string }[])
      .filter((link) => link.rel === "canonical")
      .at(-1)?.href;
    const jsonLd = matches
      .flatMap((match) => (match.headScripts ?? []) as { type?: string; children?: string }[])
      .filter((script) => script.type === "application/ld+json")
      .at(-1)?.children;

    if (notFound) {
      meta = headTags(notFoundSeo(pathname), window.location.origin);
      canonical = undefined;
    }
    if (meta.length === 0) return; // still loading

    for (const tag of meta) {
      if (tag.title) document.title = tag.title;
      else if (tag.name && tag.content !== undefined) upsertMeta("name", tag.name, tag.content);
      else if (tag.property && tag.content !== undefined) upsertMeta("property", tag.property, tag.content);
    }
    if (canonical) upsertCanonical(canonical);
    else document.head.querySelector('link[rel="canonical"]')?.remove();
    setJsonLd(notFound ? undefined : jsonLd);
  }, [matches, pathname]);

  return null;
}
