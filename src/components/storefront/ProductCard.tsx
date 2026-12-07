import Link from "next/link";
import { formatPkr } from "@/config/brand.config";
import { ProductCardDTO } from "@/modules/catalog/catalog.types";
import { CategoryVisual } from "./CategoryVisual";
import { CompareToggleButton } from "./CompareToggleButton";

interface ProductCardProps {
  product: ProductCardDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const hasDiscount =
    product.compareAtPricePkr !== null &&
    product.compareAtPricePkr > product.sellingPricePkr;

  const discountPct = hasDiscount
    ? Math.round(
        ((product.compareAtPricePkr! - product.sellingPricePkr) /
          product.compareAtPricePkr!) *
          100
      )
    : 0;

  return (
    <div className="vg-card group flex flex-col overflow-hidden rounded-2xl transition hover:border-[#d926a9]/55 hover:shadow-xl hover:shadow-[#d926a9]/10">
      <Link href={`/products/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/10 bg-[#131317]">
          <CategoryVisual
            imageUrl={product.primaryImageUrl}
            alt={product.primaryImageAlt}
            categorySlug={product.category.slug}
            brandName={product.brand.name}
          />
          {hasDiscount && (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-[#d926a9] px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
              -{discountPct}%
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              {product.brand.name}
            </p>
            <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-white transition group-hover:text-[#f472b6]">
              {product.name}
            </h3>
            {product.highlightSpec && (
              <p className="mt-1.5 line-clamp-1 text-xs text-gray-400">
                {product.highlightSpec}
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-2 pt-1">
            <span className="text-base font-bold text-white">
              {formatPkr(product.sellingPricePkr)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-gray-500 line-through">
                {formatPkr(product.compareAtPricePkr!)}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="border-t border-white/10 px-3.5 py-2 sm:px-4">
        <CompareToggleButton
          productId={product.id}
          productName={product.name}
          productSlug={product.slug}
        />
      </div>
    </div>
  );
}
