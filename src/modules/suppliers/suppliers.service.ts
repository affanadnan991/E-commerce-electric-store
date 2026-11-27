import { SupplierVerificationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/audit.service";
import { computeVariantAvailability } from "@/modules/inventory/availability";

export async function getDualInventoryAndSuppliersData(
  includeSupplierCosts: boolean
) {
  const now = new Date();

  const [variants, suppliers, recentLedger] = await Promise.all([
    prisma.productVariant.findMany({
      orderBy: [{ product: { name: "asc" } }, { title: "asc" }],
      include: {
        product: { select: { id: true, name: true, slug: true, isPublished: true } },
        supplierLinks: {
          include: {
            supplier: true,
            priceHistory: { orderBy: { createdAt: "desc" }, take: 3 },
          },
          orderBy: [{ isPrimary: "desc" }],
        },
      },
    }),
    prisma.supplier.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { productLinks: true } } },
    }),
    prisma.inventoryLedger.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        variant: { select: { sku: true, product: { select: { name: true } } } },
        actorUser: { select: { name: true } },
      },
    }),
  ]);

  return {
    variants: variants.map((v) => {
      const availability = computeVariantAvailability({
        isActive: v.isActive && v.product.isPublished,
        physicalStockQty: v.physicalStockQty,
        reservedPhysicalQty: v.reservedPhysicalQty,
        availabilityOverride: v.availabilityOverride,
        supplierLinks: v.supplierLinks,
        now,
      });

      return {
        id: v.id,
        sku: v.sku,
        title: v.title,
        productId: v.product.id,
        productName: v.product.name,
        productSlug: v.product.slug,
        sellingPricePkr: v.sellingPricePkr,
        physicalStockQty: v.physicalStockQty,
        reservedPhysicalQty: v.reservedPhysicalQty,
        availablePhysicalQty: Math.max(0, v.physicalStockQty - v.reservedPhysicalQty),
        lowStockThreshold: v.lowStockThreshold,
        availabilityStatus: availability.status,
        availabilityLabel: availability.label,
        supplierLinks: v.supplierLinks.map((sl) => {
          const isExpired =
            sl.verificationStatus === "EXPIRED" ||
            (sl.verificationStatus === "CONFIRMED" &&
              (sl.verificationExpiresAt === null || sl.verificationExpiresAt <= now));

          return {
            id: sl.id,
            supplierId: sl.supplierId,
            supplierName: sl.supplier.name,
            supplierWhatsapp: sl.supplier.whatsapp,
            supplierCity: sl.supplier.city,
            isPrimary: sl.isPrimary,
            lastSupplierQty: sl.lastSupplierQty,
            effectiveStatus: isExpired ? "EXPIRED" : sl.verificationStatus,
            lastVerifiedAt: sl.lastVerifiedAt,
            verificationExpiresAt: sl.verificationExpiresAt,
            expiryHours: sl.expiryHours,
            costChangeAlert: sl.costChangeAlert,
            purchaseCostPkr: includeSupplierCosts ? sl.purchaseCostPkr : null,
            lastVerifiedCostPkr: includeSupplierCosts ? sl.lastVerifiedCostPkr : null,
            priceHistory: includeSupplierCosts ? sl.priceHistory : [],
          };
        }),
      };
    }),
    suppliers,
    recentLedger,
  };
}

export async function createSupplierProfile(
  actorUserId: string,
  input: {
    name: string;
    contactName?: string;
    phone: string;
    whatsapp?: string;
    city: string;
    leadTimeMinDays: number;
    leadTimeMaxDays: number;
    reliabilityNotes?: string;
  }
) {
  const supplier = await prisma.supplier.create({
    data: {
      name: input.name.trim(),
      contactName: input.contactName?.trim() || null,
      phone: input.phone.trim(),
      whatsapp: input.whatsapp?.trim() || null,
      city: input.city.trim(),
      leadTimeMinDays: input.leadTimeMinDays,
      leadTimeMaxDays: input.leadTimeMaxDays,
      reliabilityNotes: input.reliabilityNotes?.trim() || null,
    },
  });

  await recordAuditLog({
    actorUserId,
    action: "SUPPLIER_CREATED",
    entityType: "Supplier",
    entityId: supplier.id,
    metadata: { name: supplier.name, city: supplier.city },
  });

  return supplier;
}

export async function verifySupplierStockAndPrice(
  productSupplierId: string,
  actorUserId: string,
  input: {
    verificationStatus: SupplierVerificationStatus;
    lastSupplierQty: number;
    purchaseCostPkr?: number;
    expiryHours: number;
    notes?: string;
  }
) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.productSupplier.findUnique({
      where: { id: productSupplierId },
    });
    if (!existing) throw new Error("Supplier product link not found.");

    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + input.expiryHours * 60 * 60 * 1000
    );

    const nextCost = input.purchaseCostPkr ?? existing.purchaseCostPkr;
    const costIncreased = nextCost > existing.purchaseCostPkr;

    if (nextCost !== existing.purchaseCostPkr) {
      await tx.supplierPriceHistory.create({
        data: {
          productSupplierId,
          oldCostPkr: existing.purchaseCostPkr,
          newCostPkr: nextCost,
          changedByUserId: actorUserId,
          note: input.notes ?? "Updated during supplier verification",
        },
      });
    }

    const updated = await tx.productSupplier.update({
      where: { id: productSupplierId },
      data: {
        verificationStatus: input.verificationStatus,
        lastSupplierQty: input.lastSupplierQty,
        purchaseCostPkr: nextCost,
        lastVerifiedCostPkr: nextCost,
        lastVerifiedAt: now,
        verificationExpiresAt: expiresAt,
        expiryHours: input.expiryHours,
        costChangeAlert: costIncreased ? true : false,
        notes: input.notes ?? existing.notes,
      },
    });

    await tx.inventoryLedger.create({
      data: {
        variantId: existing.variantId,
        layer: "SUPPLIER_VERIFIED",
        deltaQty: input.lastSupplierQty - existing.lastSupplierQty,
        previousQty: existing.lastSupplierQty,
        newQty: input.lastSupplierQty,
        reason: "SUPPLIER_VERIFY",
        actorUserId,
        note: `Verified ${input.verificationStatus} (${input.expiryHours}h expiry)`,
      },
    });

    return updated;
  });

  await recordAuditLog({
    actorUserId,
    action: "SUPPLIER_STOCK_VERIFIED",
    entityType: "ProductSupplier",
    entityId: productSupplierId,
    metadata: input,
  });

  return result;
}

export async function adjustClientPhysicalStock(
  variantId: string,
  actorUserId: string,
  input: { deltaQty: number; note: string }
) {
  const updated = await prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant) throw new Error("Variant not found.");

    const nextPhysical = variant.physicalStockQty + input.deltaQty;
    if (nextPhysical < variant.reservedPhysicalQty) {
      throw new Error(
        `Cannot reduce physical stock below reserved quantity (${variant.reservedPhysicalQty}).`
      );
    }

    const next = await tx.productVariant.update({
      where: { id: variantId },
      data: { physicalStockQty: nextPhysical },
    });

    await tx.inventoryLedger.create({
      data: {
        variantId,
        layer: "CLIENT_PHYSICAL",
        deltaQty: input.deltaQty,
        previousQty: variant.physicalStockQty,
        newQty: nextPhysical,
        reason: "MANUAL_ADJUST",
        actorUserId,
        note: input.note.trim(),
      },
    });

    return next;
  });

  await recordAuditLog({
    actorUserId,
    action: "PHYSICAL_STOCK_ADJUSTED",
    entityType: "ProductVariant",
    entityId: variantId,
    metadata: input,
  });

  return updated;
}
