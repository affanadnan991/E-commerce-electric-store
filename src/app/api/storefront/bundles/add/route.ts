import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { addItemToCart } from "@/modules/cart/cart.service";

const addBundleSchema = z.object({
  bundleId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = addBundleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid bundle request." }, { status: 400 });
    }

    const bundle = await prisma.productBundle.findFirst({
      where: { id: parsed.data.bundleId, isPublished: true },
      include: { items: true },
    });

    if (!bundle || bundle.items.length === 0) {
      return NextResponse.json({ error: "Bundle not found." }, { status: 404 });
    }

    let latestCart = null;
    for (const item of bundle.items) {
      latestCart = await addItemToCart(item.variantId, item.quantity);
    }

    return NextResponse.json({ cart: latestCart });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not add bundle to cart." },
      { status: 400 }
    );
  }
}
