"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPkr } from "@/config/brand.config";

interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  maxDiscountPkr: number | null;
  minOrderSubtotalPkr: number;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
}

interface BundleRow {
  id: string;
  name: string;
  slug: string;
  useCase: string;
  bundlePricePkr: number;
  items: Array<{
    quantity: number;
    variant: { sku: string; product: { name: string } };
  }>;
}

export function AdminMarketingClient({
  coupons,
  bundles,
  variants,
}: {
  coupons: CouponRow[];
  bundles: BundleRow[];
  variants: Array<{ id: string; sku: string; title: string; product: { name: string } }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Coupon form
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_PKR">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minSubtotal, setMinSubtotal] = useState("5000");

  // Bundle form
  const [bundleName, setBundleName] = useState("");
  const [bundleUseCase, setBundleUseCase] = useState("YOUTUBE");
  const [bundlePrice, setBundlePrice] = useState("");
  const [bundleDesc, setBundleDesc] = useState("");
  const [selectedVariants, setSelectedVariants] = useState<string[]>([]);

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE",
          code,
          discountType,
          discountValue: Number(discountValue),
          minOrderSubtotalPkr: Number(minSubtotal) || 0,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to create coupon.");
        return;
      }
      setCode("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleCoupon(couponId: string, isActive: boolean) {
    setBusy(true);
    try {
      await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "TOGGLE", couponId, isActive }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function createBundle(e: React.FormEvent) {
    e.preventDefault();
    if (selectedVariants.length < 2) {
      setError("Select at least 2 variants for a bundle.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/bundles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bundleName,
          slug: bundleName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
          useCase: bundleUseCase,
          description: bundleDesc,
          bundlePricePkr: Number(bundlePrice),
          variantIds: selectedVariants,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to create bundle.");
        return;
      }
      setBundleName("");
      setBundlePrice("");
      setBundleDesc("");
      setSelectedVariants([]);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-brand-ink">
          Promo Coupons & Creator Setup Bundles
        </h1>
        <p className="text-xs text-brand-ink-muted">
          All coupon validations and usage limits are strictly enforced server-side.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Coupons Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-7">
          <h2 className="text-sm font-bold text-brand-ink">Active & Past Coupons</h2>
          <ul className="mt-3 divide-y divide-white/10 text-xs">
            {coupons.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-mono font-bold text-brand-primary">{c.code}</p>
                  <p className="text-brand-ink-muted">
                    {c.discountType === "PERCENTAGE"
                      ? `${c.discountValue}% off`
                      : `${formatPkr(c.discountValue)} off`}{" "}
                    · Min {formatPkr(c.minOrderSubtotalPkr)} · Used {c.usedCount}
                    {c.usageLimit ? `/${c.usageLimit}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleCoupon(c.id, !c.isActive)}
                  className={`rounded-lg px-3 py-1.5 font-semibold ${
                    c.isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-[#202028] text-slate-600"
                  }`}
                >
                  {c.isActive ? "Active" : "Paused"}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-5">
          <h2 className="text-sm font-bold text-brand-ink">Create Coupon</h2>
          <form onSubmit={createCoupon} className="mt-3 space-y-2.5 text-xs">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code (e.g. STREAM20)"
              className="min-h-[40px] w-full rounded-xl border border-brand-border px-3 uppercase"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "PERCENTAGE" | "FIXED_PKR")
                }
                className="min-h-[40px] rounded-xl border border-brand-border bg-[#131317] px-2.5"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_PKR">Fixed PKR</option>
              </select>
              <input
                type="number"
                required
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder="Value"
                className="min-h-[40px] rounded-xl border border-brand-border px-3"
              />
            </div>
            <input
              type="number"
              min={0}
              value={minSubtotal}
              onChange={(e) => setMinSubtotal(e.target.value)}
              placeholder="Min Order Subtotal (PKR)"
              className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] w-full rounded-xl bg-brand-primary font-semibold text-white"
            >
              Create Coupon
            </button>
          </form>
        </section>
      </div>

      {/* Bundles Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-7">
          <h2 className="text-sm font-bold text-brand-ink">Creator & Gaming Bundles</h2>
          <ul className="mt-3 divide-y divide-white/10 text-xs">
            {bundles.map((b) => (
              <li key={b.id} className="py-3">
                <div className="flex justify-between font-bold text-brand-ink">
                  <span>{b.name}</span>
                  <span>{formatPkr(b.bundlePricePkr)}</span>
                </div>
                <p className="mt-0.5 text-brand-ink-muted">
                  {b.useCase} ·{" "}
                  {b.items
                    .map((i) => `${i.quantity}× ${i.variant.product.name}`)
                    .join(" + ")}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-5">
          <h2 className="text-sm font-bold text-brand-ink">Create Setup Bundle</h2>
          <form onSubmit={createBundle} className="mt-3 space-y-2.5 text-xs">
            <input
              type="text"
              required
              value={bundleName}
              onChange={(e) => setBundleName(e.target.value)}
              placeholder="Bundle Name"
              className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={bundleUseCase}
                onChange={(e) => setBundleUseCase(e.target.value)}
                className="min-h-[40px] rounded-xl border border-brand-border bg-[#131317] px-2.5"
              >
                <option value="YOUTUBE">YouTube</option>
                <option value="PODCAST">Podcast</option>
                <option value="STREAMING">Streaming</option>
                <option value="GAMING">Gaming</option>
              </select>
              <input
                type="number"
                required
                min={1}
                value={bundlePrice}
                onChange={(e) => setBundlePrice(e.target.value)}
                placeholder="Bundle Price (PKR)"
                className="min-h-[40px] rounded-xl border border-brand-border px-3"
              />
            </div>
            <textarea
              rows={2}
              required
              minLength={10}
              value={bundleDesc}
              onChange={(e) => setBundleDesc(e.target.value)}
              placeholder="Bundle description & compatibility highlight"
              className="w-full rounded-xl border border-brand-border px-3 py-2"
            />
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-brand-border p-2.5">
              <p className="font-semibold text-slate-500">Select 2+ Items:</p>
              {variants.map((v) => (
                <label key={v.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedVariants.includes(v.id)}
                    onChange={(e) => {
                      setSelectedVariants((prev) =>
                        e.target.checked
                          ? [...prev, v.id]
                          : prev.filter((id) => id !== v.id)
                      );
                    }}
                  />
                  <span className="truncate">
                    {v.product.name} ({v.sku})
                  </span>
                </label>
              ))}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] w-full rounded-xl bg-slate-900 font-semibold text-white"
            >
              Publish Bundle
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
