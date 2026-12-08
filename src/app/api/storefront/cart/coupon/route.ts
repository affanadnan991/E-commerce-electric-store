import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  applyCouponToCurrentCart,
  removeCouponFromCurrentCart,
} from "@/modules/cart/cart.service";

const applySchema = z.object({
  code: z.string().trim().min(2).max(40),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid coupon code." },
        { status: 400 }
      );
    }

    const cart = await applyCouponToCurrentCart(parsed.data.code);
    return NextResponse.json({ cart });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not apply coupon." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const cart = await removeCouponFromCurrentCart();
  return NextResponse.json({ cart });
}
