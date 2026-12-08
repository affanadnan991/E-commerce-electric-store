"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, CreditCard, Lock, Truck } from "lucide-react";
import { formatPkr } from "@/config/brand.config";
import { CartSummaryDTO } from "@/modules/cart/cart.types";

interface CheckoutClientProps {
  cart: CartSummaryDTO;
  onlinePaymentEnabled: boolean;
}

const MAJOR_CITIES = [
  "Lahore",
  "Karachi",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
  "Sialkot",
  "Gujranwala",
];

function createAttemptKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `chk_${crypto.randomUUID()}`;
  }
  return `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function CheckoutClient({
  cart,
  onlinePaymentEnabled,
}: CheckoutClientProps) {
  const router = useRouter();
  const [idempotencyKey] = useState<string>(() => createAttemptKey());

  // Preserved form state across errors (never cleared on failed submit)
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [city, setCity] = useState("Lahore");
  const [shippingAddress, setShippingAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "ONLINE_GATEWAY">("COD");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const onlineAllowed = useMemo(
    () => onlinePaymentEnabled && cart.allowOnlinePrepayment,
    [onlinePaymentEnabled, cart.allowOnlinePrepayment]
  );

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-8">
          <h1 className="text-xl font-bold text-brand-ink">Your cart is empty</h1>
          <p className="mt-2 text-sm text-brand-ink-muted">
            Add products to your cart before checking out.
          </p>
          <Link
            href="/products"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
          >
            Shop Products
          </Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting || cart.hasOutOfStockItems) return;

    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      const res = await fetch("/api/storefront/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          customerName,
          customerPhone,
          customerEmail,
          city,
          shippingAddress,
          deliveryNotes,
          paymentMethod: onlineAllowed ? paymentMethod : "COD",
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        orderNumber?: string;
        confirmationToken?: string;
        paymentRedirectUrl?: string | null;
        error?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (!res.ok) {
        setError(data.error ?? "Could not place order. Please review your details.");
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        return;
      }

      window.dispatchEvent(
        new CustomEvent("vg-cart-updated", { detail: { count: 0 } })
      );

      if (data.paymentRedirectUrl) {
        router.push(data.paymentRedirectUrl);
        return;
      }

      const tokenQuery = data.confirmationToken
        ? `?t=${encodeURIComponent(data.confirmationToken)}`
        : "";
      router.push(
        `/orders/confirmation/${encodeURIComponent(data.orderNumber!)}${tokenQuery}`
      );
    } catch {
      setError("Network error while submitting your order. Your entered details are safe — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Progress Indicator */}
      <div className="mb-6 flex items-center justify-center gap-2 text-xs font-semibold sm:gap-4 sm:text-sm">
        <Link href="/cart" className="text-brand-primary hover:underline">
          1. Cart
        </Link>
        <span className="text-slate-300">→</span>
        <span className="rounded-full border border-[#d926a9]/35 bg-[#d926a9]/15 px-3 py-1 text-[#f472b6]">
          2. Details & Payment
        </span>
        <span className="text-slate-300">→</span>
        <span className="text-slate-400">3. Confirmation</span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-2xl border border-brand-border bg-brand-surface p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h1 className="text-lg font-bold text-brand-ink sm:text-xl">
                Guest Checkout
              </h1>
              <span className="text-xs font-medium text-emerald-700">
                No account required
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customerName"
                  className="mb-1 block text-xs font-semibold text-brand-ink"
                >
                  Full Name *
                </label>
                <input
                  id="customerName"
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ali Raza"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9] focus:ring-2 focus:ring-[#d926a9]/25"
                />
                {fieldErrors.customerName?.[0] && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.customerName[0]}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="customerPhone"
                  className="mb-1 block text-xs font-semibold text-brand-ink"
                >
                  Mobile Number (WhatsApp / Call) *
                </label>
                <input
                  id="customerPhone"
                  type="tel"
                  inputMode="tel"
                  required
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="03001234567"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9] focus:ring-2 focus:ring-[#d926a9]/25"
                />
                {fieldErrors.customerPhone?.[0] && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.customerPhone[0]}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="city"
                  className="mb-1 block text-xs font-semibold text-brand-ink"
                >
                  City *
                </label>
                <input
                  id="city"
                  list="pk-cities"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9] focus:ring-2 focus:ring-[#d926a9]/25"
                />
                <datalist id="pk-cities">
                  {MAJOR_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="customerEmail"
                  className="mb-1 block text-xs font-semibold text-brand-ink"
                >
                  Email (Optional — for order receipt)
                </label>
                <input
                  id="customerEmail"
                  type="email"
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="ali@example.com"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9] focus:ring-2 focus:ring-[#d926a9]/25"
                />
                {fieldErrors.customerEmail?.[0] && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.customerEmail[0]}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="shippingAddress"
                  className="mb-1 block text-xs font-semibold text-brand-ink"
                >
                  Complete Street Address *
                </label>
                <textarea
                  id="shippingAddress"
                  rows={2}
                  required
                  autoComplete="street-address"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="House / Flat #, Street, Sector / Block, Landmark"
                  className="w-full rounded-xl border border-white/10 bg-[#131317] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9] focus:ring-2 focus:ring-[#d926a9]/25"
                />
                {fieldErrors.shippingAddress?.[0] && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.shippingAddress[0]}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="deliveryNotes"
                  className="mb-1 block text-xs font-semibold text-brand-ink"
                >
                  Delivery Instructions (Optional)
                </label>
                <input
                  id="deliveryNotes"
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Call before arriving / evening delivery preferred"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#131317] px-3.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[#d926a9] focus:ring-2 focus:ring-[#d926a9]/25"
                />
              </div>
            </div>
          </div>

          {/* Payment Selection */}
          <div className="rounded-2xl border border-brand-border bg-brand-surface p-5 sm:p-6">
            <h2 className="text-base font-bold text-brand-ink">Payment Method</h2>
            <div className="mt-3 space-y-3">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                  paymentMethod === "COD" || !onlineAllowed
                    ? "border-[#d926a9] bg-[#d926a9]/10 ring-1 ring-[#d926a9]"
                    : "border-white/10 bg-[#16161b]"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "COD" || !onlineAllowed}
                  onChange={() => setPaymentMethod("COD")}
                  className="mt-1 h-4 w-4 accent-blue-600"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-emerald-600" />
                    <span className="text-sm font-semibold text-brand-ink">
                      Cash on Delivery (COD) — Primary
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-brand-ink-muted">
                    Pay cash to the courier when your parcel arrives. Order confirmation via call/WhatsApp may apply before dispatch.
                  </p>
                </div>
              </label>

              {onlinePaymentEnabled && (
                <label
                  className={`flex items-start gap-3 rounded-xl border p-3.5 transition ${
                    !onlineAllowed
                      ? "cursor-not-allowed border-white/10 bg-[#131317] opacity-60"
                      : paymentMethod === "ONLINE_GATEWAY"
                        ? "cursor-pointer border-[#d926a9] bg-[#d926a9]/10 ring-1 ring-[#d926a9]"
                        : "cursor-pointer border-white/10 bg-[#16161b]"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!onlineAllowed}
                    checked={onlineAllowed && paymentMethod === "ONLINE_GATEWAY"}
                    onChange={() => setPaymentMethod("ONLINE_GATEWAY")}
                    className="mt-1 h-4 w-4 accent-blue-600"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-brand-primary" />
                      <span className="text-sm font-semibold text-brand-ink">
                        Online Payment (Verified Gateway)
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-brand-ink-muted">
                      {onlineAllowed
                        ? "Pay securely online. Payment is confirmed strictly after backend gateway verification."
                        : "Disabled because an item in your cart requires supplier confirmation first (COD only)."}
                    </p>
                  </div>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-5 lg:self-start">
          <h2 className="text-base font-bold text-brand-ink">
            Order Summary ({cart.totalQuantity} items)
          </h2>

          <ul className="mt-4 divide-y divide-slate-100">
            {cart.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-brand-ink">
                    {item.productName}
                  </p>
                  <p className="text-brand-ink-muted">
                    {item.variantTitle} × {item.quantity}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-brand-ink">
                  {formatPkr(item.lineTotalPkr)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-brand-ink-muted">Subtotal</dt>
              <dd className="font-medium text-brand-ink">
                {formatPkr(cart.subtotalPkr)}
              </dd>
            </div>
            {cart.discountPkr > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Promo Discount ({cart.appliedCouponCode})</dt>
                <dd className="font-semibold">- {formatPkr(cart.discountPkr)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="flex items-center gap-1.5 text-brand-ink-muted">
                <Truck className="h-3.5 w-3.5" />
                <span>Delivery Charges</span>
              </dt>
              <dd className="font-medium text-brand-ink">
                {cart.shippingFeePkr === 0
                  ? "Free"
                  : formatPkr(cart.shippingFeePkr)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2.5 text-base font-extrabold text-brand-ink">
              <dt>Total Payable</dt>
              <dd>{formatPkr(cart.totalPkr)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting || cart.hasOutOfStockItems}
            className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition hover:bg-brand-primary-hover disabled:bg-slate-300"
          >
            <Lock className="h-4 w-4" />
            <span>
              {submitting
                ? "Placing Order..."
                : paymentMethod === "ONLINE_GATEWAY" && onlineAllowed
                  ? `Proceed to Payment (${formatPkr(cart.totalPkr)})`
                  : `Place Order (${formatPkr(cart.totalPkr)})`}
            </span>
          </button>
        </aside>
      </form>
    </div>
  );
}
