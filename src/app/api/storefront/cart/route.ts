import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addItemToCart,
  clearCurrentCart,
  getCurrentCartSummary,
  updateCartItemQuantity,
} from "@/modules/cart/cart.service";

const addSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
});

const updateSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(0).max(20),
});

export async function GET() {
  const cart = await getCurrentCartSummary();
  return NextResponse.json({ cart });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = addSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid cart item request." },
        { status: 400 }
      );
    }

    const cart = await addItemToCart(
      parsed.data.variantId,
      parsed.data.quantity
    );
    return NextResponse.json({ cart });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not add item." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid quantity update." },
        { status: 400 }
      );
    }

    const cart = await updateCartItemQuantity(
      parsed.data.variantId,
      parsed.data.quantity
    );
    return NextResponse.json({ cart });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update cart." },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const variantId = req.nextUrl.searchParams.get("variantId");
  const cart = variantId
    ? await updateCartItemQuantity(variantId, 0)
    : await clearCurrentCart();
  return NextResponse.json({ cart });
}
