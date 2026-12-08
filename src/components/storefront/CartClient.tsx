"use client";

import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatPkr } from "@/config/brand.config";
import { CartSummaryDTO } from "@/modules/cart/cart.types";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { CategoryVisual } from "./CategoryVisual";

interface CartClientProps {
  initialCart: CartSummaryDTO;
}

export function CartClient({ initialCart }: CartClientProps) {
  const [cart, setCart] = useState<CartSummaryDTO>(initialCart);
  const [busyVariantId, setBusyVariantId] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState(initialCart.appliedCouponCode ?? "");
  const [couponBusy, setCouponBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponInput.trim() || couponBusy) return;
    setCouponBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/storefront/cart/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        cart?: CartSummaryDTO;
        error?: string;
      };
      if (!res.ok || !data.cart) {
        setError(data.error ?? "Invalid coupon code.");
        return;
      }
      setCart(data.cart);
    } finally {
      setCouponBusy(false);
    }
  }

  async function removeCoupon() {
    setCouponBusy(true);
    try {
      const res = await fetch("/api/storefront/cart/coupon", { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { cart?: CartSummaryDTO };
      if (data.cart) {
        setCart(data.cart);
        setCouponInput("");
      }
    } finally {
      setCouponBusy(false);
    }
  }

  async function updateQty(variantId: string, nextQty: number) {
    setBusyVariantId(variantId);
    setError(null);
    try {
      const res = await fetch("/api/storefront/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId, quantity: nextQty }),
      });
      const data = (await res.json()) as {
        cart?: CartSummaryDTO;
        error?: string;
      };
      if (!res.ok || !data.cart) {
        setError(data.error ?? "Failed to update cart.");
        return;
      }
      setCart(data.cart);
      window.dispatchEvent(
        new CustomEvent("vg-cart-updated", {
          detail: { count: data.cart.totalQuantity },
        })
      );
    } catch {
      setError("Network error while updating cart.");
    } finally {
      setBusyVariantId(null);
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d926a9]/30 bg-[#d926a9]/10 text-[#f472b6]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-brand-ink">
            Your shopping cart is empty
          </h1>
          <p className="mt-2 text-sm text-brand-ink-muted">
            Browse gaming peripherals, creator microphones, and everyday tech across Pakistan.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white hover:bg-brand-primary-hover"
          >
            Browse Gear
          </Link>
        </div>
      </div>
    );
  }

  const remainingForFreeShipping = Math.max(
    0,
    cart.freeShippingThresholdPkr - cart.subtotalPkr
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-brand-ink sm:text-2xl">
          Shopping Cart ({cart.totalQuantity})
        </h1>
        <Link
          href="/products"
          className="text-xs font-semibold text-brand-primary hover:underline"
        >
          Continue Shopping →
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {cart.hasOutOfStockItems && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          One or more items in your cart are now out of stock. Please remove them before proceeding to checkout.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="min-w-0 space-y-3 lg:col-span-8">
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-2xl border border-brand-border bg-brand-surface p-3.5 sm:flex-row sm:gap-4 sm:p-4"
            >
              <Link
                href={`/products/${item.productSlug}`}
                className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#131317] sm:h-24 sm:w-24"
              >
                <CategoryVisual
                  imageUrl={item.primaryImageUrl}
                  alt={item.productName}
                  categorySlug={item.categorySlug}
                  brandName={item.brandName}
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="text-sm font-semibold text-brand-ink hover:text-brand-primary sm:text-base"
                    >
                      {item.productName}
                    </Link>
                    <p className="shrink-0 text-sm font-bold text-brand-ink sm:text-base">
                      {formatPkr(item.lineTotalPkr)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs text-brand-ink-muted">
                    {item.variantTitle} · {formatPkr(item.unitPricePkr)} each
                  </p>
                  <div className="mt-2">
                    <AvailabilityBadge
                      status={item.availabilityStatus}
                      source={item.availabilitySource}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-xl border border-white/10 bg-[#131317]">
                    <button
                      type="button"
                      disabled={busyVariantId === item.variantId}
                      onClick={() => updateQty(item.variantId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="flex h-10 w-10 items-center justify-center text-white hover:bg-white/10"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[32px] text-center text-sm font-semibold text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={busyVariantId === item.variantId || item.quantity >= 20}
                      onClick={() => updateQty(item.variantId, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="flex h-10 w-10 items-center justify-center text-white hover:bg-white/10"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={busyVariantId === item.variantId}
                    onClick={() => updateQty(item.variantId, 0)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <aside className="min-w-0 rounded-2xl border border-brand-border bg-brand-surface p-5 lg:col-span-4 lg:self-start">
          <h2 className="text-base font-bold text-brand-ink">Order Summary</h2>

          {remainingForFreeShipping > 0 ? (
            <p className="mt-2 rounded-xl border border-[#d926a9]/30 bg-[#d926a9]/10 px-3 py-2 text-xs text-[#f472b6]">
              Add {formatPkr(remainingForFreeShipping)} more to unlock free nationwide shipping!
            </p>
          ) : (
            <p className="mt-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300">
              You unlocked free nationwide delivery!
            </p>
          )}

          {/* Promo Coupon Box */}
          <form onSubmit={applyCoupon} className="mt-4 flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Promo code (e.g. CREATOR10)"
              aria-label="Coupon code"
              className="min-h-[40px] flex-1 rounded-xl border border-white/10 bg-[#131317] px-3 text-xs uppercase text-white placeholder-gray-500 outline-none focus:border-[#d926a9]"
            />
            {cart.appliedCouponCode ? (
              <button
                type="button"
                disabled={couponBusy}
                onClick={removeCoupon}
                className="min-h-[40px] rounded-xl border border-rose-200 px-3 text-xs font-semibold text-rose-600"
              >
                Remove
              </button>
            ) : (
              <button
                type="submit"
                disabled={couponBusy || !couponInput.trim()}
                className="min-h-[40px] rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Apply
              </button>
            )}
          </form>
          {cart.couponError && (
            <p className="mt-1.5 text-xs text-rose-600">{cart.couponError}</p>
          )}

          <dl className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-brand-ink-muted">Subtotal</dt>
              <dd className="font-semibold text-brand-ink">
                {formatPkr(cart.subtotalPkr)}
              </dd>
            </div>
            {cart.discountPkr > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount ({cart.appliedCouponCode})</dt>
                <dd className="font-semibold">- {formatPkr(cart.discountPkr)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-brand-ink-muted">Delivery Fee</dt>
              <dd className="font-semibold text-brand-ink">
                {cart.shippingFeePkr === 0
                  ? "Free"
                  : formatPkr(cart.shippingFeePkr)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2.5 text-base font-bold text-brand-ink">
              <dt>Estimated Total</dt>
              <dd>{formatPkr(cart.totalPkr)}</dd>
            </div>
          </dl>

          {!cart.allowOnlinePrepayment && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Your cart includes an item awaiting supplier confirmation, so Cash on Delivery (COD) will be used at checkout.
            </p>
          )}

          <Link
            href={cart.hasOutOfStockItems ? "#" : "/checkout"}
            aria-disabled={cart.hasOutOfStockItems}
            className={`mt-5 flex min-h-[48px] w-full items-center justify-center rounded-xl text-sm font-semibold text-white transition ${
              cart.hasOutOfStockItems
                ? "pointer-events-none bg-slate-300 text-slate-600"
                : "bg-brand-primary hover:bg-brand-primary-hover"
            }`}
          >
            Proceed to Guest Checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}
