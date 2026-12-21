import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import Button from "~/components/Button";
import ProductCard from "~/components/ProductCard";
import QuickAddButton from "~/components/QuickAddButton";
import Slider from "~/components/ui/Slider";
import { FEATURED_COLLECTION } from "~/lib/config";
import {
  categoryProductsQueryOptions,
  useCollections,
  useStoreFilters,
} from "~/lib/queries";
import type { StoreCategory } from "~/lib/types";
import { formatPriceRange, getTimeFromMinutes } from "~/lib/utils";
import { getLatestProducts, getProductsByCollection } from "~/shopify/requests/product";

const THIRTY_MINUTES = getTimeFromMinutes(30);

function Spinner({ size = 32 }: { size?: number }) {
  return (
    <div className="w-full flex justify-center py-12">
      <Loader2 size={size} className="text-primary animate-spin" />
    </div>
  );
}

function CategoryTabs(props: {
  categories: StoreCategory[];
  active: StoreCategory | undefined;
  onChange: (category: StoreCategory) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={`flex flex-wrap gap-x-4 gap-y-2 ${props.className ?? ""}`}>
      {props.categories.map((category) => {
        const selected = props.active?.id === category.id;
        return (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => props.onChange(category)}
            className={`uppercase pb-0.5 ${
              selected ? "text-near-black border-b border-near-black" : "text-muted"
            }`}
          >
            {category.label}
          </button>
        );
      })}
    </div>
  );
}

function HeroSection() {
  const { data: featured = [], isPending } = useQuery({
    queryKey: ["collection-products", FEATURED_COLLECTION],
    queryFn: () => getProductsByCollection(FEATURED_COLLECTION),
    staleTime: THIRTY_MINUTES,
  });

  if (isPending) {
    return (
      <div className="w-full h-dvh bg-muted/20 flex items-center justify-center">
        <Loader2 size={72} className="text-primary animate-spin" />
      </div>
    );
  }

  const slides = featured.filter((product) => product.images[0]);

  return (
    <Slider
      data={slides}
      itemKey={(product) => product.id}
      render={(product) => (
        <div className="relative">
          <img
            src={product.images[0].url}
            alt={product.images[0].altText || product.title}
            className="bg-muted w-full h-dvh object-cover"
          />
          <div className="w-full h-dvh bg-black/40 absolute z-2 top-0 left-0">
            <div className="kl-container h-full flex flex-col justify-end pb-[15vh]">
              <p className="text-white text-base sm:text-lg mb-3 sm:mb-4">Elevate your look</p>
              <h1 className="text-off-white text-3xl sm:text-4xl lg:text-5xl font-dm-serif mb-6 sm:mb-8 max-w-2xl">
                {product.title}
              </h1>
              <Link
                to="/product/$slug"
                params={{ slug: product.slug }}
                search={{ collection: FEATURED_COLLECTION }}
                className="w-fit bg-primary text-near-black px-6 py-3.5"
              >
                Shop Now
              </Link>
            </div>
          </div>
        </div>
      )}
    />
  );
}

/** Card width for the collections slider, so 1–3 cards fill the row exactly. */
function collectionCardWidth(count: number) {
  if (count === 1) return "basis-full";
  if (count === 2) return "basis-[85%] sm:basis-1/2";
  return "basis-[85%] sm:basis-1/2 lg:basis-1/3";
}

function ExploreSection() {
  const collections = useCollections();
  const { categories } = useStoreFilters();
  const [active, setActive] = useState(categories[0]);

  const { data: products, isPending } = useQuery(categoryProductsQueryOptions(active?.id));

  // Collections that contain at least one product in the selected category.
  const categoryCollections = useMemo(() => {
    const handles = new Set(products?.flatMap((p) => p.collections.map((c) => c.slug)));
    return collections.filter((c) => c.slug !== FEATURED_COLLECTION && handles.has(c.slug));
  }, [collections, products]);

  return (
    <section className="kl-container py-12 lg:py-14 bg-background">
      <h2 className="mb-6 lg:mb-8 text-3xl lg:text-4xl font-dm-serif">Explore Koyalashes</h2>
      <CategoryTabs
        categories={categories}
        active={active}
        onChange={setActive}
        className="mb-10 lg:mb-14"
      />

      {isPending && <Spinner />}
      {!isPending && categoryCollections.length === 0 && (
        <p className="text-muted py-12 text-center">No collections in this category yet.</p>
      )}
      {!isPending && categoryCollections.length > 0 && (
        <Slider
          key={active?.id}
          data={categoryCollections}
          itemKey={(collection) => collection.id}
          showDots={false}
          // Up to 3 collections share the full width on desktop and don't slide;
          // 4 or more show 3 at a time and slide. Phones always slide.
          ciClassName={collectionCardWidth(categoryCollections.length)}
          carouselOpts={{
            // Embla applies matching breakpoints in order, so the larger one goes last.
            breakpoints: {
              "(min-width: 640px)": { active: categoryCollections.length > 2 },
              "(min-width: 1024px)": { active: categoryCollections.length > 3 },
            },
          }}
          render={(collection) => (
            <div className="relative w-full h-105 sm:h-120 lg:h-150">
              {collection.image && (
                <img
                  src={collection.image.url}
                  alt={collection.image.altText || collection.title}
                  loading="lazy"
                  className="w-full h-full object-cover bg-primary"
                />
              )}
              <div className="absolute inset-0 bg-black/33 flex flex-col items-center justify-end gap-y-6 px-6 xl:px-20 py-10 lg:py-14.5">
                <p className="font-dm-serif text-3xl sm:text-4xl lg:text-5xl uppercase text-center text-white">
                  {collection.title}
                </p>
                <Button
                  as="link"
                  to="/products"
                  search={{ productType: active?.slug, collections: collection.slug }}
                >
                  Shop now
                </Button>
              </div>
            </div>
          )}
        />
      )}
    </section>
  );
}

function TrendingSection() {
  const { categories } = useStoreFilters();
  const [active, setActive] = useState(categories[0]);
  const { data: products = [], isFetching } = useQuery(categoryProductsQueryOptions(active?.id));

  return (
    <section id="trending" className="kl-container py-8 space-y-10 lg:space-y-14 bg-background">
      <h2 className="text-center font-dm-serif text-3xl lg:text-4xl uppercase">Trending in store</h2>
      <CategoryTabs
        categories={categories}
        active={active}
        onChange={setActive}
        className="justify-center"
      />

      {isFetching && products.length === 0 ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

function LatestSection() {
  const { data: latest = [], isPending } = useQuery({
    queryKey: ["latest-products"],
    queryFn: () => getLatestProducts(3),
    staleTime: THIRTY_MINUTES,
  });

  return (
    <section id="latest" className="w-full bg-background">
      <div className="kl-container w-full py-16 lg:py-29.25">
        <div className="flex flex-col items-center gap-y-4 text-center">
          <span className="uppercase">Online @Koyalashes</span>
          <h2 className="uppercase text-3xl sm:text-4xl lg:text-5xl text-near-black font-dm-serif">
            Follow for the latest
          </h2>
        </div>

        <div className="mt-10 lg:mt-21.25">
          {isPending && <Spinner />}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {latest.map((product) => {
              const image = product.images[0];
              return (
                <div key={product.id} className="group flex flex-col">
                  <div className="aspect-4/5 bg-product-bg overflow-hidden">
                    {image && (
                      <img
                        src={image.url}
                        alt={image.altText || product.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="bg-black px-2.5 py-5 lg:py-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-x-4 min-w-0">
                      {image && (
                        <img
                          src={image.url}
                          alt=""
                          loading="lazy"
                          className="shrink-0 w-12.25 h-15 object-cover"
                        />
                      )}
                      <div className="flex flex-col gap-y-2 min-w-0">
                        <Link
                          to="/product/$slug"
                          className="group-hover:underline underline-offset-4"
                          params={{ slug: product.slug }}
                          search={{ collection: product.collections[0]?.slug }}
                        >
                          <p className="text-sm xl:text-base text-off-white truncate">
                            {product.title}
                          </p>
                        </Link>
                        <span className="text-sm text-grey">
                          {formatPriceRange(product.priceRange)}
                        </span>
                      </div>
                    </div>
                    <QuickAddButton product={product} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Homepage() {
  return (
    <div>
      <section id="hero-section">
        <HeroSection />
      </section>
      <ExploreSection />
      <TrendingSection />
      <LatestSection />
    </div>
  );
}
