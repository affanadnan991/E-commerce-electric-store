import { prisma } from "@/lib/prisma";
import { computeVariantAvailability } from "@/modules/inventory/availability";

export interface ComparableProductDTO {
  id: string;
  name: string;
  slug: string;
  brandName: string;
  categoryName: string;
  categorySlug: string;
  sellingPricePkr: number;
  condition: string;
  warrantySummary: string | null;
  deliveryEstimate: string;
  compatibilityNotes: string | null;
  availabilityLabel: string;
  primaryImageUrl: string | null;
  specs: Array<{ specKey: string; specValue: string }>;
}

export interface ComparisonMatrix {
  products: ComparableProductDTO[];
  specKeys: string[];
  /** Map of specKey -> array of values aligned to `products` order */
  rows: Array<{
    specKey: string;
    values: Array<string | null>;
    hasDifference: boolean;
  }>;
}

export function buildComparisonMatrix(
  products: ComparableProductDTO[]
): ComparisonMatrix {
  const keySet = new Set<string>();
  for (const p of products) {
    for (const s of p.specs) {
      keySet.add(s.specKey);
    }
  }
  const specKeys = Array.from(keySet);

  const rows = specKeys.map((specKey) => {
    const values = products.map((p) => {
      const found = p.specs.find((s) => s.specKey === specKey);
      return found ? found.specValue : null;
    });
    const uniqueNonNull = new Set(values.filter((v) => v !== null));
    return {
      specKey,
      values,
      hasDifference: uniqueNonNull.size > 1 || (uniqueNonNull.size === 1 && values.some((v) => v === null)),
    };
  });

  return { products, specKeys, rows };
}

export async function getComparisonMatrixByIds(
  ids: string[]
): Promise<ComparisonMatrix> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean))).slice(0, 4);
  if (uniqueIds.length === 0) {
    return buildComparisonMatrix([]);
  }

  const rawProducts = await prisma.product.findMany({
    where: { id: { in: uniqueIds }, isPublished: true },
    include: {
      brand: true,
      category: true,
      media: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
      variants: {
        where: { isActive: true },
        orderBy: [{ isDefault: "desc" }, { sellingPricePkr: "asc" }],
        take: 1,
        include: {
          supplierLinks: {
            where: { supplier: { isActive: true } },
            select: {
              verificationStatus: true,
              lastSupplierQty: true,
              verificationExpiresAt: true,
            },
          },
        },
      },
      specifications: { orderBy: { sortOrder: "asc" } },
    },
  });

  const ordered = uniqueIds
    .map((id) => rawProducts.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.variants[0]));

  const dtos: ComparableProductDTO[] = ordered.map((p) => {
    const v = p.variants[0];
    const avail = computeVariantAvailability({
      isActive: v.isActive,
      physicalStockQty: v.physicalStockQty,
      reservedPhysicalQty: v.reservedPhysicalQty,
      availabilityOverride: v.availabilityOverride,
      supplierLinks: v.supplierLinks,
    });
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      brandName: p.brand.name,
      categoryName: p.category.name,
      categorySlug: p.category.slug,
      sellingPricePkr: v.sellingPricePkr,
      condition: p.condition.replaceAll("_", " "),
      warrantySummary: p.warrantySummary,
      deliveryEstimate: `${p.deliveryEstimateMinDays}–${p.deliveryEstimateMaxDays} working days`,
      compatibilityNotes: p.compatibilityNotes,
      availabilityLabel: avail.label,
      primaryImageUrl: p.media[0]?.url ?? null,
      specs: p.specifications.map((s) => ({
        specKey: s.specKey,
        specValue: s.specValue,
      })),
    };
  });

  return buildComparisonMatrix(dtos);
}
