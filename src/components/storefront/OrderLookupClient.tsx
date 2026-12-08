"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, PackageCheck, Search } from "lucide-react";
import { formatPkr } from "@/config/brand.config";

interface OrderLookupResult {
  id: string;
  orderNumber: string;
  customerName: string;
  city: string;
  paymentMethod: string;
  paymentStatus: string;
  customerStatus: string;
  subtotalPkr: number;
  shippingFeePkr: number;
  totalPkr: number;
  courierName: string | null;
  trackingNumber: string | null;
  estimatedDeliveryDate: string | null;
  cancelledReason: string | null;
  canRetryOnlinePayment: boolean;
  items: Array<{
    id: string;
    productName: string;
    variantTitle: string;
    quantity: number;
    lineTotalPkr: number;
  }>;
  timeline: Array<{
    id: string;
    domain: string;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }>;
}

const STEPS = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

export function OrderLookupClient({
  initialOrderNumber = "",
}: {
  initialOrderNumber?: string;
}) {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderLookupResult | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      const res = await fetch("/api/storefront/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, phone }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        order?: OrderLookupResult;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setError(data.error ?? "Order not found.");
        return;
      }
      setOrder(data.order);
    } catch {
      setError("Network error while looking up your order.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRetryPayment() {
    if (!order || retrying) return;
    setRetrying(true);
    try {
      const res = await fetch("/api/storefront/orders/retry-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: order.orderNumber, phone }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.redirectUrl) {
        setError(data.error ?? "Unable to retry payment.");
        return;
      }
      router.push(data.redirectUrl);
    } finally {
      setRetrying(false);
    }
  }

  const activeStepIndex = order ? STEPS.indexOf(order.customerStatus) : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-sm">
        <h1 className="text-xl font-bold text-brand-ink sm:text-2xl">
          Track Your Order
        </h1>
        <p className="mt-1 text-sm text-brand-ink-muted">
          Enter your Order Number and the phone number used at checkout.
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
            placeholder="ORD-20261126-XXXX"
            aria-label="Order Number"
            className="min-h-[44px] rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm uppercase text-white placeholder-gray-500 outline-none focus:border-[#d926a9]"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03001234567"
            aria-label="Phone Number"
            className="min-h-[44px] rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary-hover disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? "Checking..." : "Track Order"}</span>
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {order && (
        <div className="mt-6 rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-semibold text-brand-primary">
                {order.orderNumber}
              </p>
              <h2 className="text-lg font-bold text-brand-ink">
                Status: {order.customerStatus.replaceAll("_", " ")}
              </h2>
              <p className="text-xs text-brand-ink-muted">
                Payment: {order.paymentMethod} ({order.paymentStatus}) · Destination: {order.city}
              </p>
            </div>
            <p className="text-lg font-extrabold text-brand-ink">
              {formatPkr(order.totalPkr)}
            </p>
          </div>

          {order.canRetryOnlinePayment && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-medium text-amber-900">
                Online payment is still {order.paymentStatus.toLowerCase()}. Complete payment to proceed.
              </p>
              <button
                type="button"
                disabled={retrying}
                onClick={handleRetryPayment}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-xs font-semibold text-white"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>{retrying ? "Redirecting..." : "Retry Online Payment"}</span>
              </button>
            </div>
          )}

          {order.cancelledReason && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <strong>Cancellation Note:</strong> {order.cancelledReason}
            </div>
          )}

          {order.customerStatus === "DELIVERED" && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#131317] p-3.5 text-xs">
              <span className="text-brand-ink-muted">
                Need help with a defect or warranty claim on this delivered order?
              </span>
              <Link
                href="/returns"
                className="font-semibold text-brand-primary hover:underline"
              >
                Open Return & Warranty Portal →
              </Link>
            </div>
          )}

          {/* Stepper */}
          {activeStepIndex >= 0 && (
            <div className="mt-5 grid grid-cols-5 gap-1.5 text-center text-[10px] font-semibold sm:text-xs">
              {STEPS.map((step, idx) => (
                <div
                  key={step}
                  className={`rounded-lg px-1 py-2 ${
                    idx <= activeStepIndex
                      ? "bg-[#d926a9]/20 text-[#f472b6]"
                      : "bg-white/10 text-gray-400"
                  }`}
                >
                  {step.replaceAll("_", " ")}
                </div>
              ))}
            </div>
          )}

          {/* Courier / Tracking */}
          {order.trackingNumber && (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#d926a9]/35 bg-[#d926a9]/10 p-4 text-xs">
              <PackageCheck className="h-5 w-5 shrink-0 text-brand-primary" />
              <div>
                <p className="font-bold text-brand-ink">
                  Dispatched via {order.courierName ?? "Courier"}
                </p>
                <p className="mt-0.5 text-brand-ink-muted">
                  Tracking Number:{" "}
                  <span className="font-mono font-semibold text-brand-ink">
                    {order.trackingNumber}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Timeline */}
          {order.timeline.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-bold text-brand-ink">Updates</h3>
              <ul className="mt-2 space-y-2 border-l-2 border-slate-200 pl-4 text-xs">
                {order.timeline.map((t) => (
                  <li key={t.id}>
                    <p className="font-semibold text-brand-ink">
                      {t.toStatus.replaceAll("_", " ")}
                    </p>
                    {t.note && <p className="text-brand-ink-muted">{t.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
