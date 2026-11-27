import Link from "next/link";
import { ShieldCheck, Smartphone, Truck, Zap } from "lucide-react";
import { brandConfig, formatPkr } from "@/config/brand.config";
import { getStorefrontHomeData } from "@/modules/catalog/catalog.service";
import { ProductCard } from "@/components/storefront/ProductCard";

export const dynamic = "force-dynamic";

const CREATOR_LANES = [
  {
    key: "GAMING",
    title: "Gaming Gear",
    desc: "Mice, mechanical keyboards, headsets & high-Hz monitors.",
  },
  {
    key: "YOUTUBE",
    title: "YouTube & Podcast",
    desc: "Dynamic USB/XLR mics, crisp audio & studio essentials.",
  },
  {
    key: "STREAMING",
    title: "Live Streaming",
    desc: "Low-latency headsets, capture & creator setup gear.",
  },
  {
    key: "EVERYDAY",
    title: "Everyday Tech",
    desc: "GaN fast chargers, USB-C power & reliable accessories.",
  },
];

export default async function StorefrontHomePage() {
  const { categories, featuredProducts, creatorGearProducts } =
    await getStorefrontHomeData();

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Mobile-First Hero */}
      <section className="overflow-hidden rounded-3xl bg-slate-900 px-5 py-8 text-white shadow-sm sm:px-10 sm:py-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-cyan-300 ring-1 ring-inset ring-cyan-400/30">
          <Zap className="h-3.5 w-3.5" />
          Cash on Delivery & Verified Gear Across Pakistan
        </span>
        <h1 className="mt-4 max-w-2xl text-2xl font-extrabold tracking-tight sm:text-4xl">
          {brandConfig.tagline}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Authentic gaming peripherals, creator microphones, monitors, and everyday tech — verified before dispatch with clear warranty terms.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/products"
            className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition hover:bg-brand-primary-hover"
          >
            Shop All Gear
          </Link>
          <Link
            href="/products?useCase=YOUTUBE"
            className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Explore Creator Gear
          </Link>
        </div>
      </section>

      {/* Trust Pillars */}
      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-3.5">
          <ShieldCheck className="h-5 w-5 text-brand-primary" />
          <p className="mt-2 text-xs font-bold text-brand-ink">Pre-Dispatch QA</p>
          <p className="mt-0.5 text-[11px] text-brand-ink-muted">
            Inspected & verified before shipping.
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-3.5">
          <Truck className="h-5 w-5 text-brand-primary" />
          <p className="mt-2 text-xs font-bold text-brand-ink">Nationwide COD</p>
          <p className="mt-0.5 text-[11px] text-brand-ink-muted">
            Free delivery over {formatPkr(brandConfig.shipping.freeShippingThresholdPkr)}.
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-3.5">
          <Smartphone className="h-5 w-5 text-brand-primary" />
          <p className="mt-2 text-xs font-bold text-brand-ink">WhatsApp Support</p>
          <p className="mt-0.5 text-[11px] text-brand-ink-muted">
            Fast compatibility help before buying.
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-3.5">
          <Zap className="h-5 w-5 text-brand-primary" />
          <p className="mt-2 text-xs font-bold text-brand-ink">Clear Warranty</p>
          <p className="mt-0.5 text-[11px] text-brand-ink-muted">
            Honest warranty & 7-day return policy.
          </p>
        </div>
      </section>

      {/* Shop By Department */}
      <section className="mt-9">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-brand-ink sm:text-xl">
            Shop by Category
          </h2>
          <Link
            href="/products"
            className="text-xs font-semibold text-brand-primary hover:underline"
          >
            View All →
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="flex flex-col justify-between rounded-2xl border border-brand-border bg-brand-surface p-4 transition hover:border-blue-300 hover:shadow-sm"
            >
              <div>
                <p className="text-sm font-bold text-brand-ink">{cat.name}</p>
                {cat.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-brand-ink-muted">
                    {cat.description}
                  </p>
                )}
              </div>
              <p className="mt-3 text-[11px] font-semibold text-brand-primary">
                {cat.productCount} {cat.productCount === 1 ? "item" : "items"} →
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-brand-ink sm:text-xl">
            Featured Tech & Accessories
          </h2>
          <Link
            href="/products"
            className="text-xs font-semibold text-brand-primary hover:underline"
          >
            Browse Catalog →
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Audience Positioning Lanes (Gamers, Creators & Everyday Buyers) */}
      <section className="mt-10">
        <h2 className="text-lg font-bold text-brand-ink sm:text-xl">
          Built for Your Setup
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CREATOR_LANES.map((lane) => (
            <Link
              key={lane.key}
              href={`/products?useCase=${lane.key}`}
              className="rounded-2xl border border-brand-border bg-brand-surface p-4 transition hover:border-blue-300 hover:shadow-sm"
            >
              <p className="text-sm font-bold text-brand-ink">{lane.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-brand-ink-muted">
                {lane.desc}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Creator Spotlight */}
      {creatorGearProducts.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-brand-ink sm:text-xl">
              Creator & Streaming Essentials
            </h2>
            <Link
              href="/products?useCase=STREAMING"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              See More →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {creatorGearProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
