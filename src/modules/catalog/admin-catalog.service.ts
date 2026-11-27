import { ProductCondition } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/audit.service";
import { computeVariantAvailability } from "@/modules/inventory/availability";

export async function getAdminCatalogData() {
  const [products, categories, brands, suppliers] = await Promise.all([
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        media: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
        variants: {
          include: {
            supplierLinks: {
              select: {
                verificationStatus: true,
                lastSupplierQty: true,
                verificationExpiresAt: true,
              },
            },
          },
        },
      },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.supplier.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return {
    products: products.map((p) => ({
      ...p,
      variants: p.variants.map((v) => ({
        ...v,
        availability: computeVariantAvailability({
          isActive: v.isActive && p.isPublished,
          physicalStockQty: v.physicalStockQty,
          reservedPhysicalQty: v.reservedPhysicalQty,
          availabilityOverride: v.availabilityOverride,
          supplierLinks: v.supplierLinks,
        }),
      })),
    })),
    categories,
    brands,
    suppliers,
  };
}

export async function createAdminProduct(
  actorUserId: string,
  input: {
    name: string;
    slug: string;
    modelNumber?: string;
    brandId: string;
    categoryId: string;
    shortDescription: string;
    description: string;
    condition: ProductCondition;
    warrantyDuration?: string;
    warrantyProvider?: string;
    sku: string;
    variantTitle: string;
    sellingPricePkr: number;
    compareAtPricePkr?: number | null;
    physicalStockQty: number;
    supplierId?: string;
    purchaseCostPkr?: number;
    imageUrl?: string;
    isPublished: boolean;
  }
) {
  const created = await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: input.name.trim(),
        slug: input.slug.trim().toLowerCase(),
        modelNumber: input.modelNumber?.trim() || null,
        brandId: input.brandId,
        categoryId: input.categoryId,
        shortDescription: input.shortDescription.trim(),
        description: input.description.trim(),
        condition: input.condition,
        warrantyDuration: input.warrantyDuration?.trim() || "1 Year",
        warrantyProvider: input.warrantyProvider?.trim() || "Seller Verified Warranty",
        warrantySummary: `${input.warrantyDuration?.trim() || "1 Year"} ${input.warrantyProvider?.trim() || "Seller Verified Warranty"}`,
        returnPolicySummary: "7-day replacement for defective or wrong item.",
        whatsInTheBox: [input.name.trim()],
        creatorUseCases: ["EVERYDAY"],
        isPublished: input.isPublished,
      },
    });

    const variant = await tx.productVariant.create({
      data: {
        productId: product.id,
        sku: input.sku.trim().toUpperCase(),
        title: input.variantTitle.trim(),
        sellingPricePkr: input.sellingPricePkr,
        compareAtPricePkr: input.compareAtPricePkr ?? null,
        physicalStockQty: input.physicalStockQty,
        isDefault: true,
        isActive: true,
      },
    });

    if (input.imageUrl?.trim()) {
      await tx.productMedia.create({
        data: {
          productId: product.id,
          url: input.imageUrl.trim(),
          altText: input.name.trim(),
          mediaType: "IMAGE",
          isPrimary: true,
        },
      });
    }

    if (input.supplierId && typeof input.purchaseCostPkr === "number") {
      await tx.productSupplier.create({
        data: {
          variantId: variant.id,
          supplierId: input.supplierId,
          isPrimary: true,
          purchaseCostPkr: input.purchaseCostPkr,
          verificationStatus: "UNCONFIRMED",
        },
      });
    }

    return product;
  });

  await recordAuditLog({
    actorUserId,
    action: "PRODUCT_CREATED",
    entityType: "Product",
    entityId: created.id,
    metadata: { name: created.name, sku: input.sku },
  });

  return created;
}

export async function toggleProductPublished(
  productId: string,
  actorUserId: string,
  isPublished: boolean
) {
  const updated = await prisma.product.update({
    where: { id: productId },
    data: { isPublished },
  });

  await recordAuditLog({
    actorUserId,
    action: isPublished ? "PRODUCT_PUBLISHED" : "PRODUCT_UNPUBLISHED",
    entityType: "Product",
    entityId: productId,
  });

  return updated;
}
