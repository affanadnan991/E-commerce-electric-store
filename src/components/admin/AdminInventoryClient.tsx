"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPkr } from "@/config/brand.config";

interface VariantInventoryRow {
  id: string;
  sku: string;
  title: string;
  productName: string;
  sellingPricePkr: number;
  physicalStockQty: number;
  reservedPhysicalQty: number;
  availablePhysicalQty: number;
  lowStockThreshold: number;
  availabilityStatus: string;
  availabilityLabel: string;
  supplierLinks: Array<{
    id: string;
    supplierId: string;
    supplierName: string;
    supplierWhatsapp: string | null;
    supplierCity: string;
    lastSupplierQty: number;
    effectiveStatus: string;
    lastVerifiedAt: string | Date | null;
    verificationExpiresAt: string | Date | null;
    expiryHours: number;
    costChangeAlert: boolean;
    purchaseCostPkr: number | null;
  }>;
}

interface SupplierRow {
  id: string;
  name: string;
  contactName: string | null;
  phone: string;
  whatsapp: string | null;
  city: string;
  leadTimeMinDays: number;
  leadTimeMaxDays: number;
  _count: { productLinks: number };
}

interface LedgerRow {
  id: string;
  layer: string;
  deltaQty: number;
  previousQty: number;
  newQty: number;
  reason: string;
  note: string | null;
  createdAt: string | Date;
  variant: { sku: string; product: { name: string } };
  actorUser: { name: string } | null;
}

export function AdminInventoryClient({
  variants,
  suppliers,
  recentLedger,
  permissions,
}: {
  variants: VariantInventoryRow[];
  suppliers: SupplierRow[];
  recentLedger: LedgerRow[];
  permissions: {
    canAdjustPhysical: boolean;
    canVerifySupplier: boolean;
    canWriteSupplier: boolean;
    canViewCosts: boolean;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add supplier form
  const [supName, setSupName] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supCity, setSupCity] = useState("Lahore");

  async function postInventoryAction(
    payload: Record<string, unknown>,
    successMsg: string
  ) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Inventory update failed.");
        return;
      }
      setNotice(successMsg);
      router.refresh();
    } catch {
      setError("Network error while updating inventory.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-brand-ink">
          Dual-Layer Inventory & Supplier Verification
        </h1>
        <p className="text-xs text-brand-ink-muted">
          Client physical warehouse stock and manually verified supplier availability are maintained separately. Expired supplier confirmations automatically display as Availability Pending.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* Dual-Layer Variants */}
      <div className="space-y-4">
        {variants.map((v) => (
          <div
            key={v.id}
            className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <p className="text-sm font-bold text-brand-ink">
                  {v.productName} — {v.title}
                </p>
                <p className="text-xs text-brand-ink-muted">
                  SKU: <span className="font-mono">{v.sku}</span> · Selling:{" "}
                  <strong>{formatPkr(v.sellingPricePkr)}</strong> · Storefront:{" "}
                  <strong>{v.availabilityLabel}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-lg bg-[#202028] px-2.5 py-1 font-semibold">
                  Client Stock: {v.physicalStockQty} (Reserved: {v.reservedPhysicalQty}, Free: {v.availablePhysicalQty})
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              {permissions.canAdjustPhysical && (
                <PhysicalAdjustBox
                  variantId={v.id}
                  busy={busy}
                  onAdjust={(deltaQty, note) =>
                    postInventoryAction(
                      { action: "ADJUST_PHYSICAL_STOCK", variantId: v.id, deltaQty, note },
                      `Physical stock adjusted for ${v.sku}.`
                    )
                  }
                />
              )}

              <div className="space-y-3 lg:col-span-8">
                {v.supplierLinks.length > 0 ? (
                  v.supplierLinks.map((sl) => (
                    <SupplierVerifyBox
                      key={sl.id}
                      link={sl}
                      canVerify={permissions.canVerifySupplier}
                      canViewCost={permissions.canViewCosts}
                      busy={busy}
                      onVerify={(payload) =>
                        postInventoryAction(
                          { action: "VERIFY_SUPPLIER_STOCK", productSupplierId: sl.id, ...payload },
                          `Supplier confirmation updated for ${v.sku}.`
                        )
                      }
                    />
                  ))
                ) : (
                  <p className="text-xs text-brand-ink-muted">
                    No suppliers linked to this variant.
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Suppliers Directory & Add Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-7">
          <h2 className="text-sm font-bold text-brand-ink">Suppliers Directory</h2>
          <ul className="mt-3 divide-y divide-white/10 text-xs">
            {suppliers.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-brand-ink">{s.name}</p>
                  <p className="text-brand-ink-muted">
                    {s.city} · {s.phone} · Lead: {s.leadTimeMinDays}–{s.leadTimeMaxDays}d
                  </p>
                </div>
                <span className="rounded-full bg-[#202028] px-2.5 py-0.5 font-semibold">
                  {s._count.productLinks} SKUs
                </span>
              </li>
            ))}
          </ul>
        </section>

        {permissions.canWriteSupplier && (
          <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-5">
            <h2 className="text-sm font-bold text-brand-ink">Add New Supplier</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                postInventoryAction(
                  {
                    action: "CREATE_SUPPLIER",
                    name: supName,
                    phone: supPhone,
                    whatsapp: supPhone,
                    city: supCity,
                  },
                  "Supplier added."
                );
                setSupName("");
                setSupPhone("");
              }}
              className="mt-3 space-y-2.5 text-xs"
            >
              <input
                type="text"
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Supplier Business Name"
                className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
              />
              <input
                type="text"
                required
                value={supPhone}
                onChange={(e) => setSupPhone(e.target.value)}
                placeholder="Phone / WhatsApp (e.g. 03211234567)"
                className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
              />
              <input
                type="text"
                required
                value={supCity}
                onChange={(e) => setSupCity(e.target.value)}
                placeholder="City"
                className="min-h-[40px] w-full rounded-xl border border-brand-border px-3"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] w-full rounded-xl bg-slate-900 font-semibold text-white"
              >
                Save Supplier
              </button>
            </form>
          </section>
        )}
      </div>

      {/* Inventory Audit Ledger */}
      <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
        <h2 className="text-sm font-bold text-brand-ink">
          Recent Inventory Ledger (Audit Log)
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-white/10 text-slate-500">
              <tr>
                <th className="py-2 pr-3">SKU / Product</th>
                <th className="py-2 pr-3">Layer</th>
                <th className="py-2 pr-3">Reason</th>
                <th className="py-2 pr-3">Change</th>
                <th className="py-2 pr-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {recentLedger.map((row) => (
                <tr key={row.id}>
                  <td className="py-2 pr-3 font-medium">
                    {row.variant.sku} — {row.variant.product.name}
                  </td>
                  <td className="py-2 pr-3">{row.layer}</td>
                  <td className="py-2 pr-3">{row.reason}</td>
                  <td className="py-2 pr-3 font-mono font-semibold">
                    {row.previousQty} → {row.newQty} ({row.deltaQty >= 0 ? `+${row.deltaQty}` : row.deltaQty})
                  </td>
                  <td className="py-2 pr-3 text-brand-ink-muted">{row.note ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function PhysicalAdjustBox({
  variantId,
  busy,
  onAdjust,
}: {
  variantId: string;
  busy: boolean;
  onAdjust: (delta: number, note: string) => void;
}) {
  const [delta, setDelta] = useState("1");
  const [note, setNote] = useState("Physical warehouse count update");

  return (
    <div className="rounded-xl border border-white/10 bg-[#16161b] p-3.5 text-xs lg:col-span-4">
      <p className="font-bold text-brand-ink">Adjust Client Physical Stock</p>
      <div className="mt-2 space-y-2">
        <input
          type="number"
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
          aria-label={`Delta for ${variantId}`}
          placeholder="+/- Qty (e.g. 5 or -1)"
          className="min-h-[38px] w-full rounded-lg border border-brand-border bg-[#131317] px-2.5"
        />
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Audit reason"
          className="min-h-[38px] w-full rounded-lg border border-brand-border bg-[#131317] px-2.5"
        />
        <button
          type="button"
          disabled={busy || Number(delta) === 0 || note.trim().length < 3}
          onClick={() => onAdjust(Number(delta), note)}
          className="min-h-[38px] w-full rounded-xl bg-slate-900 font-semibold text-white disabled:opacity-50"
        >
          Apply Physical Stock Delta
        </button>
      </div>
    </div>
  );
}

function SupplierVerifyBox({
  link,
  canVerify,
  canViewCost,
  busy,
  onVerify,
}: {
  link: VariantInventoryRow["supplierLinks"][number];
  canVerify: boolean;
  canViewCost: boolean;
  busy: boolean;
  onVerify: (payload: {
    verificationStatus: "CONFIRMED" | "UNAVAILABLE" | "UNCONFIRMED";
    lastSupplierQty: number;
    purchaseCostPkr?: number;
    expiryHours: number;
  }) => void;
}) {
  const [status, setStatus] = useState<"CONFIRMED" | "UNAVAILABLE" | "UNCONFIRMED">(
    link.effectiveStatus === "CONFIRMED" ? "CONFIRMED" : "UNCONFIRMED"
  );
  const [qty, setQty] = useState(String(link.lastSupplierQty));
  const [cost, setCost] = useState(
    link.purchaseCostPkr !== null ? String(link.purchaseCostPkr) : ""
  );
  const [expiryHours, setExpiryHours] = useState(String(link.expiryHours));

  return (
    <div className="rounded-xl border border-white/10 bg-[#131317] p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-bold text-brand-ink">{link.supplierName}</span>{" "}
          <span className="text-brand-ink-muted">({link.supplierCity})</span>
        </div>
        <div className="flex items-center gap-2">
          {link.costChangeAlert && (
            <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
              COST INCREASED
            </span>
          )}
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              link.effectiveStatus === "CONFIRMED"
                ? "bg-emerald-50 text-emerald-700"
                : link.effectiveStatus === "EXPIRED"
                  ? "bg-amber-100 text-amber-900"
                  : "bg-[#202028] text-slate-600"
            }`}
          >
            {link.effectiveStatus}
          </span>
        </div>
      </div>

      {canVerify && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <select
            value={status}
            onChange={(e) =>
              setStatus(
                e.target.value as "CONFIRMED" | "UNAVAILABLE" | "UNCONFIRMED"
              )
            }
            className="min-h-[36px] rounded-lg border border-brand-border px-2"
          >
            <option value="CONFIRMED">Confirmed</option>
            <option value="UNAVAILABLE">Unavailable</option>
            <option value="UNCONFIRMED">Unconfirmed</option>
          </select>
          <input
            type="number"
            min={0}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="Supplier Qty"
            className="min-h-[36px] rounded-lg border border-brand-border px-2"
          />
          {canViewCost && (
            <input
              type="number"
              min={0}
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="Cost (PKR)"
              className="min-h-[36px] rounded-lg border border-brand-border px-2"
            />
          )}
          <input
            type="number"
            min={1}
            max={168}
            value={expiryHours}
            onChange={(e) => setExpiryHours(e.target.value)}
            placeholder="Expiry (hrs)"
            className="min-h-[36px] rounded-lg border border-brand-border px-2"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onVerify({
                verificationStatus: status,
                lastSupplierQty: Number(qty) || 0,
                purchaseCostPkr: cost ? Number(cost) : undefined,
                expiryHours: Number(expiryHours) || 24,
              })
            }
            className="min-h-[36px] rounded-lg bg-brand-primary px-3 font-semibold text-white hover:bg-brand-primary-hover"
          >
            Verify
          </button>
        </div>
      )}
    </div>
  );
}
