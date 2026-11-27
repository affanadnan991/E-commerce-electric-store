import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { lookupGuestOrder } from "@/modules/orders/order-lookup.service";

const lookupSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(7).max(20),
});

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = checkRateLimit(`order-lookup:ip:${ip}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many lookup attempts. Please wait a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter both a valid Order Number and Phone Number." },
      { status: 400 }
    );
  }

  const order = await lookupGuestOrder(
    parsed.data.orderNumber,
    parsed.data.phone
  );
  if (!order) {
    return NextResponse.json(
      { error: "No matching order found for that Order Number and Phone Number." },
      { status: 404 }
    );
  }

  return NextResponse.json({ order });
}
