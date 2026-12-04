"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPkr } from "@/config/brand.config";
import { ComparisonMatrix } from "@/modules/catalog/compare.service";
import { readCompareList, writeCompareList } from "./CompareToggleButton";
import { CategoryVisual } from "./CategoryVisual";

export function ComparePageClient({
  initialMatrix,
  hasQueryIds,
}: {
  initialMatrix: ComparisonMatrix;
  hasQueryIds: boolean;
}) {
  const [matrix, setMatrix] = useState<ComparisonMatrix>(initialMatrix);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (hasQueryIds) return;
    const stored = readCompareList();
    if (stored.length === 0) return;

    setLoading(true);
    fetch(`/api/storefront/compare?ids=${stored.map((s) => encodeURIComponent(s.id)).join(",")}`)
      .then((r) => r.json())
      .then((data: ComparisonMatrix) => setMatrix(data))
      .finally(() => setLoading(false));
  }, [hasQueryIds]);

  function removeProduct(id: string) {
    const nextProducts = matrix.products.filter((p) => p.id !== id);
    writeCompareList(
      nextProducts.map((p) => ({ id: p.id, name: p.name, slug: p.slug }))
    );
    setMatrix((prev) => ({
      ...prev,
      products: nextProducts,
      rows: prev.rows.map((r) => ({
        ...r,
        values: prev.products
          .map((p, idx) => (p.id === id ? null : r.values[idx]))
          .filter((_, idx) => prev.products[idx].id !== id),
      })),
    }));
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-brand-ink-muted">
        Loading comparison table...
      </div>
    );
  }

  if (matrix.products.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-8">
          <h1 className="text-xl font-bold text-brand-ink">
            Compare Products Side-by-Side
          </h1>
          <p className="mt-2 text-sm text-brand-ink-muted">
            Select &ldquo;Compare Specs&rdquo; on up to 4 products to view their price, warranty, and technical specifications side-by-side.
          </p>
          <Link
            href="/products"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
          >
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-brand-ink sm:text-2xl">
            Side-by-Side Product Comparison
          </h1>
          <p className="text-xs text-brand-ink-muted">
            Highlighted rows indicate specification differences across selected gear.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            writeCompareList([]);
            setMatrix({ products: [], specKeys: [], rows: [] });
          }}
          className="text-xs font-semibold text-rose-600 hover:underline"
        >
          Clear All
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-border bg-brand-surface shadow-sm">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="w-44 bg-slate-50 p-4 align-top font-bold text-brand-ink">
                Specification
              </th>
              {matrix.products.map((p) => (
                <th key={p.id} className="min-w-[180px] p-4 align-top">
                  <div className="relative mb-3 aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                    <CategoryVisual
                      imageUrl={p.primaryImageUrl}
                      alt={p.name}
                      categorySlug={p.categorySlug}
                      brandName={p.brandName}
                    />
                  </div>
                  <Link
                    href={`/products/${p.slug}`}
                    className="line-clamp-2 text-sm font-bold text-brand-ink hover:text-brand-primary"
                  >
                    {p.name}
                  </Link>
                  <p className="mt-1 text-base font-extrabold text-brand-primary">
                    {formatPkr(p.sellingPricePkr)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeProduct(p.id)}
                    className="mt-2 text-[11px] font-medium text-slate-400 hover:text-rose-600"
                  >
                    Remove
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            <tr>
              <td className="bg-slate-50 px-4 py-3 font-semibold text-brand-ink">Brand</td>
              {matrix.products.map((p) => (
                <td key={p.id} className="px-4 py-3">{p.brandName}</td>
              ))}
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-3 font-semibold text-brand-ink">Condition</td>
              {matrix.products.map((p) => (
                <td key={p.id} className="px-4 py-3">{p.condition}</td>
              ))}
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-3 font-semibold text-brand-ink">Warranty</td>
              {matrix.products.map((p) => (
                <td key={p.id} className="px-4 py-3">{p.warrantySummary ?? "Seller Verified"}</td>
              ))}
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-3 font-semibold text-brand-ink">Delivery</td>
              {matrix.products.map((p) => (
                <td key={p.id} className="px-4 py-3">{p.deliveryEstimate}</td>
              ))}
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-3 font-semibold text-brand-ink">Availability</td>
              {matrix.products.map((p) => (
                <td key={p.id} className="px-4 py-3 font-medium">{p.availabilityLabel}</td>
              ))}
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-3 font-semibold text-brand-ink">Compatibility</td>
              {matrix.products.map((p) => (
                <td key={p.id} className="px-4 py-3 text-brand-ink-muted">
                  {p.compatibilityNotes ?? "—"}
                </td>
              ))}
            </tr>
            {matrix.rows.map((row) => (
              <tr
                key={row.specKey}
                className={row.hasDifference ? "bg-blue-50/40" : ""}
              >
                <td className="bg-slate-50 px-4 py-3 font-semibold text-brand-ink">
                  {row.specKey}
                </td>
                {row.values.map((val, idx) => (
                  <td key={matrix.products[idx]?.id ?? idx} className="px-4 py-3">
                    {val ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
