import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";
import { isTrustedCloudinaryUrl } from "@/lib/cloudinary";
import { checkRateLimit, getRateLimitStoreSize, resetRateLimit } from "@/lib/rate-limit";
import {
  signOrderConfirmationToken,
  verifyOrderConfirmationToken,
} from "@/modules/orders/confirmation-token";
import { getPaymentGatewayAdapter } from "@/modules/payments/payment.adapter";

describe("Production readiness security & configuration controls", () => {
  it("rejects missing/default secrets and SANDBOX provider in production", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://produser:StrongPass123@db.internal:5432/prod_db",
        APP_URL: "https://store.example.pk",
        SESSION_SECRET: "dev-session-secret-change-in-production",
        ONLINE_PAYMENT_ENABLED: "false",
        PAYMENT_GATEWAY_PROVIDER: "SAFEPAY",
      })
    ).toThrow();

    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://produser:StrongPass123@db.internal:5432/prod_db",
        APP_URL: "https://store.example.pk",
        SESSION_SECRET: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
        ONLINE_PAYMENT_ENABLED: "false",
        PAYMENT_GATEWAY_PROVIDER: "SANDBOX",
      })
    ).toThrow();

    const validProd = parseEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://produser:StrongPass123@db.internal:5432/prod_db",
      APP_URL: "https://store.example.pk",
      SESSION_SECRET: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
      ONLINE_PAYMENT_ENABLED: "false",
      PAYMENT_GATEWAY_PROVIDER: "SAFEPAY",
    });
    expect(validProd.ONLINE_PAYMENT_ENABLED).toBe(false);
  });

  it("blocks SANDBOX payment adapter when NODE_ENV is production", () => {
    const prev = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    try {
      expect(() => getPaymentGatewayAdapter("SANDBOX")).toThrow(
        "SANDBOX payment gateway is disabled in production."
      );
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prev;
    }
  });

  it("signs and verifies short-lived order confirmation tokens and rejects tampering/expiry", () => {
    const t0 = 1_700_000_000_000;
    const token = signOrderConfirmationToken("ORD-20261203-ABCD", t0);

    expect(verifyOrderConfirmationToken("ORD-20261203-ABCD", token, t0 + 1000)).toBe(
      true
    );
    expect(verifyOrderConfirmationToken("ORD-20261203-OTHER", token, t0 + 1000)).toBe(
      false
    );
    expect(
      verifyOrderConfirmationToken(
        "ORD-20261203-ABCD",
        token,
        t0 + 3 * 60 * 60 * 1000
      )
    ).toBe(false);
  });

  it("accepts only trusted HTTPS res.cloudinary.com image URLs", () => {
    expect(
      isTrustedCloudinaryUrl("https://res.cloudinary.com/demo/image/upload/sample.webp")
    ).toBe(true);
    expect(isTrustedCloudinaryUrl("https://evil.example/payload.png")).toBe(false);
    expect(isTrustedCloudinaryUrl("http://res.cloudinary.com/demo/image/upload/a.jpg")).toBe(
      false
    );
    expect(isTrustedCloudinaryUrl("https://res.cloudinary.com/demo/raw/upload/evil.html")).toBe(
      false
    );
  });

  it("keeps rate limiter store bounded under high cardinality keys", () => {
    const now = Date.now();
    for (let i = 0; i < 50; i++) {
      checkRateLimit(`bounded:test:${i}`, 5, 60_000, now);
    }
    expect(getRateLimitStoreSize()).toBeLessThanOrEqual(10_000);
    for (let i = 0; i < 50; i++) {
      resetRateLimit(`bounded:test:${i}`);
    }
  });
});
