"use client";

import { useState } from "react";
import { CheckCircle2, Star } from "lucide-react";

interface ReviewItem {
  id: string;
  reviewerName: string;
  reviewerCity: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string | Date;
}

export function ProductReviewsSection({
  productId,
  initialReviews,
  initialAverageRating,
  initialTotalCount,
}: {
  productId: string;
  initialReviews: ReviewItem[];
  initialAverageRating: number;
  initialTotalCount: number;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/storefront/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          orderNumber,
          phone,
          rating,
          title,
          comment,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to submit review.");
        return;
      }
      setSuccess(
        "Thank you! Your Verified Purchase review has been submitted for moderation."
      );
      setFormOpen(false);
      setOrderNumber("");
      setPhone("");
      setTitle("");
      setComment("");
    } catch {
      setError("Network error while submitting review.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-10 rounded-2xl border border-brand-border bg-brand-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-brand-ink sm:text-lg">
            Verified Customer Reviews
          </h2>
          <p className="mt-0.5 text-xs text-brand-ink-muted">
            {initialTotalCount > 0
              ? `${initialAverageRating} / 5 average across ${initialTotalCount} verified purchase${initialTotalCount === 1 ? "" : "s"}`
              : "No published reviews yet — only customers with a delivered order can review."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="min-h-[40px] rounded-full border border-white/15 px-4 text-xs font-semibold text-white hover:border-[#d926a9]"
        >
          {formOpen ? "Close Form" : "Write Verified Review"}
        </button>
      </div>

      {success && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {success}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-xl border border-white/10 bg-[#131317] p-4 text-xs"
        >
          <p className="font-semibold text-brand-ink">
            Verify Your Delivered Order to Submit a Review
          </p>
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="Order # (ORD-...)"
              className="min-h-[40px] rounded-lg border border-white/10 bg-[#1b1b21] px-3 uppercase text-white placeholder-gray-500"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Checkout Phone (03...)"
              className="min-h-[40px] rounded-lg border border-white/10 bg-[#1b1b21] px-3 text-white placeholder-gray-500"
            />
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="min-h-[40px] rounded-lg border border-white/10 bg-[#1b1b21] px-3 text-white"
            >
              <option value={5}>5 Stars — Excellent</option>
              <option value={4}>4 Stars — Very Good</option>
              <option value={3}>3 Stars — Good</option>
              <option value={2}>2 Stars — Fair</option>
              <option value={1}>1 Star — Poor</option>
            </select>
          </div>
          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Review headline"
            className="min-h-[40px] w-full rounded-lg border border-white/10 bg-[#1b1b21] px-3 text-white placeholder-gray-500"
          />
          <textarea
            rows={3}
            required
            minLength={10}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share honest feedback on build quality, compatibility, and performance..."
            className="w-full rounded-lg border border-white/10 bg-[#1b1b21] px-3 py-2 text-white placeholder-gray-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[42px] rounded-xl bg-brand-primary px-5 font-semibold text-white hover:bg-brand-primary-hover disabled:opacity-60"
          >
            {submitting ? "Verifying & Submitting..." : "Submit Verified Review"}
          </button>
        </form>
      )}

      {initialReviews.length > 0 && (
        <div className="mt-4 divide-y divide-slate-100">
          {initialReviews.map((r) => (
            <article key={r.id} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center text-amber-500">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <h3 className="text-sm font-bold text-brand-ink">{r.title}</h3>
                </div>
                {r.isVerifiedPurchase && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified Purchase
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-brand-ink-muted sm:text-sm">
                {r.comment}
              </p>
              <p className="mt-2 text-[11px] text-slate-400">
                {r.reviewerName} · {r.reviewerCity} ·{" "}
                {new Date(r.createdAt).toLocaleDateString()}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
