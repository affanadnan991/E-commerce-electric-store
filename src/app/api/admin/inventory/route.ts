import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAuthRouteError,
  requirePermission,
} from "@/modules/rbac/guard";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import {
  adjustClientPhysicalStock,
  createSupplierProfile,
  getDualInventoryAndSuppliersData,
  verifySupplierStockAndPrice,
} from "@/modules/suppliers/suppliers.service";

export async function GET() {
  try {
    const user = await requirePermission(PERMISSIONS.SUPPLIERS_READ);
    const includeCosts = hasPermission(
      user.permissions,
      PERMISSIONS.SUPPLIERS_COST_READ
    );
    const data = await getDualInventoryAndSuppliersData(includeCosts);
    return NextResponse.json(data);
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

const inventoryActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_SUPPLIER"),
    name: z.string().trim().min(2).max(120),
    contactName: z.string().trim().max(100).optional(),
    phone: z.string().trim().min(7).max(20),
    whatsapp: z.string().trim().max(20).optional(),
    city: z.string().trim().min(2).max(80),
    leadTimeMinDays: z.coerce.number().int().min(0).max(30).default(1),
    leadTimeMaxDays: z.coerce.number().int().min(1).max(45).default(3),
    reliabilityNotes: z.string().trim().max(300).optional(),
  }),
  z.object({
    action: z.literal("VERIFY_SUPPLIER_STOCK"),
    productSupplierId: z.string().min(1),
    verificationStatus: z.enum(["CONFIRMED", "UNAVAILABLE", "UNCONFIRMED"]),
    lastSupplierQty: z.coerce.number().int().min(0).max(10000),
    purchaseCostPkr: z.coerce.number().int().min(0).optional(),
    expiryHours: z.coerce.number().int().min(1).max(168).default(24),
    notes: z.string().trim().max(300).optional(),
  }),
  z.object({
    action: z.literal("ADJUST_PHYSICAL_STOCK"),
    variantId: z.string().min(1),
    deltaQty: z.coerce.number().int().min(-500).max(500).refine((n) => n !== 0),
    note: z.string().trim().min(3).max(250),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = inventoryActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid inventory operation.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    switch (data.action) {
      case "CREATE_SUPPLIER": {
        const actor = await requirePermission(PERMISSIONS.SUPPLIERS_WRITE);
        const supplier = await createSupplierProfile(actor.id, data);
        return NextResponse.json({ supplier }, { status: 201 });
      }
      case "VERIFY_SUPPLIER_STOCK": {
        const actor = await requirePermission(PERMISSIONS.SUPPLIERS_VERIFY_STOCK);
        const link = await verifySupplierStockAndPrice(
          data.productSupplierId,
          actor.id,
          data
        );
        return NextResponse.json({ productSupplier: link });
      }
      case "ADJUST_PHYSICAL_STOCK": {
        const actor = await requirePermission(PERMISSIONS.INVENTORY_PHYSICAL_ADJUST);
        const variant = await adjustClientPhysicalStock(
          data.variantId,
          actor.id,
          data
        );
        return NextResponse.json({ variant });
      }
    }
  } catch (error) {
    if (error instanceof Error && !("status" in error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return handleAuthRouteError(error);
  }
}
