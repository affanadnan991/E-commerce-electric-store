import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brandConfig } from "@/config/brand.config";
import { trackAnalyticsEvent } from "@/modules/analytics/analytics.service";
import { getProductDetailBySlug } from "@/modules/catalog/catalog.service";
import { getApprovedProductReviews } from "@/modules/reviews/reviews.service";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { ProductReviewsSection } from "@/components/storefront/ProductReviewsSection";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  return {
    title: product.name,
    description: product.shortDescription,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);
  if (!product) {
    notFound();
  }

  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0];

  const [reviewData] = await Promise.all([
    getApprovedProductReviews(product.id),
    trackAnalyticsEvent({
      eventType: "PRODUCT_VIEW",
      productId: product.id,
    }),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: defaultVariant.sku,
    mpn: product.modelNumber ?? defaultVariant.sku,
    brand: {
      "@type": "Brand",
      name: product.brand.name,
    },
    description: product.shortDescription,
    offers: {
      "@type": "Offer",
      priceCurrency: brandConfig.currency.code,
      price: defaultVariant.sellingPricePkr,
      availability:
        defaultVariant.availabilityStatus === "OUT_OF_STOCK"
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient product={product} />
      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <ProductReviewsSection
          productId={product.id}
          initialReviews={reviewData.reviews}
          initialAverageRating={reviewData.averageRating}
          initialTotalCount={reviewData.totalCount}
        />
      </div>
    </>
  );
}
