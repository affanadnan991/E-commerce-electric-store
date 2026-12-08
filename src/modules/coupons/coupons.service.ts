import { DiscountType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/audit.service";

export interface CouponValidationInput {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountPkr: number | null;
  minOrderSubtotalPkr: number;
  usageLimit: number | null;
  usedCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
}

export interface CouponCalculationResult {
  valid: boolean;
  discountPkr: number;
  reason?: string;
}

/**
 * Pure server-side coupon evaluation & discount calculator.
 * Prevents negative totals, enforces min subtotal, expiry, and usage limits.
 */
export function evaluateCouponDiscount(
  coupon: CouponValidationInput,
  subtotalPkr: number,
  now = new Date()
): CouponCalculationResult {
  if (!coupon.isActive) {
    return { valid: false, discountPkr: 0, reason: "This coupon is inactive." };
  }
  if (coupon.startsAt && coupon.startsAt > now) {
    return { valid: false, discountPkr: 0, reason: "This coupon is not active yet." };
  }
  if (coupon.expiresAt && coupon.expiresAt <= now) {
    return { valid: false, discountPkr: 0, reason: "This coupon has expired." };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discountPkr: 0, reason: "Coupon usage limit reached." };
  }
  if (subtotalPkr < coupon.minOrderSubtotalPkr) {
    return {
      valid: false,
      discountPkr: 0,
      reason: `Minimum order subtotal of Rs. ${coupon.minOrderSubtotalPkr.toLocaleString()} required.`,
    };
  }

  let rawDiscount = 0;
  if (coupon.discountType === "PERCENTAGE") {
    rawDiscount = Math.round((subtotalPkr * coupon.discountValue) / 100);
    if (coupon.maxDiscountPkr !== null) {
      rawDiscount = Math.min(rawDiscount, coupon.maxDiscountPkr);
    }
  } else {
    rawDiscount = coupon.discountValue;
  }

  const clamped = Math.max(0, Math.min(subtotalPkr, rawDiscount));
  return { valid: true, discountPkr: clamped };
}

export async function listAdminCoupons() {
  return prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
}

export async function createAdminCoupon(
  actorUserId: string,
  input: {
    code: string;
    description?: string;
    discountType: DiscountType;
    discountValue: number;
    maxDiscountPkr?: number | null;
    minOrderSubtotalPkr: number;
    usageLimit?: number | null;
    expiresAt?: Date | null;
  }
) {
  const created = await prisma.coupon.create({
    data: {
      code: input.code.trim().toUpperCase(),
      description: input.description?.trim() || null,
      discountType: input.discountType,
      discountValue: input.discountValue,
      maxDiscountPkr: input.maxDiscountPkr ?? null,
      minOrderSubtotalPkr: input.minOrderSubtotalPkr,
      usageLimit: input.usageLimit ?? null,
      expiresAt: input.expiresAt ?? null,
      isActive: true,
    },
  });

  await recordAuditLog({
    actorUserId,
    action: "COUPON_CREATED",
    entityType: "Coupon",
    entityId: created.id,
    metadata: { code: created.code, discountType: created.discountType },
  });

  return created;
}

export async function toggleCouponStatus(
  couponId: string,
  actorUserId: string,
  isActive: boolean
) {
  const updated = await prisma.coupon.update({
    where: { id: couponId },
    data: { isActive },
  });

  await recordAuditLog({
    actorUserId,
    action: isActive ? "COUPON_ACTIVATED" : "COUPON_DEACTIVATED",
    entityType: "Coupon",
    entityId: couponId,
  });

  return updated;
}
