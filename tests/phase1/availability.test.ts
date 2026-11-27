import { describe, expect, it } from "vitest";
import { computeVariantAvailability } from "@/modules/inventory/availability";

const now = new Date("2026-11-24T12:00:00.000Z");
const future = new Date("2026-11-25T12:00:00.000Z");
const past = new Date("2026-11-24T10:00:00.000Z");

describe("Dual-layer inventory availability computation", () => {
  it("prioritizes unreserved physical client stock", () => {
    const res = computeVariantAvailability({
      isActive: true,
      physicalStockQty: 5,
      reservedPhysicalQty: 2,
      availabilityOverride: "AUTO",
      supplierLinks: [],
      now,
    });

    expect(res.status).toBe("AVAILABLE_TO_ORDER");
    expect(res.source).toBe("CLIENT_PHYSICAL");
    expect(res.availablePhysicalQty).toBe(3);
    expect(res.canPurchase).toBe(true);
    expect(res.allowOnlinePrepayment).toBe(true);
  });

  it("falls back to fresh confirmed supplier stock when physical stock is exhausted", () => {
    const res = computeVariantAvailability({
      isActive: true,
      physicalStockQty: 2,
      reservedPhysicalQty: 2,
      availabilityOverride: "AUTO",
      supplierLinks: [
        {
          verificationStatus: "CONFIRMED",
          lastSupplierQty: 10,
          verificationExpiresAt: future,
        },
      ],
      now,
    });

    expect(res.status).toBe("AVAILABLE_TO_ORDER");
    expect(res.source).toBe("SUPPLIER_VERIFIED");
    expect(res.canPurchase).toBe(true);
    expect(res.allowOnlinePrepayment).toBe(true);
  });

  it("never treats expired supplier confirmation as fresh confirmed stock", () => {
    const res = computeVariantAvailability({
      isActive: true,
      physicalStockQty: 0,
      reservedPhysicalQty: 0,
      availabilityOverride: "AUTO",
      supplierLinks: [
        {
          verificationStatus: "CONFIRMED",
          lastSupplierQty: 10,
          verificationExpiresAt: past,
        },
      ],
      now,
    });

    expect(res.status).toBe("AVAILABILITY_PENDING");
    expect(res.source).toBe("PENDING_VERIFICATION");
    expect(res.hasExpiredSupplierConfirmation).toBe(true);
    expect(res.allowOnlinePrepayment).toBe(false);
  });

  it("returns OUT_OF_STOCK and disables purchase when suppliers are unavailable", () => {
    const res = computeVariantAvailability({
      isActive: true,
      physicalStockQty: 0,
      reservedPhysicalQty: 0,
      availabilityOverride: "AUTO",
      supplierLinks: [
        {
          verificationStatus: "UNAVAILABLE",
          lastSupplierQty: 0,
          verificationExpiresAt: future,
        },
      ],
      now,
    });

    expect(res.status).toBe("OUT_OF_STOCK");
    expect(res.canPurchase).toBe(false);
  });

  it("respects FORCE_OUT_OF_STOCK override even if physical stock exists", () => {
    const res = computeVariantAvailability({
      isActive: true,
      physicalStockQty: 10,
      reservedPhysicalQty: 0,
      availabilityOverride: "FORCE_OUT_OF_STOCK",
      supplierLinks: [],
      now,
    });

    expect(res.status).toBe("OUT_OF_STOCK");
    expect(res.canPurchase).toBe(false);
  });
});
