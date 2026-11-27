import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { lookupGuestOrder } from "@/modules/orders/order-lookup.service";
import { initiateOnlinePaymentForOrder } from "@/modules/payments/payment.service";

const retrySchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(7).max(20),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = retrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid order number and phone are required." },
        { status: 400 }
      );
    }

    const order = await lookupGuestOrder(
      parsed.data.orderNumber,
      parsed.data.phone
    );
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (!order.canRetryOnlinePayment) {
      return NextResponse.json(
        { error: "This order is not eligible for online payment retry." },
        { status: 400 }
      );
    }

    const session = await initiateOnlinePaymentForOrder(order.id);
    return NextResponse.json({ redirectUrl: session.redirectUrl });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not initiate retry." },
      { status: 400 }
    );
  }
}
