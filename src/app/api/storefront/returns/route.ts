import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  lookupOrderForReturn,
  ReturnPortalError,
  submitReturnOrWarrantyRequest,
} from "@/modules/returns/returns.service";

const returnActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("LOOKUP"),
    orderNumber: z.string().trim().min(4).max(40),
    phone: z.string().trim().min(7).max(20),
  }),
  z.object({
    action: z.literal("SUBMIT"),
    orderNumber: z.string().trim().min(4).max(40),
    phone: z.string().trim().min(7).max(20),
    orderItemId: z.string().min(1),
    reason: z.enum([
      "DEFECTIVE",
      "WRONG_ITEM",
      "DAMAGED_PACKAGING",
      "MISSING_ACCESSORIES",
      "WARRANTY_CLAIM",
    ]),
    description: z.string().trim().min(10).max(1000),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const limit = checkRateLimit(`returns:ip:${ip}`, 15, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many return requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = returnActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide valid order and return details." },
        { status: 400 }
      );
    }

    if (parsed.data.action === "LOOKUP") {
      const order = await lookupOrderForReturn(
        parsed.data.orderNumber,
        parsed.data.phone
      );
      return NextResponse.json({ order });
    }

    const created = await submitReturnOrWarrantyRequest(parsed.data);
    return NextResponse.json({ returnRequest: created }, { status: 201 });
  } catch (error) {
    if (error instanceof ReturnPortalError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to process return request." },
      { status: 500 }
    );
  }
}
