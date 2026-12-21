import { getRouteApi } from "@tanstack/react-router";
import { Minus, Plus, PoundSterling, Search, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import CollectionProducts from "~/components/collection-sections/Products";
import PageHeader from "~/components/PageHeader";
import Drawer from "~/components/ui/Drawer";
import DualRangeSlider from "~/components/ui/DualRangeSlider";
import TextField from "~/components/ui/TextField";
import { FEATURED_COLLECTION, SORT_LABELS, SORT_OPTIONS, type SortOption } from "~/lib/config";
import { useCollections, useStoreFilters } from "~/lib/queries";
import { debounce } from "~/lib/utils";
import { useMediaQuery } from "~/hooks/useMediaQuery";
import type { ProductsSearch } from "~/routes/products";

const route = getRouteApi("/products");

function splitList(value: string | undefined) {
  return value ? value.split(",").filter(Boolean) : [];
}

function FilterGroup(props: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const Icon = open ? Minus : Plus;

  return (
    <div className="px-6 space-y-4.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-near-black"
      >
        <span>{props.title}</span>
        <Icon size={14} />
      </button>
      {open && props.children}
    </div>
  );
}

function CheckboxList(props: {
  name: string;
  options: { label: string; value: string }[];
  selected: string[];
  onToggle: (value: string, checked: boolean) => void;
}) {
  if (props.options.length === 0) {
    return <p className="text-sm text-muted">None available.</p>;
  }

  return (
    <div className="space-y-4">
      {props.options.map((option) => {
        const id = `${props.name}-${option.value}`;
        return (
          <label key={option.value} htmlFor={id} className="flex items-center gap-x-3 cursor-pointer">
            <input
              type="checkbox"
              name={props.name}
              id={id}
              checked={props.selected.includes(option.value)}
              onChange={(e) => props.onToggle(option.value, e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <span className="text-sm">{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}

export default function Collections() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const collections = useCollections();
  const { categories, priceMax } = useStoreFilters();
  const [showFilters, setShowFilters] = useState(false);
  // Desktop shows filters in a sidebar, mobile in a drawer; only one is rendered.
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  // The URL is the source of truth; these are derived from it.
  const selectedCategories = splitList(search.productType).filter((slug) =>
    categories.some((c) => c.slug === slug),
  );
  const selectedCollections = splitList(search.collections);
  const sortBy: SortOption = search.sortBy ?? "newest";
  const urlPrice = useMemo(() => {
    const [min, max] = splitList(search.priceRange).map(Number);
    return {
      min: Math.max(0, Math.min(min ?? 0, priceMax)),
      max: Math.min(priceMax, max ?? priceMax),
    };
  }, [search.priceRange, priceMax]);

  const updateSearch = useCallback(
    (patch: Partial<ProductsSearch>) =>
      navigate({
        search: (prev) => ({ ...prev, ...patch, page: undefined }),
        replace: true,
        resetScroll: false,
      }),
    [navigate],
  );

  // Price and text inputs update locally at once and reach the URL after a pause.
  // When the URL changes from outside (back button, "Clear filters"), the
  // inputs follow it. Adjusting state during render avoids an extra effect pass.
  const [price, setPrice] = useState(urlPrice);
  const [text, setText] = useState(search.q ?? "");
  const [synced, setSynced] = useState({ urlPrice, q: search.q });
  if (synced.urlPrice !== urlPrice || synced.q !== search.q) {
    setSynced({ urlPrice, q: search.q });
    if (synced.urlPrice !== urlPrice) setPrice(urlPrice);
    if (synced.q !== search.q) setText(search.q ?? "");
  }

  const commitPrice = useMemo(
    () =>
      debounce((range: { min: number; max: number }) => {
        const isFullRange = range.min <= 0 && range.max >= priceMax;
        updateSearch({ priceRange: isFullRange ? undefined : `${range.min},${range.max}` });
      }, 500),
    [updateSearch, priceMax],
  );
  const commitText = useMemo(
    () => debounce((value: string) => updateSearch({ q: value.trim() || undefined }), 400),
    [updateSearch],
  );

  const changePrice = (range: { min: number; max: number }) => {
    setPrice(range);
    commitPrice(range);
  };

  const changePriceField = (value: string, type: "min" | "max") => {
    const number = Number(value);
    if (Number.isNaN(number)) return;
    const clamped = Math.max(0, Math.min(priceMax, number));
    changePrice({ ...price, [type]: clamped });
  };

  const toggle = (list: string[], value: string, checked: boolean) => {
    const next = checked ? [...new Set([...list, value])] : list.filter((v) => v !== value);
    return next.length > 0 ? next.join(",") : undefined;
  };

  const activeFilterCount =
    selectedCategories.length +
    selectedCollections.length +
    (search.priceRange ? 1 : 0) +
    (search.q ? 1 : 0);

  const filterPanel = (
    <div className="space-y-7 pb-8">
      <div className="h-20 lg:h-25 border-b border-grey px-6 flex items-center justify-between">
        <p className="text-2xl text-near-black font-dm-serif">Filters</p>
        <div className="flex items-center gap-4">
          <button
            type="button"
            className="text-primary disabled:text-muted"
            disabled={activeFilterCount === 0}
            onClick={() =>
              navigate({ search: { sortBy: search.sortBy }, replace: true, resetScroll: false })
            }
          >
            Clear filters
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(false)}
            aria-label="Close filters"
            className="lg:hidden"
          >
            <X size={22} />
          </button>
        </div>
      </div>

      <div className="px-6">
        <TextField
          label="Search"
          icon={Search}
          name="search"
          id="search"
          type="search"
          placeholder="Search the collection"
          value={text}
          onChange={(value) => {
            setText(value);
            commitText(value);
          }}
        />
      </div>

      <div className="border-b border-grey pb-7 space-y-7">
        <FilterGroup title="Products">
          <CheckboxList
            name="products-filter"
            options={categories.map((c) => ({ label: c.label, value: c.slug }))}
            selected={selectedCategories}
            onToggle={(value, checked) =>
              updateSearch({ productType: toggle(selectedCategories, value, checked) })
            }
          />
        </FilterGroup>
        <FilterGroup title="Collections">
          <CheckboxList
            name="collections-filter"
            options={collections
              .filter((c) => c.slug !== FEATURED_COLLECTION)
              .map((c) => ({ label: c.title, value: c.slug }))}
            selected={selectedCollections}
            onToggle={(value, checked) =>
              updateSearch({ collections: toggle(selectedCollections, value, checked) })
            }
          />
        </FilterGroup>
      </div>

      <FilterGroup title="Price">
        <div className="w-full flex flex-col gap-y-5">
          <DualRangeSlider
            min={0}
            max={priceMax}
            initialMin={price.min}
            initialMax={price.max}
            onChange={changePrice}
          />
          <div className="w-full grid grid-cols-2 gap-3">
            <TextField
              icon={PoundSterling}
              iconProps={{ size: 13 }}
              id="min-price"
              name="price_range_min"
              label="Min"
              value={price.min}
              className="py-1 gap-x-px"
              onChange={(value) => changePriceField(value, "min")}
            />
            <TextField
              icon={PoundSterling}
              iconProps={{ size: 13 }}
              id="max-price"
              name="price_range_max"
              label="Max"
              value={price.max}
              className="py-1 gap-x-px"
              onChange={(value) => changePriceField(value, "max")}
            />
          </div>
        </div>
      </FilterGroup>
    </div>
  );

  return (
    <div className="w-full bg-background">
      <PageHeader
        eyebrow="Shop"
        title={
          selectedCategories.length === 1
            ? (categories.find((c) => c.slug === selectedCategories[0])?.label ?? "Shop all")
            : "Shop all"
        }
      />

      <section className="flex border-t border-grey">
        {isDesktop ? (
          <aside className="w-[22%] shrink-0 border-r border-grey">{filterPanel}</aside>
        ) : (
          <Drawer
            open={showFilters}
            onClose={() => setShowFilters(false)}
            side="left"
            label="Filters"
            widthClassName="w-[90%] max-w-sm"
          >
            <div className="h-full overflow-y-auto">{filterPanel}</div>
          </Drawer>
        )}

        <div className="w-full min-w-0">
          <div className="min-h-20 lg:h-25 border-b border-grey px-5 md:px-10 py-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              className="lg:hidden flex items-center gap-2 text-sm text-near-black border border-input px-3 py-2"
            >
              <SlidersHorizontal size={16} />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </button>
            <p className="hidden lg:block text-sm text-muted">
              {search.q ? `Results for "${search.q}"` : "All collections"}
            </p>

            <label className="flex items-center gap-x-2.5 text-sm">
              <span className="text-muted shrink-0">Sort by</span>
              <select
                value={sortBy}
                onChange={(e) =>
                  updateSearch({
                    sortBy: e.target.value === "newest" ? undefined : (e.target.value as SortOption),
                  })
                }
                className="bg-transparent text-near-black outline-none cursor-pointer"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {SORT_LABELS[option]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <CollectionProducts
            categoryIds={categories
              .filter((c) => selectedCategories.includes(c.slug))
              .map((c) => c.id)}
            collections={selectedCollections}
            price={search.priceRange ? urlPrice : undefined}
            text={search.q}
            sortBy={sortBy}
            page={search.page ?? 1}
            onPageChange={(page) =>
              navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })
            }
          />
        </div>
      </section>
    </div>
  );
}
