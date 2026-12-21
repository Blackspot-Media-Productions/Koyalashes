import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Loader2, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import type { Product } from "~/lib/types";
import { errorMessage } from "~/lib/utils";
import { addToCart } from "~/shopify/requests/cart";

type Props = {
  product: Product;
  /** Collection passed to the product page when the shopper must choose options. */
  collection?: string;
  onError?: (message: string) => void;
  className?: string;
};

/**
 * Round white button on a product card. Adds a single-variant product straight
 * to the cart; products with options (length, colour…) link to their page.
 */
export default function QuickAddButton({ product, collection, onError, className = "" }: Props) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const available = product.variants.filter((v) => v.availableForSale);
  const base = `w-11 h-11 rounded-full bg-white text-near-black grid place-content-center shadow-[0_4px_14px_rgba(18,18,18,0.12)] transition-transform hover:scale-105 disabled:opacity-50 ${className}`;

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [added]);

  if (product.variants.length > 1) {
    return (
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        search={{ collection: collection ?? product.collections[0]?.slug }}
        aria-label={`Choose options for ${product.title}`}
        className={base}
      >
        <ArrowRight size={18} />
      </Link>
    );
  }

  if (available.length === 0) return null;

  return (
    <button
      type="button"
      disabled={adding}
      aria-label={added ? `${product.title} added to cart` : `Add ${product.title} to cart`}
      className={base}
      onClick={async () => {
        setAdding(true);
        try {
          await addToCart(available[0].id);
          setAdded(true);
        } catch (e) {
          onError?.(errorMessage(e));
        } finally {
          setAdding(false);
        }
      }}
    >
      {adding ? (
        <Loader2 size={18} className="animate-spin" />
      ) : added ? (
        <Check size={18} className="text-gold-dark" />
      ) : (
        <Plus size={18} />
      )}
    </button>
  );
}
