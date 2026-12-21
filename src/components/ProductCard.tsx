import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { Product } from "~/lib/types";
import { formatPriceRange } from "~/lib/utils";
import QuickAddButton from "./QuickAddButton";

type Props = {
  product: Product;
  /** Collection to show "more from" on the product page. */
  collection?: string;
};

export default function ProductCard({ product, collection }: Props) {
  const [error, setError] = useState("");
  const soldOut = !product.variants.some((v) => v.availableForSale);
  const image = product.images[0];
  const productCollection = collection ?? product.collections[0]?.slug;

  return (
    <div className="group flex flex-col">
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        search={{ collection: productCollection }}
        className="block aspect-3/4 overflow-hidden bg-product-bg"
      >
        {image && (
          <img
            src={image.url}
            alt={image.altText || product.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
      </Link>
      <div className="flex items-start justify-between gap-3 bg-near-black p-3 sm:p-4">
        <div className="flex flex-col gap-y-1.5 min-w-0">
          <Link
            to="/product/$slug"
            params={{ slug: product.slug }}
            search={{ collection: productCollection }}
            className="group-hover:underline underline-offset-4"
          >
            <p className="text-sm sm:text-base text-off-white line-clamp-2">{product.title}</p>
          </Link>
          <span className="text-sm text-grey">
            {soldOut ? "Sold out" : formatPriceRange(product.priceRange)}
          </span>
          {error && <span className="text-xs text-red-300">{error}</span>}
        </div>
        <QuickAddButton product={product} collection={productCollection} onError={setError} />
      </div>
    </div>
  );
}
