import { createHmac, timingSafeEqual } from "node:crypto";
import { PaymentProvider, PaymentTransactionStatus } from "@prisma/client";
import { getEnv } from "@/lib/env";

export interface OrderPaymentSnapshot {
  orderId: string;
  orderNumber: string;
  amountPkr: number;
  transactionId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
}

export interface PaymentSessionResult {
  providerRef: string;
  redirectUrl: string;
}

export interface VerifiedPaymentEvent {
  providerRef: string;
  orderNumber: string;
  amountPkr: number;
  currency: string;
  status: Extract<PaymentTransactionStatus, "SUCCEEDED" | "FAILED" | "CANCELLED">;
  rawPayload: Record<string, unknown>;
}

export interface PaymentGatewayAdapter {
  providerCode: PaymentProvider;
  createPaymentSession(
    snapshot: OrderPaymentSnapshot
  ): Promise<PaymentSessionResult>;
  verifyWebhook(
    headers: Headers,
    rawBody: string
  ): Promise<VerifiedPaymentEvent>;
}

export function signSandboxWebhookPayload(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyHmacSignature(
  rawBody: string,
  providedHexSignature: string | null,
  secret: string
): boolean {
  if (!providedHexSignature) return false;
  const expectedHex = signSandboxWebhookPayload(rawBody, secret);

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const providedBuf = Buffer.from(providedHexSignature.trim(), "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Built-in Sandbox gateway adapter implementing full HMAC-SHA256 backend
 * verification so P0 online payment flows can be thoroughly tested before
 * the client's merchant credentials (Safepay/PayFast/JazzCash/Easypaisa) are added.
 */
class SandboxPaymentAdapter implements PaymentGatewayAdapter {
  providerCode: PaymentProvider = "SANDBOX";

  async createPaymentSession(
    snapshot: OrderPaymentSnapshot
  ): Promise<PaymentSessionResult> {
    const providerRef = `SBX-${snapshot.transactionId}`;
    const redirectUrl = `/checkout/sandbox-pay?tx=${encodeURIComponent(
      snapshot.transactionId
    )}&order=${encodeURIComponent(snapshot.orderNumber)}&amount=${snapshot.amountPkr}`;

    return { providerRef, redirectUrl };
  }

  async verifyWebhook(
    headers: Headers,
    rawBody: string
  ): Promise<VerifiedPaymentEvent> {
    const env = getEnv();
    const sig = headers.get("x-webhook-signature");
    if (!verifyHmacSignature(rawBody, sig, env.PAYMENT_WEBHOOK_SECRET)) {
      throw new Error("Invalid payment webhook signature.");
    }

    const data = JSON.parse(rawBody) as {
      providerRef?: string;
      orderNumber?: string;
      amountPkr?: number;
      currency?: string;
      outcome?: string;
    };

    if (!data.providerRef || !data.orderNumber || typeof data.amountPkr !== "number") {
      throw new Error("Malformed payment webhook payload.");
    }

    const status =
      data.outcome === "SUCCEEDED"
        ? "SUCCEEDED"
        : data.outcome === "CANCELLED"
          ? "CANCELLED"
          : "FAILED";

    return {
      providerRef: data.providerRef,
      orderNumber: data.orderNumber,
      amountPkr: data.amountPkr,
      currency: data.currency ?? "PKR",
      status,
      rawPayload: data as Record<string, unknown>,
    };
  }
}

export function getPaymentGatewayAdapter(
  provider?: PaymentProvider
): PaymentGatewayAdapter {
  const selected = provider ?? getEnv().PAYMENT_GATEWAY_PROVIDER;

  switch (selected) {
    case "SANDBOX":
      if (process.env.NODE_ENV === "production") {
        throw new Error("SANDBOX payment gateway is disabled in production.");
      }
      return new SandboxPaymentAdapter();
    case "SAFEPAY":
    case "PAYFAST":
    case "JAZZCASH":
    case "EASYPAISA":
      throw new Error(
        `Payment provider ${selected} merchant credentials are not configured yet.`
      );
    default:
      throw new Error(`Unsupported payment provider: ${String(selected)}`);
  }
}
