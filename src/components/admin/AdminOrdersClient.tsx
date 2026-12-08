"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatPkr } from "@/config/brand.config";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  paymentMethod: string;
  paymentStatus: string;
  customerStatus: string;
  procurementStatus: string;
  codVerificationStatus: string;
  codRiskReasons: string[];
  totalPkr: number;
  itemCount: number;
  courierName: string | null;
  trackingNumber: string | null;
  createdAt: string | Date;
  financials: {
    estimatedContributionPkr: number;
    supplierCostPkr: number;
  } | null;
  pendingRefundCount: number;
}

interface AdminOrdersClientProps {
  orders: AdminOrderRow[];
  initialFilter?: string;
  canViewMargins: boolean;
}

const FILTERS = [
  { key: "ALL", label: "All Orders" },
  { key: "PENDING_CONFIRMATION", label: "Pending Confirmation" },
  { key: "PROCUREMENT", label: "Needs Procurement / QA" },
  { key: "READY_TO_DISPATCH", label: "Ready to Dispatch" },
  { key: "COD_FLAGGED", label: "COD Risk Flagged" },
  { key: "REFUND_PENDING", label: "Refund Pending" },
];

export function AdminOrdersClient({
  orders,
  initialFilter = "ALL",
  canViewMargins,
}: AdminOrdersClientProps) {
  const [activeFilter, setActiveFilter] = useState(initialFilter);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (activeFilter === "PENDING_CONFIRMATION") {
        return o.customerStatus === "PENDING_CONFIRMATION";
      }
      if (activeFilter === "PROCUREMENT") {
        return (
          o.customerStatus !== "CANCELLED" &&
          o.customerStatus !== "DELIVERED" &&
          !["NOT_REQUIRED", "INSPECTION_PASSED"].includes(o.procurementStatus)
        );
      }
      if (activeFilter === "READY_TO_DISPATCH") {
        return (
          ["CONFIRMED", "PROCESSING"].includes(o.customerStatus) &&
          ["NOT_REQUIRED", "INSPECTION_PASSED"].includes(o.procurementStatus)
        );
      }
      if (activeFilter === "COD_FLAGGED") {
        return o.codVerificationStatus === "FLAGGED";
      }
      if (activeFilter === "REFUND_PENDING") {
        return o.pendingRefundCount > 0 || o.paymentStatus === "REFUND_PENDING";
      }
      return true;
    });
  }, [orders, activeFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-brand-ink">
            Orders & Procurement Queue
          </h1>
          <p className="text-xs text-brand-ink-muted">
            Customer-facing order status and internal supplier procurement are tracked separately.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setActiveFilter(f.key)}
            className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition ${
              activeFilter === f.key
                ? "border-brand-primary bg-[#d926a9]/15 text-brand-primary"
                : "border-brand-border bg-[#131317] text-brand-ink hover:bg-[#16161b]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-border bg-brand-surface shadow-sm">
        <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
          <thead className="border-b border-white/10 bg-[#16161b] text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Customer Status</th>
              <th className="px-4 py-3">Internal Procurement</th>
              <th className="px-4 py-3">Payment / COD</th>
              <th className="px-4 py-3">Total</th>
              {canViewMargins && <th className="px-4 py-3">Est. Margin</th>}
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-[#16161b]/70">
                <td className="px-4 py-3">
                  <p className="font-mono font-bold text-brand-ink">
                    {o.orderNumber}
                  </p>
                  <p className="text-[11px] text-brand-ink-muted">
                    {o.itemCount} item{o.itemCount === 1 ? "" : "s"}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-brand-ink">{o.customerName}</p>
                  <p className="text-[11px] text-brand-ink-muted">
                    {o.customerPhone} · {o.city}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex rounded-full bg-[#d926a9]/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary">
                    {o.customerStatus.replaceAll("_", " ")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      o.procurementStatus === "INSPECTION_FAILED"
                        ? "bg-rose-50 text-rose-700"
                        : o.procurementStatus === "INSPECTION_PASSED" ||
                            o.procurementStatus === "NOT_REQUIRED"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {o.procurementStatus.replaceAll("_", " ")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-brand-ink">
                    {o.paymentMethod} ({o.paymentStatus})
                  </p>
                  {o.codVerificationStatus === "FLAGGED" && (
                    <span className="mt-0.5 inline-block rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      COD RISK FLAGGED
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 font-semibold text-brand-ink">
                  {formatPkr(o.totalPkr)}
                </td>
                {canViewMargins && (
                  <td className="px-4 py-3 font-semibold text-emerald-700">
                    {o.financials
                      ? formatPkr(o.financials.estimatedContributionPkr)
                      : "—"}
                  </td>
                )}
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="inline-flex min-h-[36px] items-center rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Manage
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={canViewMargins ? 8 : 7}
                  className="px-4 py-10 text-center text-sm text-brand-ink-muted"
                >
                  No orders in this queue.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
