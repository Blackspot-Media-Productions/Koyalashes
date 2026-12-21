import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import Button from "~/components/Button";
import PageHero from "~/components/PageHero";
import ProductCard from "~/components/ProductCard";
import { FEATURED_COLLECTION } from "~/lib/config";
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
    <div className="flex flex-col gap-5 mt-2">
      {options.map((option) => (
        <fieldset key={option.name} className="flex flex-col gap-y-3">
          <legend className="text-sm text-near-black mb-3">
            {option.name}: <span className="text-muted">{optionLabel(option.name, selection[option.name] ?? "")}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {option.values.map((value) => {
              const selected = selection[option.name] === value;
              const available = product.variants.some(
                (v) => v.availableForSale && matches(v, { ...selection, [option.name]: value }),
              );
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => choose(option.name, value)}
                  className={`min-w-14 px-4 py-2.5 border text-sm transition-colors ${
                    selected
                      ? "border-primary bg-primary/10 text-near-black"
                      : "border-input bg-off-white text-near-black hover:border-primary"
                  } ${available ? "" : "text-muted line-through"}`}
                >
                  {optionLabel(option.name, value)}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function ProductView({ product }: { product: Product }) {
  const { collection } = route.useSearch();
  const { categories } = useStoreFilters();
  const category = categoryOfProduct(categories, product);

  const initialVariant = product.variants.find((v) => v.availableForSale) ?? product.variants[0];
  const [selection, setSelection] = useState(() =>
    toSelection(initialVariant?.selectedOptions ?? []),
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const variant = useMemo(
    () => product.variants.find((v) => matches(v, selection)),
    [product.variants, selection],
  );
  const maxQuantity =
    variant?.quantityAvailable && variant.quantityAvailable > 0 ? variant.quantityAvailable : 99;
  const canAdd = Boolean(variant?.availableForSale);

  // A variant with its own photo shows that photo first.
  const images = useMemo(() => {
    const variantImage = variant?.image;
    if (!variantImage) return product.images;
    const rest = product.images.filter((img) => img.url !== variantImage.url);
    return [{ id: "variant", url: variantImage.url, altText: variantImage.altText, width: 0, height: 0 }, ...rest];
  }, [product.images, variant?.image]);
  const mainImage = images[activeImage] ?? images[0];

  const relatedCollection =
    collection ||
    product.collections.find((c) => c.slug !== FEATURED_COLLECTION)?.slug ||
    FEATURED_COLLECTION;

  const { data: related = [], isPending } = useQuery({
    queryKey: ["collection-products", relatedCollection],
    queryFn: () => getProductsByCollection(relatedCollection),
    staleTime: getTimeFromMinutes(30),
  });
  const moreProducts = related.filter((p) => p.id !== product.id).slice(0, 3);

  const handleAdd = async () => {
    if (!variant) return;
    setAdding(true);
    setMessage(null);
    try {
      await addToCart(variant.id, quantity);
      setQuantity(1);
      setMessage({ type: "success", text: "Added to your cart." });
    } catch (e) {
      setMessage({ type: "error", text: errorMessage(e) });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="w-full">
      <PageHero className="h-28 sm:h-36 lg:h-40" />

      <section className="pt-6 lg:pt-7 pb-12 lg:pb-16 bg-off-white">
        <div className="kl-container">
          <nav aria-label="Breadcrumb" className="text-sm text-muted flex flex-wrap gap-x-2">
            <Link to="/products" search={{}} className="hover:underline">
              All products
            </Link>
            {category && (
              <>
                <span>/</span>
                <Link
                  to="/products"
                  search={{ productType: category.slug }}
                  className="hover:underline"
                >
                  {category.label}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-near-black">{product.title}</span>
          </nav>

          <div className="mt-6 lg:mt-7 flex flex-col lg:flex-row gap-8 lg:gap-x-[7.4%]">
            {/* Gallery: thumbnails below on mobile, beside on desktop */}
            <div className="w-full lg:w-[53%] flex flex-col-reverse lg:flex-row gap-4 shrink-0">
              {images.length > 1 && (
                <div className="flex lg:flex-col gap-3 lg:gap-5 overflow-x-auto no-scrollbar">
                  {images.map((image, index) => (
                    <button
                      key={image.id}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`Show image ${index + 1}`}
                      className={`shrink-0 border-2 ${
                        index === activeImage ? "border-primary" : "border-transparent"
                      }`}
                    >
                      <img
                        src={image.url}
                        alt=""
                        className="w-16 h-20 lg:w-18 lg:h-22.5 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
              {mainImage && (
                <img
                  src={mainImage.url}
                  alt={mainImage.altText || product.title}
                  className="w-full aspect-4/5 lg:aspect-auto lg:h-190 object-cover bg-product-bg"
                />
              )}
            </div>

            <div className="flex flex-col gap-y-4.5 w-full">
              {category && (
                <p className="uppercase text-muted text-sm">koyalashes&nbsp;/&nbsp;{category.label}</p>
              )}
              <h1 className="font-dm-serif text-3xl sm:text-4xl lg:text-5xl text-near-black">
                {product.title}
              </h1>
              <p className="text-lg text-near-black">
                {formatMoney(variant?.price ?? product.priceRange.minVariantPrice)}
              </p>
              <p className="text-muted text-base lg:text-lg whitespace-pre-line">
                {product.description || "No description for this product."}
              </p>

              <VariantPicker
                product={product}
                selection={selection}
                onSelect={(next) => {
                  setSelection(next);
                  setActiveImage(0);
                  setQuantity(1);
                }}
              />

              <div className="flex flex-col sm:flex-row gap-4 sm:gap-x-8 mt-2.5">
                <div className="w-full sm:w-[27%] px-3 h-13 border border-input flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={adding || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-2 disabled:text-grey"
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={adding || quantity >= maxQuantity}
                    onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                    className="px-2 disabled:text-grey"
                  >
                    +
                  </button>
                </div>

                <Button
                  action={handleAdd}
                  disabled={adding || !canAdd}
                  className="w-full sm:w-3/4"
                >
                  {adding ? (
                    <Loader2 size={19} className="animate-spin" />
                  ) : !variant ? (
                    "Unavailable"
                  ) : canAdd ? (
                    "Add to cart"
                  ) : (
                    "Sold out"
                  )}
                </Button>
              </div>

              {message && (
                <p
                  role="status"
                  className={`text-sm ${message.type === "error" ? "text-red-600" : "text-near-black"}`}
                >
                  {message.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="w-full">
        <div className="kl-container pt-12 lg:pt-14 pb-16 lg:pb-20 flex flex-col gap-y-8">
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-3xl lg:text-4xl font-dm-serif text-near-black">
              More from the collection
            </h2>
            <Link
              to="/products"
              search={{
                productType: category?.slug,
                collections: relatedCollection === FEATURED_COLLECTION ? undefined : relatedCollection,
              }}
              className="text-primary text-sm"
            >
              Explore all collections
            </Link>
          </div>

          {isPending ? (
            <div className="w-full py-12 flex justify-center">
              <Loader2 size={32} className="animate-spin text-primary" />
            </div>
          ) : moreProducts.length === 0 ? (
            <p className="text-muted">No other products in this collection yet.</p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {moreProducts.map((p) => (
                <ProductCard key={p.id} product={p} collection={relatedCollection} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function ProductPage() {
  const product = route.useLoaderData();
  // Keyed by product so selections reset when moving between products.
  return <ProductView key={product.id} product={product} />;
}
