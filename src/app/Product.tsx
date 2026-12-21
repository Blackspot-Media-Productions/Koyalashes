import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Check, Loader2, Minus, Plus } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import ProductCard, { BadgeLabel } from "~/components/ProductCard";
import { PromiseRow } from "~/components/StorePromises";
import { FEATURED_COLLECTION } from "~/lib/config";
import {
  imageFit,
  isColourOption,
  productBadge,
  responsiveImage,
  sizedImage,
  swatchColor,
} from "~/lib/product";
import { useStoreFilters } from "~/lib/queries";
import type { Product, ProductVariant, SelectedOption } from "~/lib/types";
import { errorMessage, formatMoney, getTimeFromMinutes } from "~/lib/utils";
import { addToCart } from "~/shopify/requests/cart";
import { getProductsByCollection } from "~/shopify/requests/product";
import { categoryOfProduct } from "~/shopify/utils";

const route = getRouteApi("/product/$slug");

function toSelection(options: SelectedOption[]) {
  return Object.fromEntries(options.map((o) => [o.name, o.value]));
}

function matches(variant: ProductVariant, selection: Record<string, string>) {
  return variant.selectedOptions.every((o) => selection[o.name] === o.value);
}

/** Shows inch marks on numeric lengths, e.g. 24 → 24". */
function optionLabel(name: string, value: string) {
  return name.toLowerCase() === "length" && /^\d+$/.test(value) ? `${value}"` : value;
}

function VariantPicker(props: {
  product: Product;
  selection: Record<string, string>;
  onSelect: (selection: Record<string, string>) => void;
}) {
  const { product, selection } = props;
  // Shopify gives single-variant products a placeholder "Title" option.
  const options = product.options.filter(
    (o) => !(o.values.length === 1 && o.values[0] === "Default Title"),
  );
  if (options.length === 0) return null;

  const choose = (name: string, value: string) => {
    const wanted = { ...selection, [name]: value };
    const exact = product.variants.find((v) => matches(v, wanted));
    if (exact) return props.onSelect(wanted);

    // No variant has this exact combination: switch to the closest one with this value.
    const fallback =
      product.variants.find(
        (v) => v.availableForSale && v.selectedOptions.some((o) => o.name === name && o.value === value),
      ) ?? product.variants.find((v) => v.selectedOptions.some((o) => o.name === name && o.value === value));
    if (fallback) props.onSelect(toSelection(fallback.selectedOptions));
  };

  return (
    <div className="flex flex-col gap-6">
      {options.map((option) => {
        // Swatches only when every colour has one; otherwise show names.
        const swatches = isColourOption(option.name) && option.values.every((v) => swatchColor(v));
        return (
          <fieldset key={option.name}>
            <legend className="text-[15px] text-near-black mb-3">
              {option.name}:{" "}
              <span className="text-muted">{optionLabel(option.name, selection[option.name] ?? "")}</span>
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {option.values.map((value) => {
                const selected = selection[option.name] === value;
                const available = product.variants.some(
                  (v) => v.availableForSale && matches(v, { ...selection, [option.name]: value }),
                );
                const label = optionLabel(option.name, value);
                if (swatches) {
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      aria-label={available ? label : `${label} (sold out)`}
                      title={label}
                      onClick={() => choose(option.name, value)}
                      className={`relative w-12 h-12 rounded-full p-1 border-[1.5px] transition-colors ${
                        selected ? "border-near-black" : "border-transparent hover:border-grey"
                      }`}
                    >
                      <span
                        className={`block w-full h-full rounded-full border border-black/10 ${available ? "" : "opacity-40"}`}
                        style={{ background: swatchColor(value)! }}
                      />
                    </button>
                  );
                }
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => choose(option.name, value)}
                    className={`min-w-19 h-12 px-4 border text-[15px] transition-colors ${
                      selected
                        ? "border-near-black bg-near-black text-off-white"
                        : "border-near-black text-near-black hover:bg-near-black/5"
                    } ${available ? "" : "line-through opacity-50"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

function Accordion(props: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(Boolean(props.defaultOpen));
  return (
    <div className="border-b border-input">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between py-5 text-left text-near-black"
      >
        {props.title}
        {open ? <Minus size={18} strokeWidth={1.5} /> : <Plus size={18} strokeWidth={1.5} />}
      </button>
      {open && <div className="pb-6 text-[15px] leading-relaxed text-near-black/80">{props.children}</div>}
    </div>
  );
}

function ProductView({ product }: { product: Product }) {
  const { collection } = route.useSearch();
  const { categories } = useStoreFilters();
  const category = categoryOfProduct(categories, product);
  const badge = productBadge(product);

  const initialVariant = product.variants.find((v) => v.availableForSale) ?? product.variants[0];
  const [selection, setSelection] = useState(() =>
    toSelection(initialVariant?.selectedOptions ?? []),
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  const variant = useMemo(
    () => product.variants.find((v) => matches(v, selection)),
    [product.variants, selection],
  );
  const maxQuantity =
    variant?.quantityAvailable && variant.quantityAvailable > 0 ? variant.quantityAvailable : 99;
  const canAdd = Boolean(variant?.availableForSale);
  const price = variant?.price ?? product.priceRange.minVariantPrice;

  // A variant with its own photo shows that photo first.
  const images = useMemo(() => {
    const variantImage = variant?.image;
    if (!variantImage) return product.images;
    const rest = product.images.filter((img) => img.url !== variantImage.url);
    const original = product.images.find((img) => img.url === variantImage.url);
    return [
      { id: "variant", url: variantImage.url, altText: variantImage.altText, width: original?.width ?? 0, height: original?.height ?? 0 },
      ...rest,
    ];
  }, [product.images, variant?.image]);
  const mainImage = images[activeImage] ?? images[0];

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [added]);

  const relatedCollection =
    collection ||
    product.collections.find((c) => c.slug !== FEATURED_COLLECTION)?.slug ||
    FEATURED_COLLECTION;

  const { data: related = [], isPending } = useQuery({
    queryKey: ["collection-products", relatedCollection],
    queryFn: () => getProductsByCollection(relatedCollection),
    staleTime: getTimeFromMinutes(30),
  });
  const moreProducts = related.filter((p) => p.id !== product.id).slice(0, 4);

  const handleAdd = async () => {
    if (!variant) return;
    setAdding(true);
    setError("");
    try {
      await addToCart(variant.id, quantity);
      setQuantity(1);
      setAdded(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setAdding(false);
    }
  };

  const total = formatMoney({ amount: String(Number(price.amount) * quantity), currencyCode: price.currencyCode });

  return (
    <div className="w-full">
      <section className="kl-container pt-6 lg:pt-7 pb-14 lg:pb-20">
        <nav aria-label="Breadcrumb" className="text-sm text-muted flex flex-wrap gap-x-2">
          <Link to="/" className="hover:underline">
            Home
          </Link>
          <span aria-hidden>/</span>
          {category ? (
            <Link to="/products" search={{ productType: category.slug }} className="hover:underline">
              {category.label}
            </Link>
          ) : (
            <Link to="/products" search={{}} className="hover:underline">
              Shop all
            </Link>
          )}
          <span aria-hidden>/</span>
          <span className="text-near-black">{product.title}</span>
        </nav>

        <div className="mt-6 lg:mt-7 flex flex-col lg:flex-row gap-8 lg:gap-14">
          {/* Gallery: thumbnails below on mobile, beside on desktop */}
          <div className="w-full lg:w-[54%] flex flex-col-reverse lg:flex-row gap-3 lg:gap-4 shrink-0 lg:self-start">
            {images.length > 1 && (
              <div className="flex lg:flex-col gap-3 overflow-x-auto no-scrollbar shrink-0">
                {images.map((image, index) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-label={`Show image ${index + 1}`}
                    aria-pressed={index === activeImage}
                    className={`shrink-0 w-17 h-21 lg:w-21 lg:h-26 bg-product-bg border ${
                      index === activeImage ? "border-near-black" : "border-transparent"
                    }`}
                  >
                    <img
                      src={sizedImage(image.url, 200)}
                      alt=""
                      className={`w-full h-full mix-blend-multiply ${imageFit(image) === "contain" ? "object-contain" : "object-cover"}`}
                    />
                  </button>
                ))}
              </div>
            )}
            <div className="relative flex-1 aspect-4/5 bg-product-bg overflow-hidden">
              {mainImage && (
                <img
                  {...responsiveImage(mainImage.url, "(min-width: 1024px) 50vw, 100vw")}
                  alt={mainImage.altText || product.title}
                  className={`w-full h-full mix-blend-multiply ${imageFit(mainImage) === "contain" ? "object-contain" : "object-cover"}`}
                />
              )}
              {badge && (
                <span className="absolute top-4 left-4">
                  <BadgeLabel {...badge} />
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-6 w-full min-w-0">
            <div>
              {category && (
                <p className="text-xs tracking-[0.2em] uppercase text-gold-dark mb-2.5">{category.label}</p>
              )}
              <h1 className="font-dm-serif text-4xl lg:text-[46px] leading-[1.08] text-near-black">{product.title}</h1>
              <p className="text-2xl text-near-black mt-3.5">{formatMoney(price)}</p>
            </div>

            <VariantPicker
              product={product}
              selection={selection}
              onSelect={(next) => {
                setSelection(next);
                setActiveImage(0);
                setQuantity(1);
              }}
            />

            <div className="flex gap-3">
              <div className="h-14 border border-near-black flex items-center">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={adding || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-12 h-full grid place-content-center disabled:text-grey"
                >
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={adding || quantity >= maxQuantity}
                  onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                  className="w-12 h-full grid place-content-center disabled:text-grey"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={adding || !canAdd}
                className="flex-1 h-14 bg-primary text-near-black font-medium flex items-center justify-center gap-2 transition-colors hover:bg-near-black hover:text-off-white disabled:bg-input disabled:text-muted disabled:hover:bg-input"
              >
                {adding ? (
                  <Loader2 size={19} className="animate-spin" />
                ) : added ? (
                  <>
                    Added to cart <Check size={18} />
                  </>
                ) : !variant ? (
                  "Unavailable"
                ) : canAdd ? (
                  `Add to cart · ${total}`
                ) : (
                  "Sold out"
                )}
              </button>
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-600 -mt-3">
                {error}
              </p>
            )}

            <PromiseRow />

            <div className="border-t border-input">
              {product.description.trim() && (
                <Accordion title="Details" defaultOpen>
                  <p className="whitespace-pre-line">{product.description}</p>
                </Accordion>
              )}
              <Accordion title="Delivery & returns">
                <p>
                  See our{" "}
                  <Link to="/refund-policy" className="underline underline-offset-4">
                    refund policy
                  </Link>{" "}
                  for returns, or{" "}
                  <Link to="/contact" className="underline underline-offset-4">
                    contact us
                  </Link>{" "}
                  with any delivery questions.
                </p>
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      <section className="kl-container pb-20 lg:pb-28">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
          <h2 className="font-dm-serif text-3xl lg:text-[40px] text-near-black">You may also like</h2>
          <Link
            to="/products"
            search={{ productType: category?.slug }}
            className="text-near-black border-b border-near-black pb-0.5 hover:text-gold-dark hover:border-gold-dark"
          >
            {category ? `Shop all ${category.label.toLowerCase()}` : "Shop all"}
          </Link>
        </div>

        {isPending ? (
          <div className="w-full py-12 flex justify-center">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : moreProducts.length === 0 ? (
          <p className="text-muted">No other products in this collection yet.</p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-7 sm:gap-6">
            {moreProducts.map((p) => (
              <ProductCard key={p.id} product={p} collection={relatedCollection} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function ProductPage() {
  const product = route.useLoaderData();
  // Keyed by product so selections reset when moving between products.
  return <ProductView key={product.id} product={product} />;
}
