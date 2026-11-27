import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computeVariantAvailability } from "@/modules/inventory/availability";
import {
  CatalogSearchParams,
  CategorySummaryDTO,
  ProductCardDTO,
  ProductDetailDTO,
  ProductFilterFacets,
  ProductSearchResult,
  ProductSortOption,
} from "./catalog.types";
import { findTypoSuggestion, scoreSearchMatch } from "./typo";

const productListingInclude = {
  brand: true,
  category: true,
  media: {
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
  },
  variants: {
    where: { isActive: true },
    orderBy: [{ isDefault: "desc" as const }, { sellingPricePkr: "asc" as const }],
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
  specifications: {
    orderBy: { sortOrder: "asc" as const },
  },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof productListingInclude;
}>;

export function toProductCardDTO(product: ProductWithRelations): ProductCardDTO | null {
  const defaultVariant = product.variants[0];
  if (!defaultVariant) return null;

  const availability = computeVariantAvailability({
    isActive: defaultVariant.isActive,
    physicalStockQty: defaultVariant.physicalStockQty,
    reservedPhysicalQty: defaultVariant.reservedPhysicalQty,
    availabilityOverride: defaultVariant.availabilityOverride,
    supplierLinks: defaultVariant.supplierLinks,
  });

  const primaryMedia = product.media[0];
  const firstSpec = product.specifications[0];

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    modelNumber: product.modelNumber,
    shortDescription: product.shortDescription,
    category: {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug,
    },
    brand: {
      id: product.brand.id,
      name: product.brand.name,
      slug: product.brand.slug,
    },
    defaultVariantId: defaultVariant.id,
    sellingPricePkr: defaultVariant.sellingPricePkr,
    compareAtPricePkr: defaultVariant.compareAtPricePkr,
    primaryImageUrl: primaryMedia?.url ?? null,
    primaryImageAlt: primaryMedia?.altText ?? product.name,
    availabilityStatus: availability.status,
    availabilityLabel: availability.label,
    availabilitySource: availability.source,
    canPurchase: availability.canPurchase,
    allowOnlinePrepayment: availability.allowOnlinePrepayment,
    creatorUseCases: product.creatorUseCases,
    warrantySummary: product.warrantySummary,
    highlightSpec: firstSpec ? `${firstSpec.specKey}: ${firstSpec.specValue}` : null,
  };
}

function buildSearchableText(product: ProductWithRelations): string {
  const specText = product.specifications
    .map((s) => `${s.specKey} ${s.specValue}`)
    .join(" ");
  const skuText = product.variants.map((v) => `${v.sku} ${v.title}`).join(" ");
  return [
    product.name,
    product.modelNumber ?? "",
    product.shortDescription,
    product.brand.name,
    product.category.name,
    product.creatorUseCases.join(" "),
    specText,
    skuText,
  ].join(" ");
}

function buildVocabulary(products: ProductWithRelations[]): string[] {
  const set = new Set<string>();
  for (const p of products) {
    const raw = `${p.name} ${p.brand.name} ${p.category.name}`;
    for (const token of raw.split(/[^a-zA-Z0-9]+/)) {
      if (token.length >= 3) set.add(token.toLowerCase());
    }
  }
  return Array.from(set);
}

/**
 * Pure filtering, typo-tolerant search, facet building, and sorting
 * so both DB queries and unit tests share exact deterministic behavior.
 */
export function filterAndSortCatalogProducts(
  rawProducts: ProductWithRelations[],
  params: CatalogSearchParams
): ProductSearchResult {
  const baseCards: Array<{
    raw: ProductWithRelations;
    card: ProductCardDTO;
    searchScore: number;
  }> = [];

  for (const raw of rawProducts) {
    const card = toProductCardDTO(raw);
    if (!card) continue;

    if (params.categorySlug && card.category.slug !== params.categorySlug) {
      continue;
    }

    const searchScore = params.q
      ? scoreSearchMatch(params.q, buildSearchableText(raw))
      : 1;

    if (params.q && searchScore === 0) {
      continue;
    }

    baseCards.push({ raw, card, searchScore });
  }

  // Facets calculated before brand/price/spec narrowing (or after category + query)
  const brandCount = new Map<string, { id: string; name: string; slug: string; count: number }>();
  const categoryCount = new Map<string, { id: string; name: string; slug: string; count: number }>();
  const specMap = new Map<string, Map<string, number>>();
  let minAvailablePricePkr = Infinity;
  let maxAvailablePricePkr = 0;

  for (const { raw, card } of baseCards) {
    const b = brandCount.get(card.brand.slug) ?? {
      ...card.brand,
      count: 0,
    };
    b.count += 1;
    brandCount.set(card.brand.slug, b);

    const c = categoryCount.get(card.category.slug) ?? {
      ...card.category,
      count: 0,
    };
    c.count += 1;
    categoryCount.set(card.category.slug, c);

    minAvailablePricePkr = Math.min(minAvailablePricePkr, card.sellingPricePkr);
    maxAvailablePricePkr = Math.max(maxAvailablePricePkr, card.sellingPricePkr);

    for (const spec of raw.specifications) {
      if (!spec.isFilterable) continue;
      if (!specMap.has(spec.specKey)) {
        specMap.set(spec.specKey, new Map());
      }
      const valueMap = specMap.get(spec.specKey)!;
      valueMap.set(spec.specValue, (valueMap.get(spec.specValue) ?? 0) + 1);
    }
  }

  const facets: ProductFilterFacets = {
    brands: Array.from(brandCount.values()).sort((a, b) => a.name.localeCompare(b.name)),
    categories: Array.from(categoryCount.values()).sort((a, b) => a.name.localeCompare(b.name)),
    specs: Array.from(specMap.entries()).map(([specKey, values]) => ({
      specKey,
      values: Array.from(values.entries()).map(([value, count]) => ({ value, count })),
    })),
    minAvailablePricePkr: minAvailablePricePkr === Infinity ? 0 : minAvailablePricePkr,
    maxAvailablePricePkr,
  };

  // Apply attribute, brand, price, useCase, and availability filters
  let filtered = baseCards.filter(({ raw, card }) => {
    if (params.brandSlug && card.brand.slug !== params.brandSlug) {
      return false;
    }
    if (
      params.useCase &&
      !card.creatorUseCases.includes(params.useCase.toUpperCase())
    ) {
      return false;
    }
    if (
      typeof params.minPrice === "number" &&
      card.sellingPricePkr < params.minPrice
    ) {
      return false;
    }
    if (
      typeof params.maxPrice === "number" &&
      card.sellingPricePkr > params.maxPrice
    ) {
      return false;
    }
    if (params.inStockOnly && card.availabilityStatus === "OUT_OF_STOCK") {
      return false;
    }
    if (params.specFilters) {
      for (const [key, expectedValue] of Object.entries(params.specFilters)) {
        if (!expectedValue) continue;
        const hasMatch = raw.specifications.some(
          (s) =>
            s.specKey.toLowerCase() === key.toLowerCase() &&
            s.specValue.toLowerCase() === expectedValue.toLowerCase()
        );
        if (!hasMatch) return false;
      }
    }
    return true;
  });

  const sort: ProductSortOption = params.sort ?? "featured";
  filtered = filtered.sort((a, b) => {
    if (params.q && b.searchScore !== a.searchScore) {
      return b.searchScore - a.searchScore;
    }
    if (sort === "price_asc") {
      return a.card.sellingPricePkr - b.card.sellingPricePkr;
    }
    if (sort === "price_desc") {
      return b.card.sellingPricePkr - a.card.sellingPricePkr;
    }
    if (sort === "newest") {
      return b.raw.createdAt.getTime() - a.raw.createdAt.getTime();
    }
    // featured default: featured first, in-stock before out-of-stock
    if (a.raw.isFeatured !== b.raw.isFeatured) {
      return a.raw.isFeatured ? -1 : 1;
    }
    if (a.card.canPurchase !== b.card.canPurchase) {
      return a.card.canPurchase ? -1 : 1;
    }
    return b.raw.createdAt.getTime() - a.raw.createdAt.getTime();
  });

  const didYouMean =
    params.q && filtered.length === 0
      ? findTypoSuggestion(params.q, buildVocabulary(rawProducts))
      : null;

  return {
    products: filtered.map((item) => item.card),
    facets,
    didYouMean,
    totalCount: filtered.length,
  };
}

export async function getActiveCategories(): Promise<CategorySummaryDTO[]> {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: {
        select: { products: { where: { isPublished: true } } },
      },
    },
  });

  return categories.map((c) => {
    const schema = c.filterSchema as { facets?: string[] } | null;
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      productCount: c._count.products,
      facetKeys: Array.isArray(schema?.facets) ? schema.facets : [],
    };
  });
}

export async function getStorefrontHomeData() {
  const [categories, rawProducts] = await Promise.all([
    getActiveCategories(),
    prisma.product.findMany({
      where: { isPublished: true },
      include: productListingInclude,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const allCards = rawProducts
    .map(toProductCardDTO)
    .filter((c): c is ProductCardDTO => c !== null);

  const featuredProducts = allCards.slice(0, 8);
  const creatorGearProducts = allCards
    .filter((p) =>
      p.creatorUseCases.some((u) =>
        ["YOUTUBE", "PODCAST", "STREAMING"].includes(u)
      )
    )
    .slice(0, 4);

  return {
    categories,
    featuredProducts,
    creatorGearProducts,
  };
}

export async function searchCatalogProducts(
  params: CatalogSearchParams
): Promise<ProductSearchResult> {
  const rawProducts = await prisma.product.findMany({
    where: { isPublished: true },
    include: productListingInclude,
  });

  return filterAndSortCatalogProducts(rawProducts, params);
}

export async function getAutocompleteResults(query: string) {
  const trimmed = query.trim();
  if (!trimmed) {
    return { products: [], categories: [], didYouMean: null };
  }

  const [categories, searchResult] = await Promise.all([
    prisma.category.findMany({
      where: {
        isActive: true,
        name: { contains: trimmed, mode: "insensitive" },
      },
      select: { id: true, name: true, slug: true },
      take: 4,
    }),
    searchCatalogProducts({ q: trimmed }),
  ]);

  return {
    products: searchResult.products.slice(0, 5),
    categories,
    didYouMean: searchResult.didYouMean,
  };
}

export async function getProductDetailBySlug(
  slug: string
): Promise<ProductDetailDTO | null> {
  const product = await prisma.product.findFirst({
    where: { slug, isPublished: true },
    include: {
      brand: true,
      category: true,
      media: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      variants: {
        where: { isActive: true },
        orderBy: [{ isDefault: "desc" }, { sellingPricePkr: "asc" }],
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
      specifications: {
        orderBy: { sortOrder: "asc" },
      },
      relatedFrom: {
        where: {
          relationType: "COMPATIBLE_ACCESSORY",
          relatedProduct: { isPublished: true },
        },
        include: {
          relatedProduct: {
            include: productListingInclude,
          },
        },
      },
    },
  });

  if (!product || product.variants.length === 0) return null;

  const variants = product.variants.map((v) => {
    const availability = computeVariantAvailability({
      isActive: v.isActive,
      physicalStockQty: v.physicalStockQty,
      reservedPhysicalQty: v.reservedPhysicalQty,
      availabilityOverride: v.availabilityOverride,
      supplierLinks: v.supplierLinks,
    });

    return {
      id: v.id,
      sku: v.sku,
      title: v.title,
      attributes: (v.attributes as Record<string, string> | null) ?? null,
      sellingPricePkr: v.sellingPricePkr,
      compareAtPricePkr: v.compareAtPricePkr,
      isDefault: v.isDefault,
      availabilityStatus: availability.status,
      availabilityLabel: availability.label,
      availabilitySource: availability.source,
      canPurchase: availability.canPurchase,
      allowOnlinePrepayment: availability.allowOnlinePrepayment,
      availablePhysicalQty: availability.availablePhysicalQty,
    };
  });

  const groupMap = new Map<
    string,
    Array<{ specKey: string; specValue: string }>
  >();
  for (const spec of product.specifications) {
    if (!groupMap.has(spec.groupName)) {
      groupMap.set(spec.groupName, []);
    }
    groupMap.get(spec.groupName)!.push({
      specKey: spec.specKey,
      specValue: spec.specValue,
    });
  }

  let relatedAccessories = product.relatedFrom
    .map((r) => toProductCardDTO(r.relatedProduct))
    .filter((c): c is ProductCardDTO => c !== null);

  // Fallback: show other published products from the same category or everyday accessories
  if (relatedAccessories.length === 0) {
    const fallbackProducts = await prisma.product.findMany({
      where: {
        isPublished: true,
        id: { not: product.id },
      },
      include: productListingInclude,
      take: 4,
      orderBy: { isFeatured: "desc" },
    });
    relatedAccessories = fallbackProducts
      .map(toProductCardDTO)
      .filter((c): c is ProductCardDTO => c !== null)
      .slice(0, 3);
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    modelNumber: product.modelNumber,
    shortDescription: product.shortDescription,
    description: product.description,
    condition: product.condition,
    warrantyProvider: product.warrantyProvider,
    warrantyDuration: product.warrantyDuration,
    warrantySummary: product.warrantySummary,
    returnPolicySummary: product.returnPolicySummary,
    whatsInTheBox: product.whatsInTheBox,
    creatorUseCases: product.creatorUseCases,
    compatibilityNotes: product.compatibilityNotes,
    deliveryEstimateMinDays: product.deliveryEstimateMinDays,
    deliveryEstimateMaxDays: product.deliveryEstimateMaxDays,
    category: {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug,
    },
    brand: {
      id: product.brand.id,
      name: product.brand.name,
      slug: product.brand.slug,
    },
    media: product.media.map((m) => ({
      id: m.id,
      url: m.url,
      altText: m.altText,
      mediaType: m.mediaType,
      isPrimary: m.isPrimary,
    })),
    variants,
    specGroups: Array.from(groupMap.entries()).map(([groupName, items]) => ({
      groupName,
      items,
    })),
    relatedAccessories,
  };
}
