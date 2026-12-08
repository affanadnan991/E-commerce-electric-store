"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPkr } from "@/config/brand.config";

interface ReturnRequestRow {
  id: string;
  requestNumber: string;
  reason: string;
  description: string;
  status: string;
  resolutionNotes: string | null;
  createdAt: string | Date;
  order: { id: string; orderNumber: string; customerName: string; city: string };
  orderItem: { productNameSnapshot: string; skuSnapshot: string; lineTotalPkr: number };
}

export function AdminReturnsClient({
  requests,
}: {
  requests: ReturnRequestRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function updateStatus(returnId: string, status: string) {
    setBusyId(returnId);
    setError(null);
    try {
      const res = await fetch("/api/admin/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          returnId,
          status,
          resolutionNotes: notes[returnId] ?? undefined,
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setError(d.error ?? "Failed to update return status.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-brand-ink">
          Return & Warranty Requests
        </h1>
        <p className="text-xs text-brand-ink-muted">
          Review defective, wrong-item, and warranty claims submitted by customers.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-8 text-center text-sm text-brand-ink-muted">
          No return or warranty requests submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-brand-primary">
                    {r.requestNumber}
                  </span>{" "}
                  ·{" "}
                  <Link
                    href={`/admin/orders/${r.order.id}`}
                    className="font-semibold underline"
                  >
                    {r.order.orderNumber}
                  </Link>{" "}
                  · {r.order.customerName} ({r.order.city})
                  <p className="mt-1 text-sm font-bold text-brand-ink">
                    {r.orderItem.productNameSnapshot} ({r.orderItem.skuSnapshot}) —{" "}
                    {formatPkr(r.orderItem.lineTotalPkr)}
                  </p>
                </div>
                <span className="rounded-full bg-[#202028] px-3 py-1 font-semibold text-brand-ink">
                  {r.status}
                </span>
              </div>

              <p className="mt-2 font-semibold text-amber-800">
                Reason: {r.reason.replaceAll("_", " ")}
              </p>
              <p className="mt-1 text-brand-ink-muted">{r.description}</p>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                <input
                  type="text"
                  value={notes[r.id] ?? r.resolutionNotes ?? ""}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [r.id]: e.target.value }))
                  }
                  placeholder="Resolution notes for customer"
                  className="min-h-[36px] flex-1 min-w-[200px] rounded-lg border border-brand-border px-3"
                />
                {["UNDER_REVIEW", "APPROVED", "COMPLETED", "REJECTED"].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => updateStatus(r.id, st)}
                      className="min-h-[36px] rounded-lg border border-brand-border bg-[#131317] px-3 font-semibold hover:bg-[#202028] disabled:opacity-50"
                    >
                      {st.replaceAll("_", " ")}
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
