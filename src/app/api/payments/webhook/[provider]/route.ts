import { NextRequest, NextResponse } from "next/server";
import { PaymentProvider } from "@prisma/client";
import { processPaymentWebhook } from "@/modules/payments/payment.service";

const ALLOWED_PROVIDERS = new Set<string>([
  "SANDBOX",
  "SAFEPAY",
  "PAYFAST",
  "JAZZCASH",
  "EASYPAISA",
]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await context.params;
    const normalized = provider.toUpperCase();
    if (!ALLOWED_PROVIDERS.has(normalized)) {
      return NextResponse.json(
        { error: "Unsupported payment provider." },
        { status: 400 }
      );
    }

    const rawBody = await req.text();
    const result = await processPaymentWebhook(
      normalized as PaymentProvider,
      req.headers,
      rawBody
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("Payment webhook error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Webhook verification failed." },
      { status: 400 }
    );
  }
}
