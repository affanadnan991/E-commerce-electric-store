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
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#131317]/90 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-3 py-2.5 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open categories menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#1b1b21] text-white hover:border-[#d926a9]/50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d926a9] text-sm font-extrabold text-white shadow-sm shadow-[#d926a9]/30">
                VG
              </span>
              <div className="leading-tight">
                <p className="text-sm font-bold tracking-tight text-white sm:text-base">
                  {brandConfig.name}
                </p>
                <p className="hidden text-[11px] text-gray-400 sm:block">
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
                className="min-h-[42px] w-full rounded-full border border-white/10 bg-[#1b1b21] pl-4 pr-11 text-sm text-white placeholder-gray-400 outline-none transition focus:border-[#d926a9] focus:ring-2 focus:ring-[#d926a9]/25"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {dropdownOpen && suggestions && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-[#1b1b21] shadow-2xl">
                {suggestions.didYouMean && (
                  <div className="border-b border-white/10 bg-[#d926a9]/10 px-4 py-2 text-xs text-gray-200">
                    Did you mean{" "}
                    <Link
                      href={`/products?q=${encodeURIComponent(suggestions.didYouMean)}`}
                      onClick={() => setDropdownOpen(false)}
                      className="font-semibold text-[#f472b6] underline"
                    >
                      {suggestions.didYouMean}
                    </Link>
                    ?
                  </div>
                )}

                {suggestions.categories.length > 0 && (
                  <div className="border-b border-white/10 px-3 py-2.5">
                    <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                      Categories
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {suggestions.categories.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/categories/${cat.slug}`}
                          onClick={() => setDropdownOpen(false)}
                          className="rounded-full border border-white/10 bg-[#25252e] px-3 py-1 text-xs font-medium text-gray-200 transition hover:border-[#d926a9]/50 hover:text-white"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {suggestions.products.length > 0 ? (
                  <ul className="divide-y divide-white/10">
                    {suggestions.products.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-white/5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">
                              {item.name}
                            </p>
                            <p className="text-xs text-gray-400">
                              {item.brand.name} · {item.category.name}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-[#f472b6]">
                            {formatPkr(item.sellingPricePkr)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-4 py-3 text-xs text-gray-400">
                    No direct matches found. Press Enter to view all products.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/orders/lookup"
              className="hidden min-h-[40px] items-center rounded-full px-3 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white md:inline-flex"
            >
              Track Order
            </Link>
            <Link
              href="/products"
              className="hidden min-h-[40px] items-center rounded-full px-3 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              All Gear
            </Link>
            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-white/15 bg-[#1b1b21] px-3.5 text-xs font-semibold text-white transition hover:border-[#d926a9]/60"
            >
              <ShoppingBag className="h-4 w-4 text-[#f472b6]" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#d926a9] px-1.5 text-[11px] font-bold text-white">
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
            className="min-h-[44px] w-full rounded-full border border-white/10 bg-[#1b1b21] pl-4 pr-11 text-sm text-white placeholder-gray-400 outline-none focus:border-[#d926a9]"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:text-white"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {/* Desktop Department Strip */}
        <nav
          aria-label="Product departments"
          className="mt-2.5 hidden items-center gap-1.5 overflow-x-auto border-t border-white/10 pt-2.5 lg:flex"
        >
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white"
            >
              {cat.name}
            </Link>
          ))}
          <Link
            href="/bundles"
            className="whitespace-nowrap rounded-full bg-[#d926a9]/15 px-3 py-1 text-xs font-semibold text-[#f472b6] ring-1 ring-[#d926a9]/40 transition hover:bg-[#d926a9]/25"
          >
            Creator Bundles
          </Link>
          <Link
            href="/compare"
            className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            Compare
          </Link>
          <Link
            href="/returns"
            className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            Returns
          </Link>
        </nav>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-white/10 bg-[#16161b] p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-base font-bold text-white">
                {brandConfig.name}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-1 overflow-y-auto">
              <Link
                href="/products"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                All Products
              </Link>
              <Link
                href="/bundles"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold text-[#f472b6] hover:bg-[#d926a9]/15"
              >
                Creator & Gaming Bundles
              </Link>
              <Link
                href="/compare"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-gray-200 hover:bg-white/10"
              >
                Compare Products
              </Link>
              <Link
                href="/returns"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-gray-200 hover:bg-white/10"
              >
                Returns & Warranty
              </Link>
              <p className="px-3 pt-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                Categories
              </p>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm text-gray-200 hover:bg-white/10"
                >
                  <span>{cat.name}</span>
                  <span className="text-xs text-gray-500">{cat.productCount}</span>
                </Link>
              ))}
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3">
              <Link
                href="/orders/lookup"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-full bg-[#d926a9] text-sm font-semibold text-white hover:bg-[#be1892]"
              >
                Track Your Order
              </Link>
              <Link
                href="/admin/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-full border border-white/15 text-sm font-medium text-gray-200 hover:bg-white/10"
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
