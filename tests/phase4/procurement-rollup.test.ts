import { describe, expect, it } from "vitest";
import {
  computeOrderContributionPkr,
  computeOrderProcurementRollup,
} from "@/modules/orders/admin-orders.service";

describe("Admin order procurement rollup & profit contribution", () => {
  it("rolls up internal procurement item statuses accurately", () => {
    expect(computeOrderProcurementRollup([])).toBe("NOT_REQUIRED");
    expect(
      computeOrderProcurementRollup(["SUPPLIER_CONFIRMED", "STOCK_CHECK_PENDING"])
    ).toBe("STOCK_CHECK_PENDING");
    expect(
      computeOrderProcurementRollup(["SUPPLIER_CONFIRMED", "SUPPLIER_CONFIRMED"])
    ).toBe("SUPPLIER_CONFIRMED");
    expect(
      computeOrderProcurementRollup(["INSPECTION_PASSED", "RECEIVED"])
    ).toBe("RECEIVED");
    expect(
      computeOrderProcurementRollup(["INSPECTION_PASSED", "INSPECTION_PASSED"])
    ).toBe("INSPECTION_PASSED");
    expect(
      computeOrderProcurementRollup(["INSPECTION_PASSED", "INSPECTION_FAILED"])
    ).toBe("INSPECTION_FAILED");
  });

  it("calculates contribution after supplier cost, transport, packaging, and courier costs", () => {
    // Matches the illustrative Gaming Headset example in chatgpt.md (8500 - 6000 - 150 - 100 - 100 = 2150)
    const contribution = computeOrderContributionPkr({
      grossRevenuePkr: 8500,
      supplierCostPkr: 6000,
      inboundTransportPkr: 150,
      packagingCostPkr: 100,
      gatewayFeePkr: 100,
      outboundShippingCostPkr: 0,
    });
    expect(contribution).toBe(2150);
  });
});
