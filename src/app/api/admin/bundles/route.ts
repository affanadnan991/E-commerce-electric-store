import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleAuthRouteError, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import {
  createAdminBundle,
  listAllAdminBundles,
} from "@/modules/bundles/bundles.service";

export async function GET() {
  try {
    await requirePermission(PERMISSIONS.COUPONS_WRITE);
    const bundles = await listAllAdminBundles();
    return NextResponse.json({ bundles });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

const createBundleSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug: z.string().trim().min(3).max(120).regex(/^[a-z0-9-]+$/),
  useCase: z.string().trim().min(2).max(40),
  description: z.string().trim().min(10).max(500),
  bundlePricePkr: z.coerce.number().int().positive(),
  variantIds: z.array(z.string().min(1)).min(2),
});

export async function POST(req: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.COUPONS_WRITE);
    const body = await req.json().catch(() => null);
    const parsed = createBundleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid bundle payload." }, { status: 400 });
    }
    const bundle = await createAdminBundle(actor.id, parsed.data);
    return NextResponse.json({ bundle }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && !("status" in error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return handleAuthRouteError(error);
  }
}
