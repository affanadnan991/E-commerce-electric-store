import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CanvasLoader } from "@/components/experience/CanvasLoader";
import { HeroSection } from "@/components/experience/HeroSection";
import { ScrollRig } from "@/components/experience/ScrollRig";
import { ProductCard } from "@/components/storefront/ProductCard";
import { getStorefrontHomeData } from "@/modules/catalog/catalog.service";

export const dynamic = "force-dynamic";

export default async function StorefrontHomePage() {
  const hasGlbModel = fs.existsSync(
    path.join(process.cwd(), "public", "models", "headphone.glb")
  );
  const { featuredProducts } = await getStorefrontHomeData();

  return (
    <div className="relative">
      <CanvasLoader hasGlbModel={hasGlbModel} />

      <ScrollRig>
        <HeroSection />

        {featuredProducts.length > 0 && (
          <section className="relative z-20 mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="font-display text-lg uppercase tracking-[0.14em] text-[#f8fafc] sm:text-xl">
                Featured Hardware
              </h2>
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ff5fd2] hover:underline"
              >
                <span>Browse All</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}
      </ScrollRig>
    </div>
  );
}
