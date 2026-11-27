import { describe, expect, it } from "vitest";
import {
  getPaymentGatewayAdapter,
  signSandboxWebhookPayload,
  verifyHmacSignature,
} from "@/modules/payments/payment.adapter";

describe("Pluggable payment adapter & HMAC webhook verification", () => {
  it("verifies valid HMAC-SHA256 webhook signatures and rejects tampered payloads", async () => {
    const secret = "dev-webhook-secret";
    process.env.PAYMENT_WEBHOOK_SECRET = secret;

    const payload = JSON.stringify({
      providerRef: "SBX-tx_123",
      orderNumber: "ORD-20261126-ABCD",
      amountPkr: 11150,
      currency: "PKR",
      outcome: "SUCCEEDED",
    });

    const sig = signSandboxWebhookPayload(payload, secret);
    expect(verifyHmacSignature(payload, sig, secret)).toBe(true);
    expect(verifyHmacSignature(payload, "tampered", secret)).toBe(false);

    const adapter = getPaymentGatewayAdapter("SANDBOX");
    const event = await adapter.verifyWebhook(
      new Headers({ "x-webhook-signature": sig }),
      payload
    );
    expect(event.status).toBe("SUCCEEDED");
    expect(event.amountPkr).toBe(11150);

    await expect(
      adapter.verifyWebhook(
        new Headers({ "x-webhook-signature": "bad-sig" }),
        payload
      )
    ).rejects.toThrow("Invalid payment webhook signature.");
  });
});
