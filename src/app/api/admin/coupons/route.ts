import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleAuthRouteError, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import {
  createAdminCoupon,
  listAdminCoupons,
  toggleCouponStatus,
} from "@/modules/coupons/coupons.service";

export async function GET() {
  try {
    await requirePermission(PERMISSIONS.COUPONS_WRITE);
    const coupons = await listAdminCoupons();
    return NextResponse.json({ coupons });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

const couponActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE"),
    code: z
      .string()
      .trim()
      .min(3)
      .max(30)
      .regex(/^[A-Za-z0-9_-]+$/, "Code must be alphanumeric."),
    description: z.string().trim().max(200).optional(),
    discountType: z.enum(["PERCENTAGE", "FIXED_PKR"]),
    discountValue: z.coerce.number().int().positive(),
    maxDiscountPkr: z.coerce.number().int().positive().nullable().optional(),
    minOrderSubtotalPkr: z.coerce.number().int().min(0).default(0),
    usageLimit: z.coerce.number().int().positive().nullable().optional(),
  }),
  z.object({
    action: z.literal("TOGGLE"),
    couponId: z.string().min(1),
    isActive: z.boolean(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.COUPONS_WRITE);
    const body = await req.json().catch(() => null);
    const parsed = couponActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coupon payload." }, { status: 400 });
    }
    if (parsed.data.action === "CREATE") {
      const coupon = await createAdminCoupon(actor.id, parsed.data);
      return NextResponse.json({ coupon }, { status: 201 });
    }
    const coupon = await toggleCouponStatus(
      parsed.data.couponId,
      actor.id,
      parsed.data.isActive
    );
    return NextResponse.json({ coupon });
  } catch (error) {
    if (error instanceof Error && !("status" in error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return handleAuthRouteError(error);
  }
}
