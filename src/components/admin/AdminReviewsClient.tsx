"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface AdminReviewRow {
  id: string;
  reviewerName: string;
  reviewerCity: string;
  rating: number;
  title: string;
  comment: string;
  status: string;
  isVerifiedPurchase: boolean;
  product: { name: string; slug: string };
  order: { orderNumber: string };
}

export function AdminReviewsClient({ reviews }: { reviews: AdminReviewRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function moderate(reviewId: string, status: "APPROVED" | "REJECTED") {
    setBusyId(reviewId);
    try {
      await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, status }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-brand-ink">
          Verified Review Moderation
        </h1>
        <p className="text-xs text-brand-ink-muted">
          All reviews are strictly verified against delivered orders before reaching moderation.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-8 text-center text-sm text-brand-ink-muted">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-brand-ink">
                    {r.product.name} · {r.rating}/5 Stars
                  </p>
                  <p className="text-brand-ink-muted">
                    {r.reviewerName} ({r.reviewerCity}) · Order {r.order.orderNumber}
                  </p>
                </div>
                <span className="rounded-full bg-[#202028] px-3 py-1 font-semibold">
                  {r.status}
                </span>
              </div>

              <p className="mt-2 font-semibold text-brand-ink">{r.title}</p>
              <p className="mt-1 text-brand-ink-muted">{r.comment}</p>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => moderate(r.id, "APPROVED")}
                  className="min-h-[36px] rounded-lg bg-emerald-600 px-3.5 font-semibold text-white"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => moderate(r.id, "REJECTED")}
                  className="min-h-[36px] rounded-lg bg-rose-600 px-3.5 font-semibold text-white"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
