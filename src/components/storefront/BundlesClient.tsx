"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Layers, ShoppingBag } from "lucide-react";
import { formatPkr } from "@/config/brand.config";

interface BundleDTO {
  id: string;
  name: string;
  slug: string;
  useCase: string;
  description: string;
  bundlePricePkr: number;
  regularTotalPkr: number;
  savingsPkr: number;
  allItemsPurchasable: boolean;
  items: Array<{
    variantId: string;
    productName: string;
    productSlug: string;
    variantTitle: string;
    quantity: number;
    unitPricePkr: number;
    canPurchase: boolean;
  }>;
}

export function BundlesClient({ bundles }: { bundles: BundleDTO[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function addBundle(bundleId: string) {
    setBusyId(bundleId);
    setError(null);
    try {
      const res = await fetch("/api/storefront/bundles/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bundleId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        cart?: { totalQuantity: number };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not add bundle.");
        return;
      }
      window.dispatchEvent(
        new CustomEvent("vg-cart-updated", {
          detail: { count: data.cart?.totalQuantity ?? 1 },
        })
      );
      router.push("/cart");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-brand-primary">
          <Layers className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Curated Setup Bundles
          </span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-brand-ink">
          Creator & Gaming Setup Bundles
        </h1>
        <p className="mt-1 text-sm text-brand-ink-muted">
          Pre-matched, compatible gear bundles — use code{" "}
          <span className="font-mono font-semibold text-brand-primary">CREATOR10</span>{" "}
          at checkout for extra savings.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {bundles.map((b) => (
          <div
            key={b.id}
            className="flex flex-col justify-between rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#d926a9]/15 px-3 py-0.5 text-[11px] font-bold text-[#f472b6] ring-1 ring-[#d926a9]/35">
                  {b.useCase}
                </span>
                {b.savingsPkr > 0 && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    Save {formatPkr(b.savingsPkr)}
                  </span>
                )}
              </div>

              <h2 className="mt-3 text-lg font-bold text-brand-ink">{b.name}</h2>
              <p className="mt-1 text-xs leading-relaxed text-brand-ink-muted">
                {b.description}
              </p>

              <ul className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10 bg-[#131317]">
                {b.items.map((item) => (
                  <li
                    key={item.variantId}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                  >
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="font-medium text-brand-ink hover:text-brand-primary"
                    >
                      {item.quantity}× {item.productName} ({item.variantTitle})
                    </Link>
                    <span className="shrink-0 font-semibold text-brand-ink-muted">
                      {formatPkr(item.unitPricePkr)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div>
                <p className="text-xs text-brand-ink-muted">Bundle Target Value</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-extrabold text-brand-ink">
                    {formatPkr(b.bundlePricePkr)}
                  </span>
                  {b.regularTotalPkr > b.bundlePricePkr && (
                    <span className="text-xs text-slate-400 line-through">
                      {formatPkr(b.regularTotalPkr)}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={!b.allItemsPurchasable || busyId === b.id}
                onClick={() => addBundle(b.id)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover disabled:bg-slate-300"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  {!b.allItemsPurchasable
                    ? "Item Out of Stock"
                    : busyId === b.id
                      ? "Adding..."
                      : "Add Bundle to Cart"}
                </span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
