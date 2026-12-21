import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { useMemo } from "react";
import { FEATURED_COLLECTION, PRODUCTS_PER_PAGE, type SortOption } from "~/lib/config";
import type { Product } from "~/lib/types";
import { errorMessage, getTimeFromMinutes } from "~/lib/utils";
import { searchProducts } from "~/shopify/requests/product";
import ProductCard from "../ProductCard";

type Props = {
  categoryIds: string[];
  collections: string[];
  price?: { min: number; max: number };
  text?: string;
  sortBy: SortOption;
  page: number;
  onPageChange: (page: number) => void;
};

const byDate = (a: Product, b: Product) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
const byPrice = (a: Product, b: Product) =>
  Number(a.priceRange.minVariantPrice.amount) - Number(b.priceRange.minVariantPrice.amount);
const isFeatured = (p: Product) => p.collections.some((c) => c.slug === FEATURED_COLLECTION);

const sorters: Record<SortOption, (a: Product, b: Product) => number> = {
  newest: (a, b) => byDate(b, a),
  oldest: byDate,
  featured: (a, b) => Number(isFeatured(b)) - Number(isFeatured(a)) || byDate(b, a),
  "price-asc": byPrice,
  "price-desc": (a, b) => byPrice(b, a),
};

/** Page numbers to show, with null for a gap: 1 … 4 5 6 … 10 */
function pageList(current: number, total: number): (number | null)[] {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? [null, p] : [p]));
}

export default function CollectionProducts(props: Props) {
  const { data, isPending, isFetching, error } = useQuery({
    queryKey: ["products-search", props.categoryIds, props.price, props.text ?? ""],
    queryFn: () =>
      searchProducts({ categoryIds: props.categoryIds, price: props.price, text: props.text }),
    staleTime: getTimeFromMinutes(30),
    placeholderData: keepPreviousData,
  });

  // Shopify search cannot filter by collection or sort by date, so that happens here.
  // A product matches if it is in any of the selected collections.
  const products = useMemo(() => {
    const list = (data ?? []).filter(
      (p) =>
        props.collections.length === 0 ||
        p.collections.some((c) => props.collections.includes(c.slug)),
    );
    return list.toSorted(sorters[props.sortBy]);
  }, [data, props.collections, props.sortBy]);

  const totalPages = Math.max(1, Math.ceil(products.length / PRODUCTS_PER_PAGE));
  const page = Math.min(props.page, totalPages);
  const visible = products.slice((page - 1) * PRODUCTS_PER_PAGE, page * PRODUCTS_PER_PAGE);

  if (isPending) {
    return (
      <div className="w-full flex justify-center py-12">
        <Loader2 size={32} className="text-primary animate-spin" />
      </div>
    );
  }

  if (error) {
    return <p className="text-center text-red-600 text-sm py-12 px-5">{errorMessage(error)}</p>;
  }

  return (
    <div className={`pb-16 transition-opacity ${isFetching ? "opacity-60" : ""}`}>
      {products.length === 0 ? (
        <p className="text-muted text-sm text-center py-12 px-5">
          No products found for these selections.
        </p>
      ) : (
        <>
          <p className="px-5 md:px-10 pt-5 text-sm text-muted">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-7 md:gap-x-6 md:gap-y-12 px-5 md:px-10 py-6 lg:py-7">
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-center gap-x-2 sm:gap-x-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => props.onPageChange(page - 1)}
            aria-label="Previous page"
            className="p-1 text-near-black disabled:text-grey"
          >
            <ArrowLeft size={22} />
          </button>
          {pageList(page, totalPages).map((p, i) =>
            p === null ? (
              <span key={`gap-${i}`} className="text-muted">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => props.onPageChange(p)}
                aria-current={p === page ? "page" : undefined}
                className={`w-9 h-9 border grid place-content-center text-sm text-near-black ${
                  p === page ? "border-primary" : "border-near-black"
                }`}
              >
                {p}
              </button>
            ),
          )}
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => props.onPageChange(page + 1)}
            aria-label="Next page"
            className="p-1 text-near-black disabled:text-grey"
          >
            <ArrowRight size={22} />
          </button>
        </nav>
      )}
    </div>
  );
}
