import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAuthRouteError,
  requirePermission,
} from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { isTrustedCloudinaryUrl } from "@/lib/cloudinary";
import {
  createAdminProduct,
  getAdminCatalogData,
  toggleProductPublished,
} from "@/modules/catalog/admin-catalog.service";

export async function GET() {
  try {
    await requirePermission(PERMISSIONS.CATALOG_READ);
    const data = await getAdminCatalogData();
    return NextResponse.json(data);
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

const catalogActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_PRODUCT"),
    name: z.string().trim().min(3).max(160),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(160)
      .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens."),
    modelNumber: z.string().trim().max(80).optional(),
    brandId: z.string().min(1),
    categoryId: z.string().min(1),
    shortDescription: z.string().trim().min(10).max(280),
    description: z.string().trim().min(10).max(3000),
    condition: z.enum(["BRAND_NEW", "OPEN_BOX", "REFURBISHED"]).default("BRAND_NEW"),
    warrantyDuration: z.string().trim().max(60).optional(),
    warrantyProvider: z.string().trim().max(100).optional(),
    sku: z.string().trim().min(3).max(60),
    variantTitle: z.string().trim().min(1).max(100).default("Standard"),
    sellingPricePkr: z.coerce.number().int().positive(),
    compareAtPricePkr: z.coerce.number().int().positive().nullable().optional(),
    physicalStockQty: z.coerce.number().int().min(0).default(0),
    supplierId: z.string().optional(),
    purchaseCostPkr: z.coerce.number().int().min(0).optional(),
    imageUrl: z
      .string()
      .trim()
      .refine(
        isTrustedCloudinaryUrl,
        "Image URL must be an HTTPS res.cloudinary.com image (.jpg, .png, .webp, .avif)."
      )
      .optional()
      .or(z.literal("")),
    isPublished: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("TOGGLE_PUBLISH"),
    productId: z.string().min(1),
    isPublished: z.boolean(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = catalogActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid catalog payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.action === "CREATE_PRODUCT") {
      const actor = await requirePermission(PERMISSIONS.CATALOG_WRITE);
      const product = await createAdminProduct(actor.id, data);
      return NextResponse.json({ product }, { status: 201 });
    }

    const actor = await requirePermission(PERMISSIONS.CATALOG_WRITE);
    const product = await toggleProductPublished(
      data.productId,
      actor.id,
      data.isPublished
    );
    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof Error && !("status" in error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return handleAuthRouteError(error);
  }
}
