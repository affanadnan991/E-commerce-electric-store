import { describe, expect, it } from "vitest";
import { buildComparisonMatrix } from "@/modules/catalog/compare.service";
import { evaluateCouponDiscount } from "@/modules/coupons/coupons.service";

describe("P1 Product comparison & server-side coupon evaluation", () => {
  it("builds comparison matrix aligning spec rows and flagging differences", () => {
    const matrix = buildComparisonMatrix([
      {
        id: "p1",
        name: "Mouse A",
        slug: "mouse-a",
        brandName: "Logitech G",
        categoryName: "Gaming",
        categorySlug: "gaming",
        sellingPricePkr: 10900,
        condition: "BRAND NEW",
        warrantySummary: "1 Year",
        deliveryEstimate: "2-5 days",
        compatibilityNotes: null,
        availabilityLabel: "In Stock",
        primaryImageUrl: null,
        specs: [
          { specKey: "DPI", specValue: "12000" },
          { specKey: "Connection", specValue: "Wireless" },
        ],
      },
      {
        id: "p2",
        name: "Mouse B",
        slug: "mouse-b",
        brandName: "Razer",
        categoryName: "Gaming",
        categorySlug: "gaming",
        sellingPricePkr: 12900,
        condition: "BRAND NEW",
        warrantySummary: "1 Year",
        deliveryEstimate: "2-5 days",
        compatibilityNotes: null,
        availabilityLabel: "Available to Order",
        primaryImageUrl: null,
        specs: [
          { specKey: "DPI", specValue: "16000" },
          { specKey: "Connection", specValue: "Wireless" },
        ],
      },
    ]);

    expect(matrix.specKeys).toEqual(["DPI", "Connection"]);
    expect(matrix.rows[0]).toEqual({
      specKey: "DPI",
      values: ["12000", "16000"],
      hasDifference: true,
    });
    expect(matrix.rows[1]).toEqual({
      specKey: "Connection",
      values: ["Wireless", "Wireless"],
      hasDifference: false,
    });
  });

  it("enforces percentage cap, minimum subtotal, expiry, and usage limits on coupons", () => {
    const now = new Date("2026-11-28T12:00:00Z");
    const percentageCoupon = {
      code: "CREATOR10",
      discountType: "PERCENTAGE" as const,
      discountValue: 10,
      maxDiscountPkr: 2500,
      minOrderSubtotalPkr: 5000,
      usageLimit: 10,
      usedCount: 2,
      startsAt: null,
      expiresAt: new Date("2026-12-31T00:00:00Z"),
      isActive: true,
    };

    expect(evaluateCouponDiscount(percentageCoupon, 4000, now).valid).toBe(false);
    expect(evaluateCouponDiscount(percentageCoupon, 10000, now)).toEqual({
      valid: true,
      discountPkr: 1000,
    });
    // Capped at maxDiscountPkr (2500)
    expect(evaluateCouponDiscount(percentageCoupon, 50000, now)).toEqual({
      valid: true,
      discountPkr: 2500,
    });

    // Usage limit exhausted
    expect(
      evaluateCouponDiscount({ ...percentageCoupon, usedCount: 10 }, 10000, now).valid
    ).toBe(false);

    // Expired
    expect(
      evaluateCouponDiscount(
        { ...percentageCoupon, expiresAt: new Date("2026-11-01T00:00:00Z") },
        10000,
        now
      ).valid
    ).toBe(false);
  });
});
