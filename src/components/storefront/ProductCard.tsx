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
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-brand-surface transition hover:border-blue-300 hover:shadow-md">
      <Link href={`/products/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-slate-100 bg-slate-50">
          <CategoryVisual
            imageUrl={product.primaryImageUrl}
            alt={product.primaryImageAlt}
            categorySlug={product.category.slug}
            brandName={product.brand.name}
          />
          {hasDiscount && (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">
              -{discountPct}%
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink-muted">
              {product.brand.name}
            </p>
            <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-brand-ink group-hover:text-brand-primary">
              {product.name}
            </h3>
            {product.highlightSpec && (
              <p className="mt-1.5 line-clamp-1 text-xs text-brand-ink-muted">
                {product.highlightSpec}
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-2 pt-1">
            <span className="text-base font-bold text-brand-ink">
              {formatPkr(product.sellingPricePkr)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">
                {formatPkr(product.compareAtPricePkr!)}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="border-t border-slate-100 px-3.5 py-2 sm:px-4">
        <CompareToggleButton
          productId={product.id}
          productName={product.name}
          productSlug={product.slug}
        />
      </div>
    </div>
  );
}
