"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { formatPkr } from "@/config/brand.config";
import {
  CategorySummaryDTO,
  ProductCardDTO,
  ProductFilterFacets,
  ProductSortOption,
} from "@/modules/catalog/catalog.types";
import { ProductCard } from "./ProductCard";

interface ProductsFilterShellProps {
  title: string;
  subtitle?: string;
  products: ProductCardDTO[];
  facets: ProductFilterFacets;
  didYouMean: string | null;
  categories: CategorySummaryDTO[];
  lockedCategorySlug?: string;
  activeFilters: {
    q?: string;
    categorySlug?: string;
    brandSlug?: string;
    useCase?: string;
    minPrice?: number;
    maxPrice?: number;
    inStockOnly?: boolean;
    sort: ProductSortOption;
    specFilters: Record<string, string>;
  };
}

const USE_CASES = [
  { key: "GAMING", label: "Gaming" },
  { key: "YOUTUBE", label: "YouTube" },
  { key: "PODCAST", label: "Podcast" },
  { key: "STREAMING", label: "Streaming" },
  { key: "EVERYDAY", label: "Everyday Tech" },
];

export function ProductsFilterShell({
  title,
  subtitle,
  products,
  facets,
  didYouMean,
  categories,
  lockedCategorySlug,
  activeFilters,
}: ProductsFilterShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const currentParams = useSearchParams();
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const [minPriceInput, setMinPriceInput] = useState(
    activeFilters.minPrice ? String(activeFilters.minPrice) : ""
  );
  const [maxPriceInput, setMaxPriceInput] = useState(
    activeFilters.maxPrice ? String(activeFilters.maxPrice) : ""
  );

  function updateQuery(updates: Record<string, string | null>) {
    const next = new URLSearchParams(currentParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function clearAllFilters() {
    setMinPriceInput("");
    setMaxPriceInput("");
    if (activeFilters.q) {
      router.push(`${pathname}?q=${encodeURIComponent(activeFilters.q)}`);
    } else {
      router.push(pathname);
    }
    setMobileSheetOpen(false);
  }

  function applyPriceFilter() {
    updateQuery({
      minPrice: minPriceInput.trim() || null,
      maxPrice: maxPriceInput.trim() || null,
    });
    setMobileSheetOpen(false);
  }

  const activeFilterCount =
    (activeFilters.brandSlug ? 1 : 0) +
    (!lockedCategorySlug && activeFilters.categorySlug ? 1 : 0) +
    (activeFilters.useCase ? 1 : 0) +
    (activeFilters.inStockOnly ? 1 : 0) +
    (activeFilters.minPrice || activeFilters.maxPrice ? 1 : 0) +
    Object.keys(activeFilters.specFilters).length;

  const filterBody = (
    <div className="space-y-5">
      {/* Availability */}
      <div>
        <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#131317] px-3 text-sm font-medium text-white">
          <span>In Stock / Orderable Only</span>
          <input
            type="checkbox"
            checked={Boolean(activeFilters.inStockOnly)}
            onChange={(e) =>
              updateQuery({ inStock: e.target.checked ? "1" : null })
            }
            className="h-4 w-4 accent-[#d926a9]"
          />
        </label>
      </div>

      {/* Category facet (when not on a locked category page) */}
      {!lockedCategorySlug && facets.categories.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Category
          </p>
          <div className="space-y-1">
            {facets.categories.map((cat) => {
              const selected = activeFilters.categorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    updateQuery({ category: selected ? null : cat.slug });
                    setMobileSheetOpen(false);
                  }}
                  className={`flex min-h-[38px] w-full items-center justify-between rounded-lg px-2.5 text-left text-sm transition ${
                    selected
                      ? "bg-[#d926a9]/15 font-semibold text-[#f472b6]"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="text-xs text-slate-400">{cat.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Brands */}
      {facets.brands.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Brand
          </p>
          <div className="space-y-1">
            {facets.brands.map((brand) => {
              const selected = activeFilters.brandSlug === brand.slug;
              return (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => {
                    updateQuery({ brand: selected ? null : brand.slug });
                    setMobileSheetOpen(false);
                  }}
                  className={`flex min-h-[38px] w-full items-center justify-between rounded-lg px-2.5 text-left text-sm transition ${
                    selected
                      ? "bg-[#d926a9]/15 font-semibold text-[#f472b6]"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span>{brand.name}</span>
                  <span className="text-xs text-slate-400">{brand.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Creator & Buyer Use-Cases */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Use Case
        </p>
        <div className="flex flex-wrap gap-1.5">
          {USE_CASES.map((u) => {
            const selected = activeFilters.useCase?.toUpperCase() === u.key;
            return (
              <button
                key={u.key}
                type="button"
                onClick={() => {
                  updateQuery({ useCase: selected ? null : u.key });
                  setMobileSheetOpen(false);
                }}
                className={`min-h-[36px] rounded-full border px-3 text-xs font-medium transition ${
                  selected
                    ? "border-[#d926a9] bg-[#d926a9]/15 text-[#f472b6]"
                    : "border-white/10 bg-[#131317] text-gray-300 hover:border-white/25 hover:text-white"
                }`}
              >
                {u.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Price Range (PKR)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="numeric"
            placeholder={
              facets.minAvailablePricePkr
                ? String(facets.minAvailablePricePkr)
                : "Min"
            }
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            className="min-h-[40px] w-full rounded-lg border border-white/10 bg-[#131317] px-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9]"
          />
          <input
            type="number"
            inputMode="numeric"
            placeholder={
              facets.maxAvailablePricePkr
                ? String(facets.maxAvailablePricePkr)
                : "Max"
            }
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            className="min-h-[40px] w-full rounded-lg border border-white/10 bg-[#131317] px-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9]"
          />
        </div>
        <button
          type="button"
          onClick={applyPriceFilter}
          className="mt-2 min-h-[38px] w-full rounded-full bg-[#d926a9] px-3 text-xs font-semibold text-white transition hover:bg-[#be1892]"
        >
          Apply Price
        </button>
      </div>

      {/* Dynamic Technical Spec Facets */}
      {facets.specs.map((spec) => (
        <div key={spec.specKey}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {spec.specKey}
          </p>
          <div className="space-y-1">
            {spec.values.map((v) => {
              const paramKey = `spec_${spec.specKey}`;
              const selected = activeFilters.specFilters[spec.specKey] === v.value;
              return (
                <button
                  key={v.value}
                  type="button"
                  onClick={() => {
                    updateQuery({ [paramKey]: selected ? null : v.value });
                    setMobileSheetOpen(false);
                  }}
                  className={`flex min-h-[36px] w-full items-center justify-between rounded-lg px-2.5 text-left text-xs transition ${
                    selected
                      ? "bg-[#d926a9]/15 font-semibold text-[#f472b6]"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="truncate pr-2">{v.value}</span>
                  <span className="text-slate-400">{v.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-brand-border pb-4">
        <div>
          <h1 className="text-xl font-bold text-brand-ink sm:text-2xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-brand-ink-muted">{subtitle}</p>
          )}
          <p className="mt-1 text-xs text-brand-ink-muted">
            {products.length} {products.length === 1 ? "product" : "products"} found
          </p>
        </div>

        {/* Desktop Sort + Clear */}
        <div className="hidden items-center gap-3 lg:flex">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              Clear all filters ({activeFilterCount})
            </button>
          )}
          <select
            aria-label="Sort products"
            value={activeFilters.sort}
            onChange={(e) => updateQuery({ sort: e.target.value })}
            className="min-h-[40px] rounded-full border border-white/10 bg-[#1b1b21] px-4 text-sm text-white outline-none focus:border-[#d926a9]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest First</option>
          </select>
        </div>
      </div>

      {/* Mobile Sticky Filter & Sort Controls */}
      <div className="mt-4 flex items-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-[#1b1b21] px-3 text-sm font-semibold text-white"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#f472b6]" />
          <span>
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </span>
        </button>

        <select
          aria-label="Sort products mobile"
          value={activeFilters.sort}
          onChange={(e) => updateQuery({ sort: e.target.value })}
          className="min-h-[44px] flex-1 rounded-full border border-white/15 bg-[#1b1b21] px-3 text-sm text-white"
        >
          <option value="featured">Featured</option>
          <option value="price_asc">Price: Low–High</option>
          <option value="price_desc">Price: High–Low</option>
          <option value="newest">Newest</option>
        </select>
      </div>

      {didYouMean && (
        <div className="mt-4 rounded-xl border border-[#d926a9]/40 bg-[#d926a9]/10 px-4 py-3 text-sm text-white">
          Did you mean{" "}
          <button
            type="button"
            onClick={() => updateQuery({ q: didYouMean })}
            className="font-semibold text-[#f472b6] underline"
          >
            {didYouMean}
          </button>
          ?
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Desktop Sidebar */}
        <aside className="hidden rounded-2xl border border-brand-border bg-brand-surface p-4 lg:block lg:self-start">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-bold text-brand-ink">Filters</h2>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Clear All
              </button>
            )}
          </div>
          {filterBody}
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-brand-border bg-brand-surface p-6 text-center sm:p-10">
              <p className="text-base font-semibold text-brand-ink">
                No matching products found
              </p>
              <p className="mt-1 text-sm text-brand-ink-muted">
                {activeFilters.q
                  ? `We couldn't find results matching "${activeFilters.q}" with the selected filters.`
                  : "Try adjusting or clearing your active filters."}
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="min-h-[42px] rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white"
                  >
                    Clear All Filters
                  </button>
                )}
                <Link
                  href="/products"
                  className="inline-flex min-h-[42px] items-center rounded-xl border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-slate-50 hover:text-slate-800"
                >
                  Browse All Gear
                </Link>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Popular Categories
                </p>
                <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.slug}`}
                      className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-900 hover:bg-blue-50 hover:text-brand-primary"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      {mobileSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileSheetOpen(false)}
          />
          <div className="relative z-10 flex max-h-[85vh] w-full flex-col rounded-t-2xl border-t border-white/10 bg-[#16161b] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
              <h2 className="text-base font-bold text-white">
                Filter Products
              </h2>
              <div className="flex items-center gap-3">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-[#f472b6]"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Close filters"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">{filterBody}</div>

            <div className="border-t border-white/10 p-4">
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="min-h-[46px] w-full rounded-full bg-[#d926a9] text-sm font-semibold text-white hover:bg-[#be1892]"
              >
                Show {products.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
