import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { imageFit, isSoldOut, productBadge, responsiveImage } from "~/lib/product";
import { useStoreFilters } from "~/lib/queries";
import type { Product } from "~/lib/types";
import { formatPriceRange } from "~/lib/utils";
import { categoryOfProduct } from "~/shopify/utils";
import QuickAddButton from "./QuickAddButton";

type Props = {
  product: Product;
  /** Collection to show "more from" on the product page. */
  collection?: string;
};

export function BadgeLabel({ label, tone }: { label: string; tone: "dark" | "gold" }) {
  return (
    <span
      className={`text-[11px] tracking-[0.08em] uppercase px-2.5 py-1.5 ${
        tone === "dark" ? "bg-near-black text-off-white" : "bg-primary text-near-black"
      }`}
    >
      {label}
    </span>
  );
}

export default function ProductCard({ product, collection }: Props) {
  const [error, setError] = useState("");
  const { categories } = useStoreFilters();
  const soldOut = isSoldOut(product);
  const badge = productBadge(product);
  const image = product.images[0];
  const fit = imageFit(image);
  const productCollection = collection ?? product.collections[0]?.slug;
  const category = categoryOfProduct(categories, product);
  const link = {
    to: "/product/$slug" as const,
    params: { slug: product.slug },
    search: { collection: productCollection },
  };

  return (
    <div className="group flex flex-col gap-3">
      <div className="relative aspect-4/5 overflow-hidden bg-product-bg">
        <Link {...link} tabIndex={-1} aria-hidden className="block w-full h-full">
          {image && (
            <img
              {...responsiveImage(image.url, "(min-width: 1024px) 25vw, 50vw", 800)}
              alt=""
              loading="lazy"
              className={`w-full h-full mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none ${
                fit === "contain" ? "object-contain" : "object-cover"
              } ${soldOut ? "opacity-55" : ""}`}
            />
          )}
        </Link>
        {badge && (
          <span className="absolute top-3 left-3 pointer-events-none">
            <BadgeLabel {...badge} />
          </span>
        )}
        <QuickAddButton
          product={product}
          collection={productCollection}
          onError={setError}
          className="absolute right-3 bottom-3"
        />
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link {...link} className="text-near-black hover:underline underline-offset-4">
            <p className="text-sm sm:text-base line-clamp-2">{product.title}</p>
          </Link>
          {category && <p className="text-xs sm:text-sm text-muted mt-0.5">{category.label}</p>}
        </div>
        <p className={`text-sm sm:text-base font-medium whitespace-nowrap ${soldOut ? "text-muted" : "text-near-black"}`}>
          {formatPriceRange(product.priceRange)}
        </p>
      </div>
      {error && <p className="text-xs text-red-600 -mt-1">{error}</p>}
    </div>
  );
}
