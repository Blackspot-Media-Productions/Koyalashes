import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Loader2 } from "lucide-react";
import ProductCard from "~/components/ProductCard";
import { PromiseStrip } from "~/components/StorePromises";
import {
  BEST_SELLERS_COLLECTION,
  CATEGORY_ALIASES,
  FEATURED_COLLECTION,
  SOCIAL_LINKS,
} from "~/lib/config";
import { isSoldOut, responsiveImage, sizedImage } from "~/lib/product";
import { useCollections, useStoreFilters } from "~/lib/queries";
import type { Product, StoreCategory } from "~/lib/types";
import { formatPriceRange, getTimeFromMinutes } from "~/lib/utils";
import { getLatestProducts, getProductsByCollection } from "~/shopify/requests/product";

const THIRTY_MINUTES = getTimeFromMinutes(30);

function Spinner() {
  return (
    <div className="w-full flex justify-center py-12">
      <Loader2 size={32} className="text-primary animate-spin" />
    </div>
  );
}

function SectionHeading(props: { eyebrow: string; title: string; link?: { label: string; to: string; search?: object } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-7 lg:mb-9">
      <div>
        <p className="text-xs tracking-[0.2em] uppercase text-gold-dark mb-2.5">{props.eyebrow}</p>
        <h2 className="font-dm-serif text-3xl sm:text-4xl lg:text-5xl text-near-black">{props.title}</h2>
      </div>
      {props.link && (
        <Link
          to={props.link.to}
          search={props.link.search as never}
          className="text-sm sm:text-base text-near-black border-b border-near-black pb-0.5 hover:text-gold-dark hover:border-gold-dark"
        >
          {props.link.label}
        </Link>
      )}
    </div>
  );
}

/** Tile photo and blurb for a category, from CATEGORY_ALIASES. */
function categoryLook(category: StoreCategory) {
  const alias = Object.values(CATEGORY_ALIASES).find((a) => a.slug === category.slug);
  return { image: alias?.image ?? "/img/hero-image.jpg", blurb: alias?.blurb };
}

function HeroSection() {
  const { categories } = useStoreFilters();
  const [first, second] = categories;

  return (
    <section className="relative h-[88dvh] min-h-140 max-h-200 overflow-hidden bg-[#3a2a22]">
      <img
        src="/img/hero-image.jpg"
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-[60%_30%] lg:object-[center_30%]"
      />
      {/* Bottom fade on phones, left fade on desktop, so the text stays readable. */}
      <div className="absolute inset-0 bg-linear-to-t from-near-black/80 via-near-black/20 to-near-black/30 lg:bg-linear-to-r lg:from-near-black/72 lg:via-near-black/35 lg:to-transparent" />

      <div className="relative kl-container h-full flex flex-col justify-end lg:justify-center pb-10 lg:pb-0 lg:pt-20">
        <div className="max-w-180 text-off-white">
          <p className="text-[11px] sm:text-xs tracking-[0.24em] uppercase text-gold-light mb-4">Lashes &amp; wigs</p>
          <h1 className="font-dm-serif text-[44px] leading-[1.04] sm:text-6xl lg:text-[76px] lg:leading-[1.02]">
            Elevate your look, <em className="text-gold-light">effortlessly.</em>
          </h1>
          <p className="mt-5 lg:mt-6 mb-7 lg:mb-9 text-base lg:text-lg text-off-white/88 max-w-120">
            Lashes and wigs made to turn heads, from soft everyday wisps to full-glam drama.
          </p>
          <div className="flex gap-3 sm:gap-3.5">
            {first && (
              <Link
                to="/products"
                search={{ productType: first.slug }}
                className="flex-1 sm:flex-none text-center bg-primary text-near-black px-8 py-4 font-medium hover:bg-off-white transition-colors"
              >
                Shop {first.label.toLowerCase()}
              </Link>
            )}
            {second && (
              <Link
                to="/products"
                search={{ productType: second.slug }}
                className="flex-1 sm:flex-none text-center border border-off-white/70 text-off-white px-8 py-4 hover:bg-off-white hover:text-near-black transition-colors"
              >
                Shop {second.label.toLowerCase()}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function CategorySection() {
  const { categories } = useStoreFilters();
  if (categories.length === 0) return null;

  return (
    <section className="kl-container pt-14 lg:pt-24 pb-6">
      <SectionHeading eyebrow="Shop by category" title="Find your signature look" />
      <div className="flex flex-col sm:flex-row flex-wrap gap-4 lg:gap-6">
        {categories.map((category) => {
          const look = categoryLook(category);
          return (
            <Link
              key={category.id}
              to="/products"
              search={{ productType: category.slug }}
              className="group relative flex-[1_1_320px] h-60 sm:h-96 lg:h-140 overflow-hidden"
            >
              <img
                src={look.image}
                alt=""
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
              />
              <div className="absolute inset-0 bg-linear-to-t from-near-black/70 to-transparent to-55%" />
              <div className="absolute inset-x-5 bottom-5 lg:inset-x-9 lg:bottom-8 flex items-end justify-between gap-4 text-off-white">
                <div>
                  <h3 className="font-dm-serif text-3xl lg:text-[42px]">{category.label}</h3>
                  {look.blurb && <p className="text-off-white/85 mt-1 text-sm lg:text-base">{look.blurb}</p>}
                </div>
                <span className="shrink-0 w-11 h-11 lg:w-13 lg:h-13 rounded-full bg-off-white text-near-black grid place-content-center">
                  <ArrowRight size={20} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function FavouritesSection() {
  const { data: products = [], isPending } = useQuery({
    queryKey: ["home-favourites"],
    queryFn: async () => {
      const [bestSellers, latest] = await Promise.all([
        getProductsByCollection(BEST_SELLERS_COLLECTION).catch(() => [] as Product[]),
        getLatestProducts(24),
      ]);
      // Best sellers first, topped up with the newest products, no repeats.
      const seen = new Set<string>();
      const unique = [...bestSellers, ...latest].filter((p) => !seen.has(p.id) && seen.add(p.id));
      // In-stock products first, keeping that order otherwise.
      return [...unique.filter((p) => !isSoldOut(p)), ...unique.filter(isSoldOut)].slice(0, 4);
    },
    staleTime: THIRTY_MINUTES,
  });

  return (
    <section className="kl-container pt-14 lg:pt-20 pb-6">
      <SectionHeading
        eyebrow="Trending now"
        title="Our favourites"
        link={{ label: "View all products", to: "/products", search: {} }}
      />
      {isPending ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-7 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

function SpotlightSection() {
  const { data: featured = [] } = useQuery({
    queryKey: ["collection-products", FEATURED_COLLECTION],
    queryFn: () => getProductsByCollection(FEATURED_COLLECTION),
    staleTime: THIRTY_MINUTES,
  });
  const product = featured.find((p) => p.images[0] && p.variants.some((v) => v.availableForSale)) ?? featured.find((p) => p.images[0]);
  if (!product) return null;

  const details = product.options
    .filter((o) => !(o.values.length === 1 && o.values[0] === "Default Title"))
    .map((o) => `${o.values.length} ${o.name.toLowerCase()}${o.values.length > 1 ? " options" : ""}`);
  const description = product.description.trim();

  return (
    <section className="kl-container pt-14 lg:pt-20 pb-6">
      <div className="flex flex-col md:flex-row bg-near-black text-off-white">
        <div className="relative md:flex-1 h-80 sm:h-110 md:h-auto md:min-h-140 overflow-hidden">
          <img
            {...responsiveImage(product.images[0].url, "(min-width: 768px) 45vw, 100vw", 1200)}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
        <div className="md:flex-1 p-6 sm:p-10 lg:p-16 flex flex-col justify-center gap-5">
          <p className="text-xs tracking-[0.2em] uppercase text-gold-light">The spotlight</p>
          <h2 className="font-dm-serif text-3xl sm:text-4xl lg:text-[46px] leading-[1.1]">{product.title}</h2>
          {description && <p className="text-off-white/80 lg:text-lg leading-relaxed line-clamp-4">{description}</p>}
          {details.length > 0 && (
            <p className="py-4 border-y border-off-white/18 text-sm text-off-white/85">{details.join(" · ")}</p>
          )}
          <div className="flex flex-wrap items-center gap-6 mt-1">
            <span className="text-2xl lg:text-3xl">{formatPriceRange(product.priceRange)}</span>
            <Link
              to="/product/$slug"
              params={{ slug: product.slug }}
              search={{ collection: FEATURED_COLLECTION }}
              className="bg-primary text-near-black px-8 py-4 font-medium hover:bg-off-white transition-colors"
            >
              Shop now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function StyleSection() {
  const collections = useCollections();
  // Style collections that have at least one product.
  const styles = collections.filter(
    (c) => c.slug !== FEATURED_COLLECTION && c.slug !== BEST_SELLERS_COLLECTION && c.hasProducts,
  );
  if (styles.length === 0) return null;

  return (
    <section className="kl-container pt-16 lg:pt-24 pb-4 text-center">
      <p className="text-xs tracking-[0.2em] uppercase text-gold-dark mb-2.5">Shop by style</p>
      <h2 className="font-dm-serif text-3xl sm:text-4xl text-near-black mb-7">Which lash are you?</h2>
      <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
        {styles.map((style) => (
          <Link
            key={style.id}
            to="/products"
            search={{ collections: style.slug }}
            className="border border-near-black rounded-full px-5 sm:px-6.5 py-3 text-sm sm:text-base text-near-black hover:bg-near-black hover:text-off-white transition-colors"
          >
            {style.title}
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Shown once SOCIAL_LINKS.instagram is set in config. */
function InstagramSection() {
  const { data: latest = [] } = useQuery({
    queryKey: ["latest-products", 6],
    queryFn: () => getLatestProducts(6),
    staleTime: THIRTY_MINUTES,
    enabled: Boolean(SOCIAL_LINKS.instagram),
  });
  if (!SOCIAL_LINKS.instagram) return null;
  const images = latest.flatMap((p) => p.images.slice(0, 1)).slice(0, 6);

  return (
    <section className="kl-container pt-16 lg:pt-24">
      <SectionHeading
        eyebrow={SOCIAL_LINKS.instagramHandle || "Instagram"}
        title="Follow for the latest"
        link={undefined}
      />
      <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noopener noreferrer" className="grid grid-cols-3 lg:grid-cols-6 gap-2 lg:gap-2.5">
        {images.map((image) => (
          <span key={image.id} className="aspect-square overflow-hidden bg-product-bg">
            <img src={sizedImage(image.url, 400)} alt="" loading="lazy" className="w-full h-full object-cover" />
          </span>
        ))}
      </a>
      <a
        href={SOCIAL_LINKS.instagram}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block mt-6 text-near-black border-b border-near-black pb-0.5"
      >
        Follow us on Instagram
      </a>
    </section>
  );
}

export default function Homepage() {
  return (
    <div className="pb-20 lg:pb-28">
      <HeroSection />
      <PromiseStrip />
      <CategorySection />
      <FavouritesSection />
      <SpotlightSection />
      <StyleSection />
      <InstagramSection />
    </div>
  );
}
