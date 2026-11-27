import { describe, expect, it } from "vitest";
import { guestCheckoutSchema } from "@/modules/checkout/checkout.validator";
import { evaluateCodRisk } from "@/modules/checkout/cod-risk";
import { isValidPkPhone, normalizePkPhone } from "@/modules/checkout/phone";
import { calculateShippingFeePkr } from "@/modules/cart/cart.service";

describe("Guest checkout validation, PK phone & COD risk", () => {
  it("normalizes Pakistani phone formats consistently", () => {
    expect(normalizePkPhone("+92 300 1234567")).toBe("03001234567");
    expect(normalizePkPhone("0300-1234567")).toBe("03001234567");
    expect(isValidPkPhone("+923214567890")).toBe(true);
    expect(isValidPkPhone("123")).toBe(false);
  });

  it("validates minimal guest checkout input and rejects invalid phone", () => {
    const valid = guestCheckoutSchema.safeParse({
      idempotencyKey: "chk_123456789",
      customerName: "Hamza Khan",
      customerPhone: "+92 321 4567890",
      city: "Lahore",
      shippingAddress: "House 12, Block B, Johar Town",
      paymentMethod: "COD",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.customerPhone).toBe("03214567890");
    }

    const bad = guestCheckoutSchema.safeParse({
      idempotencyKey: "chk_123456789",
      customerName: "Hamza",
      customerPhone: "000",
      city: "Lahore",
      shippingAddress: "House 12, Block B",
      paymentMethod: "COD",
    });
    expect(bad.success).toBe(false);
  });

  it("applies proportionate COD risk flagging and free shipping threshold", () => {
    expect(calculateShippingFeePkr(10900)).toBe(250);
    expect(calculateShippingFeePkr(15000)).toBe(0);

    const normal = evaluateCodRisk({
      paymentMethod: "COD",
      totalPkr: 10900,
      priorCodRefusedCount: 0,
      isPreviouslyFlagged: false,
    });
    expect(normal.status).toBe("PENDING");
    expect(normal.reasons).toHaveLength(0);

    const repeatRefusal = evaluateCodRisk({
      paymentMethod: "COD",
      totalPkr: 26000,
      priorCodRefusedCount: 2,
      isPreviouslyFlagged: false,
    });
    expect(repeatRefusal.status).toBe("FLAGGED");
    expect(repeatRefusal.reasons.length).toBe(2);
  });
});
