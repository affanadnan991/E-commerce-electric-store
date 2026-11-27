import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { brandConfig } from "@/config/brand.config";
import { prisma } from "@/lib/prisma";
import { computeVariantAvailability } from "@/modules/inventory/availability";
import { CartItemDTO, CartSummaryDTO } from "./cart.types";

export const CART_COOKIE_NAME = "vg_cart_token";
const CART_TTL_DAYS = 14;

export function calculateShippingFeePkr(subtotalPkr: number): number {
  if (subtotalPkr <= 0) return 0;
  if (subtotalPkr >= brandConfig.shipping.freeShippingThresholdPkr) {
    return 0;
  }
  return brandConfig.shipping.standardFeePkr;
}

async function getCartTokenFromCookie(): Promise<string | null> {
  const store = await cookies();
  return store.get(CART_COOKIE_NAME)?.value ?? null;
}

async function setCartCookie(token: string, expiresAt: Date): Promise<void> {
  const store = await cookies();
  store.set(CART_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getOrCreateCartSession(): Promise<{
  id: string;
  sessionToken: string;
}> {
  const existingToken = await getCartTokenFromCookie();
  const now = new Date();

  if (existingToken) {
    const existing = await prisma.cart.findUnique({
      where: { sessionToken: existingToken },
    });
    if (existing && existing.expiresAt > now) {
      return { id: existing.id, sessionToken: existing.sessionToken };
    }
  }

  const newToken = randomBytes(24).toString("hex");
  const expiresAt = new Date(
    Date.now() + CART_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  const created = await prisma.cart.create({
    data: { sessionToken: newToken, expiresAt },
  });
  await setCartCookie(newToken, expiresAt);

  return { id: created.id, sessionToken: created.sessionToken };
}

export async function getCartSummaryByToken(
  token: string | null
): Promise<CartSummaryDTO> {
  if (!token) {
    return {
      cartId: null,
      items: [],
      totalQuantity: 0,
      subtotalPkr: 0,
      shippingFeePkr: 0,
      totalPkr: 0,
      freeShippingThresholdPkr: brandConfig.shipping.freeShippingThresholdPkr,
      hasOutOfStockItems: false,
      allowOnlinePrepayment: true,
    };
  }

  const cart = await prisma.cart.findUnique({
    where: { sessionToken: token },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          variant: {
            include: {
              product: {
                include: {
                  brand: true,
                  category: true,
                  media: {
                    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                    take: 1,
                  },
                },
              },
              supplierLinks: {
                where: { supplier: { isActive: true } },
                select: {
                  verificationStatus: true,
                  lastSupplierQty: true,
                  verificationExpiresAt: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!cart || cart.expiresAt <= new Date()) {
    return {
      cartId: null,
      items: [],
      totalQuantity: 0,
      subtotalPkr: 0,
      shippingFeePkr: 0,
      totalPkr: 0,
      freeShippingThresholdPkr: brandConfig.shipping.freeShippingThresholdPkr,
      hasOutOfStockItems: false,
      allowOnlinePrepayment: true,
    };
  }

  const items: CartItemDTO[] = cart.items.map((item) => {
    const v = item.variant;
    const availability = computeVariantAvailability({
      isActive: v.isActive && v.product.isPublished,
      physicalStockQty: v.physicalStockQty,
      reservedPhysicalQty: v.reservedPhysicalQty,
      availabilityOverride: v.availabilityOverride,
      supplierLinks: v.supplierLinks,
    });

    const unitPricePkr = v.sellingPricePkr;
    return {
      id: item.id,
      variantId: v.id,
      productId: v.productId,
      productName: v.product.name,
      productSlug: v.product.slug,
      variantTitle: v.title,
      sku: v.sku,
      brandName: v.product.brand.name,
      categorySlug: v.product.category.slug,
      primaryImageUrl: v.product.media[0]?.url ?? null,
      quantity: item.quantity,
      unitPricePkr,
      lineTotalPkr: unitPricePkr * item.quantity,
      availabilityStatus: availability.status,
      availabilityLabel: availability.label,
      availabilitySource: availability.source,
      canPurchase: availability.canPurchase,
      allowOnlinePrepayment: availability.allowOnlinePrepayment,
      maxOrderableQty:
        availability.source === "CLIENT_PHYSICAL"
          ? availability.availablePhysicalQty
          : null,
    };
  });

  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalPkr = items.reduce((sum, i) => sum + i.lineTotalPkr, 0);
  const shippingFeePkr = calculateShippingFeePkr(subtotalPkr);

  return {
    cartId: cart.id,
    items,
    totalQuantity,
    subtotalPkr,
    shippingFeePkr,
    totalPkr: subtotalPkr + shippingFeePkr,
    freeShippingThresholdPkr: brandConfig.shipping.freeShippingThresholdPkr,
    hasOutOfStockItems: items.some((i) => !i.canPurchase),
    allowOnlinePrepayment: items.every((i) => i.allowOnlinePrepayment),
  };
}

export async function getCurrentCartSummary(): Promise<CartSummaryDTO> {
  const token = await getCartTokenFromCookie();
  return getCartSummaryByToken(token);
}

export async function addItemToCart(
  variantId: string,
  quantity: number
): Promise<CartSummaryDTO> {
  if (quantity < 1 || quantity > 20) {
    throw new Error("Quantity must be between 1 and 20.");
  }

  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: {
      product: true,
      supplierLinks: {
        where: { supplier: { isActive: true } },
        select: {
          verificationStatus: true,
          lastSupplierQty: true,
          verificationExpiresAt: true,
        },
      },
    },
  });

  if (!variant || !variant.isActive || !variant.product.isPublished) {
    throw new Error("Product variant is unavailable.");
  }

  const availability = computeVariantAvailability({
    isActive: variant.isActive,
    physicalStockQty: variant.physicalStockQty,
    reservedPhysicalQty: variant.reservedPhysicalQty,
    availabilityOverride: variant.availabilityOverride,
    supplierLinks: variant.supplierLinks,
  });

  if (!availability.canPurchase) {
    throw new Error("This product is currently out of stock.");
  }

  const cart = await getOrCreateCartSession();
  const existingItem = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
  });

  const nextQty = Math.min(20, (existingItem?.quantity ?? 0) + quantity);

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    update: { quantity: nextQty },
    create: { cartId: cart.id, variantId, quantity: nextQty },
  });

  return getCartSummaryByToken(cart.sessionToken);
}

export async function updateCartItemQuantity(
  variantId: string,
  quantity: number
): Promise<CartSummaryDTO> {
  const token = await getCartTokenFromCookie();
  if (!token) {
    return getCartSummaryByToken(null);
  }

  const cart = await prisma.cart.findUnique({ where: { sessionToken: token } });
  if (!cart) {
    return getCartSummaryByToken(null);
  }

  if (quantity <= 0) {
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, variantId },
    });
  } else {
    const clamped = Math.min(20, quantity);
    await prisma.cartItem.updateMany({
      where: { cartId: cart.id, variantId },
      data: { quantity: clamped },
    });
  }

  return getCartSummaryByToken(token);
}

export async function clearCurrentCart(): Promise<CartSummaryDTO> {
  const token = await getCartTokenFromCookie();
  if (!token) return getCartSummaryByToken(null);

  const cart = await prisma.cart.findUnique({ where: { sessionToken: token } });
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
  return getCartSummaryByToken(token);
}
