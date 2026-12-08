import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { signOrderConfirmationToken } from "@/modules/orders/confirmation-token";
import { signSandboxWebhookPayload } from "@/modules/payments/payment.adapter";
import { processPaymentWebhook } from "@/modules/payments/payment.service";

const sandboxActionSchema = z.object({
  transactionId: z.string().min(1),
  outcome: z.enum(["SUCCEEDED", "FAILED", "CANCELLED"]),
});

/**
 * Server-side helper for the P0 Sandbox Payment simulator page.
 * Signs the payload with PAYMENT_WEBHOOK_SECRET on the server and routes it
 * through the exact same signature-verified webhook processor.
 */
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Sandbox payment completion is disabled in production." },
      { status: 403 }
    );
  }

  const env = getEnv();
  if (env.PAYMENT_GATEWAY_PROVIDER !== "SANDBOX") {
    return NextResponse.json(
      { error: "Sandbox payment completion is disabled in this environment." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = sandboxActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid sandbox payload." }, { status: 400 });
  }

  const tx = await prisma.paymentTransaction.findUnique({
    where: { id: parsed.data.transactionId },
    include: { order: true },
  });

  if (!tx || tx.provider !== "SANDBOX" || !tx.providerRef) {
    return NextResponse.json(
      { error: "Sandbox payment transaction not found." },
      { status: 404 }
    );
  }

  const webhookBody = JSON.stringify({
    providerRef: tx.providerRef,
    orderNumber: tx.order.orderNumber,
    amountPkr: tx.amountPkr,
    currency: "PKR",
    outcome: parsed.data.outcome,
  });

  const signature = signSandboxWebhookPayload(
    webhookBody,
    env.PAYMENT_WEBHOOK_SECRET
  );
  const headers = new Headers({
    "content-type": "application/json",
    "x-webhook-signature": signature,
  });

  const result = await processPaymentWebhook("SANDBOX", headers, webhookBody);
  return NextResponse.json({
    ...result,
    confirmationToken: signOrderConfirmationToken(tx.order.orderNumber),
  });
}
