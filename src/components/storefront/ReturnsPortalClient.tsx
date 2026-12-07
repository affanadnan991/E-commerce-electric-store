"use client";

import { useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { formatPkr } from "@/config/brand.config";

interface ReturnOrderLookup {
  orderId: string;
  orderNumber: string;
  customerStatus: string;
  isEligible: boolean;
  items: Array<{
    id: string;
    productName: string;
    variantTitle: string;
    sku: string;
    quantity: number;
    lineTotalPkr: number;
  }>;
  existingRequests: Array<{
    id: string;
    requestNumber: string;
    productName: string;
    reason: string;
    status: string;
    resolutionNotes: string | null;
    createdAt: string;
  }>;
}

export function ReturnsPortalClient() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<ReturnOrderLookup | null>(null);

  const [orderItemId, setOrderItemId] = useState("");
  const [reason, setReason] = useState("DEFECTIVE");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    setOrder(null);

    try {
      const res = await fetch("/api/storefront/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOOKUP", orderNumber, phone }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        order?: ReturnOrderLookup;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setError(data.error ?? "Order not found.");
        return;
      }
      setOrder(data.order);
      if (data.order.items[0]) {
        setOrderItemId(data.order.items[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/storefront/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SUBMIT",
          orderNumber: order.orderNumber,
          phone,
          orderItemId,
          reason,
          description,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        returnRequest?: { requestNumber: string };
        error?: string;
      };
      if (!res.ok || !data.returnRequest) {
        setError(data.error ?? "Could not submit return request.");
        return;
      }
      setSuccessMsg(
        `Request ${data.returnRequest.requestNumber} submitted! Our support team will review it shortly.`
      );
      setDescription("");
      // Refresh list
      const refreshRes = await fetch("/api/storefront/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOOKUP", orderNumber: order.orderNumber, phone }),
      });
      const refreshed = (await refreshRes.json().catch(() => ({}))) as {
        order?: ReturnOrderLookup;
      };
      if (refreshed.order) setOrder(refreshed.order);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-sm">
        <div className="flex items-center gap-2 text-brand-primary">
          <RotateCcw className="h-5 w-5" />
          <h1 className="text-xl font-bold text-brand-ink sm:text-2xl">
            Return & Warranty Request Portal
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-brand-ink-muted">
          Enter your delivered Order Number and checkout phone number to submit or check a return or warranty claim.
        </p>

        <form
          onSubmit={handleLookup}
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="ORD-20261128-XXXX"
            className="min-h-[44px] rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm uppercase text-white placeholder-gray-500"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03001234567"
            className="min-h-[44px] rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm text-white placeholder-gray-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary-hover"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? "Checking..." : "Find Order"}</span>
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {successMsg}
          </div>
        )}
      </div>

      {order && (
        <div className="mt-6 space-y-6">
          {order.existingRequests.length > 0 && (
            <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
              <h2 className="text-sm font-bold text-brand-ink">
                Existing Return / Warranty Requests
              </h2>
              <ul className="mt-3 divide-y divide-slate-100 text-xs">
                {order.existingRequests.map((r) => (
                  <li key={r.id} className="py-2.5">
                    <div className="flex justify-between font-semibold">
                      <span className="font-mono text-brand-primary">
                        {r.requestNumber}
                      </span>
                      <span>{r.status.replaceAll("_", " ")}</span>
                    </div>
                    <p className="mt-0.5 text-brand-ink">
                      {r.productName} · {r.reason.replaceAll("_", " ")}
                    </p>
                    {r.resolutionNotes && (
                      <p className="mt-0.5 text-brand-ink-muted">
                        Note: {r.resolutionNotes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
            {!order.isEligible ? (
              <p className="text-sm text-amber-800">
                Order <strong>{order.orderNumber}</strong> is currently{" "}
                <strong>{order.customerStatus.replaceAll("_", " ")}</strong>. Returns can only be requested after delivery.
              </p>
            ) : (
              <form onSubmit={handleSubmitReturn} className="space-y-3 text-xs">
                <h2 className="text-sm font-bold text-brand-ink">
                  Submit New Return / Warranty Claim
                </h2>

                <div>
                  <label className="mb-1 block font-semibold">Select Product *</label>
                  <select
                    value={orderItemId}
                    onChange={(e) => setOrderItemId(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#131317] px-3 text-white"
                  >
                    {order.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.productName} ({item.variantTitle}) — {formatPkr(item.lineTotalPkr)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Reason *</label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#131317] px-3 text-white"
                  >
                    <option value="DEFECTIVE">Defective Product</option>
                    <option value="WRONG_ITEM">Wrong Item Delivered</option>
                    <option value="DAMAGED_PACKAGING">Damaged Packaging / Physical Damage</option>
                    <option value="MISSING_ACCESSORIES">Missing Accessories</option>
                    <option value="WARRANTY_CLAIM">Warranty Claim</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Issue Details *</label>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the defect, missing accessory, or warranty issue clearly..."
                    className="w-full rounded-xl border border-white/10 bg-[#131317] px-3 py-2 text-white placeholder-gray-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
