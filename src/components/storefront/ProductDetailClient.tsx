"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  Package,
  ShieldCheck,
  Truck,
  ZoomIn,
  X,
} from "lucide-react";
import { brandConfig, formatPkr } from "@/config/brand.config";
import { ProductDetailDTO } from "@/modules/catalog/catalog.types";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { CategoryVisual } from "./CategoryVisual";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  product: ProductDetailDTO;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariant.id);
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? defaultVariant;
  const activeMedia = product.media[selectedMediaIdx] ?? null;

  const hasDiscount =
    selectedVariant.compareAtPricePkr !== null &&
    selectedVariant.compareAtPricePkr > selectedVariant.sellingPricePkr;

  const whatsappUrl = `https://wa.me/${brandConfig.contact.whatsappNumber}?text=${encodeURIComponent(
    `Assalam-o-Alaikum, I want to inquire about "${product.name}" (SKU: ${selectedVariant.sku}).`
  )}`;

  async function handleAddToCart() {
    if (!selectedVariant.canPurchase || addingToCart) return;
    setAddingToCart(true);
    setCartError(null);
    try {
      const res = await fetch("/api/storefront/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: selectedVariant.id, quantity: 1 }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        cart?: { totalQuantity: number };
        error?: string;
      };
      if (!res.ok) {
        setCartError(data.error ?? "Could not add item to cart.");
        return;
      }
      window.dispatchEvent(
        new CustomEvent("vg-cart-updated", {
          detail: { count: data.cart?.totalQuantity ?? 1 },
        })
      );
      setAddedNotice("Added to your cart!");
      setTimeout(() => setAddedNotice(null), 5000);
    } catch {
      setCartError("Network error while updating cart.");
    } finally {
      setAddingToCart(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 md:pb-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-brand-ink-muted"
      >
        <Link href="/" className="hover:text-brand-primary">
          Home
        </Link>
        <span>/</span>
        <Link
          href={`/categories/${product.category.slug}`}
          className="hover:text-brand-primary"
        >
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-brand-ink">{product.name}</span>
      </nav>

      {/* Top Two-Column Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Media Gallery */}
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-brand-border bg-white">
            <CategoryVisual
              imageUrl={activeMedia?.url ?? null}
              alt={activeMedia?.altText ?? product.name}
              categorySlug={product.category.slug}
              brandName={product.brand.name}
              size="detail"
            />
            {activeMedia?.url && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom product image"
                className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/90 text-brand-ink shadow ring-1 ring-slate-200 hover:bg-white"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            )}
          </div>

          {product.media.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {product.media.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMediaIdx(idx)}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-white ${
                    idx === selectedMediaIdx
                      ? "border-brand-primary ring-2 ring-blue-100"
                      : "border-brand-border"
                  }`}
                >
                  <CategoryVisual
                    imageUrl={m.url}
                    alt={m.altText}
                    categorySlug={product.category.slug}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase & Trust Column */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
              {product.brand.name}
            </span>
            {product.modelNumber && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono text-slate-600">
                Model: {product.modelNumber}
              </span>
            )}
            <AvailabilityBadge
              status={selectedVariant.availabilityStatus}
              source={selectedVariant.availabilitySource}
            />
          </div>

          <h1 className="mt-2 text-xl font-bold leading-snug text-brand-ink sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-brand-ink-muted">
            {product.shortDescription}
          </p>

          {/* Price */}
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-extrabold text-brand-ink sm:text-3xl">
              {formatPkr(selectedVariant.sellingPricePkr)}
            </span>
            {hasDiscount && (
              <span className="text-base text-slate-400 line-through">
                {formatPkr(selectedVariant.compareAtPricePkr!)}
              </span>
            )}
          </div>

          {/* Honest Availability Explanation */}
          <div className="mt-4 rounded-xl border border-brand-border bg-slate-50 p-3.5 text-xs leading-relaxed text-brand-ink">
            {selectedVariant.availabilitySource === "CLIENT_PHYSICAL" && (
              <p>
                <strong>In Stock:</strong> Physically ready at our fulfillment desk ({selectedVariant.availablePhysicalQty} unit
                {selectedVariant.availablePhysicalQty === 1 ? "" : "s"} available). Dispatches fastest.
              </p>
            )}
            {selectedVariant.availabilitySource === "SUPPLIER_VERIFIED" && (
              <p>
                <strong>Available to Order:</strong> Recently confirmed with our verified distributor. Procured & quality-checked before dispatch ({product.deliveryEstimateMinDays}–{product.deliveryEstimateMaxDays} working days).
              </p>
            )}
            {selectedVariant.availabilitySource === "PENDING_VERIFICATION" && (
              <p className="text-amber-900">
                <strong>Availability Pending (COD Only):</strong> Supplier stock confirmation has expired or is pending manual check. You can place a Cash on Delivery order — we confirm stock before dispatch (online prepayment disabled until verified).
              </p>
            )}
            {selectedVariant.availabilityStatus === "OUT_OF_STOCK" && (
              <p className="text-slate-600">
                <strong>Currently Out of Stock:</strong> Unavailable at both our warehouse and active suppliers. Use WhatsApp below to request restock timing.
              </p>
            )}
          </div>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Variant · SKU: <span className="font-mono">{selectedVariant.sku}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const active = v.id === selectedVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`min-h-[42px] rounded-xl border px-3.5 text-sm font-medium transition ${
                        active
                          ? "border-brand-primary bg-blue-50 text-brand-primary ring-1 ring-brand-primary"
                          : "border-brand-border bg-white text-brand-ink hover:bg-slate-50"
                      }`}
                    >
                      {v.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Desktop / Tablet Primary CTAs */}
          <div className="mt-6 hidden flex-wrap gap-3 md:flex">
            <button
              type="button"
              disabled={!selectedVariant.canPurchase || addingToCart}
              onClick={handleAddToCart}
              className="min-h-[48px] flex-1 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white transition hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              {!selectedVariant.canPurchase
                ? "Out of Stock — Purchase Disabled"
                : addingToCart
                  ? "Adding..."
                  : "Add to Cart"}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-emerald-600 px-5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
            >
              Ask on WhatsApp
            </a>
          </div>

          {cartError && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {cartError}
            </div>
          )}

          {addedNotice && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <span>{addedNotice}</span>
              <div className="flex items-center gap-2">
                <Link href="/cart" className="font-bold underline">
                  View Cart
                </Link>
                <Link
                  href="/checkout"
                  className="rounded-lg bg-emerald-700 px-2.5 py-1 font-semibold text-white"
                >
                  Checkout
                </Link>
              </div>
            </div>
          )}

          {/* Product Trust Information Block */}
          <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-brand-border bg-brand-surface p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
              <div>
                <p className="font-semibold text-brand-ink">Condition</p>
                <p className="text-brand-ink-muted">
                  {product.condition.replace("_", " ")}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold text-brand-ink">Warranty</p>
                <p className="text-brand-ink-muted">
                  {product.warrantySummary ?? "Verified Seller Warranty"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
              <div>
                <p className="font-semibold text-brand-ink">Estimated Delivery</p>
                <p className="text-brand-ink-muted">
                  {product.deliveryEstimateMinDays}–{product.deliveryEstimateMaxDays} working days
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Package className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
              <div>
                <p className="font-semibold text-brand-ink">Return Policy</p>
                <p className="text-brand-ink-muted">
                  {product.returnPolicySummary ?? brandConfig.policies.returnSummary}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overview, Box Contents, Compatibility & Specifications */}
      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
            <h2 className="text-base font-bold text-brand-ink">
              Product Description
            </h2>
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-brand-ink-muted">
              {product.description}
            </p>

            {product.compatibilityNotes && (
              <div className="mt-4 rounded-xl bg-blue-50/70 p-3.5 text-xs text-brand-ink">
                <p className="font-semibold text-brand-primary">
                  Compatibility & Setup Notes
                </p>
                <p className="mt-1 leading-relaxed text-brand-ink-muted">
                  {product.compatibilityNotes}
                </p>
              </div>
            )}
          </section>

          {product.specGroups.length > 0 && (
            <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
              <h2 className="text-base font-bold text-brand-ink">
                Technical Specifications
              </h2>
              <div className="mt-4 space-y-5">
                {product.specGroups.map((group) => (
                  <div key={group.groupName}>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {group.groupName}
                    </h3>
                    <dl className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                      {group.items.map((spec) => (
                        <div
                          key={spec.specKey}
                          className="grid grid-cols-3 gap-2 px-3.5 py-2.5 text-xs sm:text-sm"
                        >
                          <dt className="font-medium text-brand-ink-muted">
                            {spec.specKey}
                          </dt>
                          <dd className="col-span-2 font-medium text-brand-ink">
                            {spec.specValue}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          {product.whatsInTheBox.length > 0 && (
            <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
              <h2 className="text-base font-bold text-brand-ink">
                What&apos;s Included in the Box
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-brand-ink-muted">
                {product.whatsInTheBox.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {product.creatorUseCases.length > 0 && (
            <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
              <h2 className="text-base font-bold text-brand-ink">
                Recommended For
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.creatorUseCases.map((u) => (
                  <Link
                    key={u}
                    href={`/products?useCase=${encodeURIComponent(u)}`}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-brand-ink hover:bg-blue-50 hover:text-brand-primary"
                  >
                    {u}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Compatible / Related Gear */}
      {product.relatedAccessories.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-brand-ink">
            Pair With Compatible Gear
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {product.relatedAccessories.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Add-to-Cart Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-brand-border bg-white/95 px-4 py-2.5 backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-brand-ink-muted">Price</p>
            <p className="text-base font-extrabold text-brand-ink">
              {formatPkr(selectedVariant.sellingPricePkr)}
            </p>
          </div>
          {selectedVariant.canPurchase ? (
            <button
              type="button"
              disabled={addingToCart}
              onClick={handleAddToCart}
              className="min-h-[46px] flex-1 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {addingToCart
                ? "Adding..."
                : addedNotice
                  ? "Added ✓"
                  : "Add to Cart"}
            </button>
          ) : (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white"
            >
              Out of Stock · Ask WhatsApp
            </a>
          )}
        </div>
      </div>

      {/* Image Zoom Lightbox */}
      {zoomOpen && activeMedia?.url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-ink"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeMedia.url}
            alt={activeMedia.altText}
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
