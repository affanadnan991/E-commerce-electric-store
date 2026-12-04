"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { brandConfig, formatPkr } from "@/config/brand.config";
import { CategorySummaryDTO, ProductCardDTO } from "@/modules/catalog/catalog.types";

interface StoreHeaderProps {
  categories: CategorySummaryDTO[];
}

interface AutocompleteResponse {
  products: ProductCardDTO[];
  categories: Array<{ id: string; name: string; slug: string }>;
  didYouMean: string | null;
}

export function StoreHeader({ categories }: StoreHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AutocompleteResponse | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    async function loadCartCount() {
      try {
        const res = await fetch("/api/storefront/cart", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          cart?: { totalQuantity: number };
        };
        if (mounted) {
          setCartCount(data.cart?.totalQuantity ?? 0);
        }
      } catch {
        // Keep current count on transient network error
      }
    }
    void loadCartCount();

    const handleCartUpdated = (e: Event) => {
      const custom = e as CustomEvent<{ count?: number }>;
      if (typeof custom.detail?.count === "number") {
        setCartCount(custom.detail.count);
      } else {
        void loadCartCount();
      }
    };
    window.addEventListener("vg-cart-updated", handleCartUpdated);
    return () => {
      mounted = false;
      window.removeEventListener("vg-cart-updated", handleCartUpdated);
    };
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/storefront/search?q=${encodeURIComponent(trimmed)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as AutocompleteResponse;
        setSuggestions(data);
        setDropdownOpen(true);
      } catch {
        // Silent autocomplete failure; user can still submit form
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    setDropdownOpen(false);
    if (!trimmed) {
      router.push("/products");
      return;
    }
    router.push(`/products?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-brand-border bg-brand-surface/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-3 py-2.5 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open categories menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-border text-brand-ink hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="flex items-center gap-2">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-sm font-bold text-white">
                VG
              </span>
              <div className="leading-tight">
                <p className="text-sm font-bold text-brand-ink sm:text-base">
                  {brandConfig.name}
                </p>
                <p className="hidden text-[11px] text-brand-ink-muted sm:block">
                  Gaming & Tech Gear PK
                </p>
              </div>
            </Link>
          </div>

          {/* Desktop Search */}
          <div ref={searchBoxRef} className="relative hidden flex-1 max-w-xl lg:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => suggestions && setDropdownOpen(true)}
                placeholder="Search mice, mics, keyboards, monitors..."
                aria-label="Search products"
                className="min-h-[42px] w-full rounded-xl border border-brand-border bg-brand-surface-muted pl-4 pr-11 text-sm text-brand-ink outline-none transition focus:border-brand-primary focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-brand-ink-muted hover:bg-slate-200/60 hover:text-brand-ink"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {dropdownOpen && suggestions && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-2xl border border-brand-border bg-white shadow-xl">
                {suggestions.didYouMean && (
                  <div className="border-b border-slate-100 bg-blue-50/70 px-4 py-2 text-xs text-brand-ink">
                    Did you mean{" "}
                    <Link
                      href={`/products?q=${encodeURIComponent(suggestions.didYouMean)}`}
                      onClick={() => setDropdownOpen(false)}
                      className="font-semibold text-brand-primary underline"
                    >
                      {suggestions.didYouMean}
                    </Link>
                    ?
                  </div>
                )}

                {suggestions.categories.length > 0 && (
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Categories
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {suggestions.categories.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/categories/${cat.slug}`}
                          onClick={() => setDropdownOpen(false)}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-brand-ink hover:bg-blue-50 hover:text-brand-primary"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {suggestions.products.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {suggestions.products.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-brand-ink">
                              {item.name}
                            </p>
                            <p className="text-xs text-brand-ink-muted">
                              {item.brand.name} · {item.category.name}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-brand-primary">
                            {formatPkr(item.sellingPricePkr)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-4 py-3 text-xs text-brand-ink-muted">
                    No direct matches found. Press Enter to view all products.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/orders/lookup"
              className="hidden min-h-[40px] items-center rounded-lg px-3 text-sm font-medium text-brand-ink hover:bg-slate-100 md:inline-flex"
            >
              Track Order
            </Link>
            <Link
              href="/products"
              className="hidden min-h-[40px] items-center rounded-lg px-3 text-sm font-medium text-brand-ink hover:bg-slate-100 sm:inline-flex"
            >
              All Gear
            </Link>
            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-sm font-semibold text-brand-ink transition hover:bg-slate-50"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-primary px-1.5 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>

        {/* Mobile Prominent Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative mt-2.5 lg:hidden">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search keyboards, mics, mice..."
            aria-label="Search products on mobile"
            className="min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-surface-muted pl-4 pr-11 text-sm text-brand-ink outline-none focus:border-brand-primary focus:bg-white"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-brand-ink-muted"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {/* Desktop Department Strip */}
        <nav
          aria-label="Product departments"
          className="mt-2.5 hidden items-center gap-2 overflow-x-auto border-t border-slate-100 pt-2.5 lg:flex"
        >
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-brand-ink-muted transition hover:bg-slate-100 hover:text-brand-ink"
            >
              {cat.name}
            </Link>
          ))}
          <Link
            href="/bundles"
            className="whitespace-nowrap rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-brand-primary hover:bg-blue-100"
          >
            Creator Bundles
          </Link>
          <Link
            href="/compare"
            className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-brand-ink-muted transition hover:bg-slate-100 hover:text-brand-ink"
          >
            Compare
          </Link>
          <Link
            href="/returns"
            className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-brand-ink-muted transition hover:bg-slate-100 hover:text-brand-ink"
          >
            Returns
          </Link>
        </nav>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <span className="text-base font-bold text-brand-ink">
                {brandConfig.name}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-brand-ink-muted hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-1 overflow-y-auto">
              <Link
                href="/products"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold text-brand-ink hover:bg-slate-100"
              >
                All Products
              </Link>
              <Link
                href="/bundles"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold text-brand-primary hover:bg-blue-50"
              >
                Creator & Gaming Bundles
              </Link>
              <Link
                href="/compare"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-brand-ink hover:bg-slate-100"
              >
                Compare Products
              </Link>
              <Link
                href="/returns"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-brand-ink hover:bg-slate-100"
              >
                Returns & Warranty
              </Link>
              <p className="px-3 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Categories
              </p>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm text-brand-ink hover:bg-slate-100"
                >
                  <span>{cat.name}</span>
                  <span className="text-xs text-slate-400">{cat.productCount}</span>
                </Link>
              ))}
            </div>

            <div className="border-t border-brand-border pt-3 space-y-2">
              <Link
                href="/orders/lookup"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-brand-ink hover:bg-slate-200"
              >
                Track Your Order
              </Link>
              <Link
                href="/admin/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-xl border border-brand-border text-sm font-medium text-brand-ink hover:bg-slate-50"
              >
                Staff Admin Portal
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
