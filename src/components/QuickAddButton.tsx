import { Link } from "@tanstack/react-router";
import { ArrowRight, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import type { Product } from "~/lib/types";
import { errorMessage } from "~/lib/utils";
import { addToCart } from "~/shopify/requests/cart";

type Props = {
  product: Product;
  /** Collection passed to the product page when the shopper must choose options. */
  collection?: string;
  onError?: (message: string) => void;
};

/**
 * Round "+" button that adds a single-variant product straight to the cart.
 * Products with options (length, colour…) link to their page instead.
 */
export default function QuickAddButton({ product, collection, onError }: Props) {
  const [adding, setAdding] = useState(false);
  const available = product.variants.filter((v) => v.availableForSale);
  const className =
    "shrink-0 w-8 h-8 rounded-full bg-off-white grid place-content-center disabled:opacity-50";

  if (product.variants.length > 1) {
    return (
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        search={{ collection: collection ?? product.collections[0]?.slug }}
        aria-label={`Choose options for ${product.title}`}
        className={className}
      >
        <ArrowRight size={17} className="text-primary" />
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={adding || available.length === 0}
      aria-label={`Add ${product.title} to cart`}
      className={className}
      onClick={async () => {
        setAdding(true);
        try {
          await addToCart(available[0].id);
        } catch (e) {
          onError?.(errorMessage(e));
        } finally {
          setAdding(false);
        }
      }}
    >
      {adding ? (
        <Loader2 size={19} className="animate-spin text-near-black" />
      ) : (
        <Plus size={19} className="text-primary" />
      )}
    </button>
  );
}
