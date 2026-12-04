import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/audit.service";
import { computeVariantAvailability } from "@/modules/inventory/availability";

export async function listPublishedBundles() {
  const bundles = await prisma.productBundle.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                include: {
                  brand: true,
                  category: true,
                  media: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
                },
              },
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
        },
      },
    },
  });

  return bundles.map((b) => {
    const items = b.items.map((bi) => {
      const v = bi.variant;
      const avail = computeVariantAvailability({
        isActive: v.isActive && v.product.isPublished,
        physicalStockQty: v.physicalStockQty,
        reservedPhysicalQty: v.reservedPhysicalQty,
        availabilityOverride: v.availabilityOverride,
        supplierLinks: v.supplierLinks,
      });
      return {
        variantId: v.id,
        productName: v.product.name,
        productSlug: v.product.slug,
        variantTitle: v.title,
        brandName: v.product.brand.name,
        categorySlug: v.product.category.slug,
        imageUrl: v.product.media[0]?.url ?? null,
        quantity: bi.quantity,
        unitPricePkr: v.sellingPricePkr,
        canPurchase: avail.canPurchase,
      };
    });

    const regularTotalPkr = items.reduce(
      (sum, i) => sum + i.unitPricePkr * i.quantity,
      0
    );
    const savingsPkr = Math.max(0, regularTotalPkr - b.bundlePricePkr);

    return {
      id: b.id,
      name: b.name,
      slug: b.slug,
      useCase: b.useCase,
      description: b.description,
      bundlePricePkr: b.bundlePricePkr,
      regularTotalPkr,
      savingsPkr,
      allItemsPurchasable: items.length > 0 && items.every((i) => i.canPurchase),
      items,
    };
  });
}

export async function listAllAdminBundles() {
  return prisma.productBundle.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          variant: {
            select: {
              sku: true,
              title: true,
              sellingPricePkr: true,
              product: { select: { name: true } },
            },
          },
        },
      },
    },
  });
}

export async function createAdminBundle(
  actorUserId: string,
  input: {
    name: string;
    slug: string;
    useCase: string;
    description: string;
    bundlePricePkr: number;
    variantIds: string[];
  }
) {
  const created = await prisma.productBundle.create({
    data: {
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      useCase: input.useCase,
      description: input.description.trim(),
      bundlePricePkr: input.bundlePricePkr,
      isPublished: true,
      items: {
        create: input.variantIds.map((variantId) => ({ variantId, quantity: 1 })),
      },
    },
  });

  await recordAuditLog({
    actorUserId,
    action: "BUNDLE_CREATED",
    entityType: "ProductBundle",
    entityId: created.id,
    metadata: { name: created.name, bundlePricePkr: created.bundlePricePkr },
  });

  return created;
}
