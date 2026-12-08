import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { brandConfig } from "@/config/brand.config";
import { prisma } from "@/lib/prisma";
import { trackAnalyticsEvent } from "@/modules/analytics/analytics.service";
import { evaluateCouponDiscount } from "@/modules/coupons/coupons.service";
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
      appliedCouponCode: null,
      discountPkr: 0,
      couponError: null,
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
      appliedCouponCode: null,
      discountPkr: 0,
      couponError: null,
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

  let appliedCouponCode = cart.appliedCouponCode ?? null;
  let discountPkr = 0;
  let couponError: string | null = null;

  if (appliedCouponCode && subtotalPkr > 0) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: appliedCouponCode },
    });
    if (!coupon) {
      couponError = "Coupon code no longer exists.";
      appliedCouponCode = null;
    } else {
      const calc = evaluateCouponDiscount(coupon, subtotalPkr);
      if (calc.valid) {
        discountPkr = calc.discountPkr;
      } else {
        couponError = calc.reason ?? "Coupon is not valid for this order.";
      }
    }
  }

  const discountedSubtotal = Math.max(0, subtotalPkr - discountPkr);
  const shippingFeePkr = calculateShippingFeePkr(discountedSubtotal);

  return {
    cartId: cart.id,
    items,
    totalQuantity,
    subtotalPkr,
    appliedCouponCode,
    discountPkr,
    couponError,
    shippingFeePkr,
    totalPkr: discountedSubtotal + shippingFeePkr,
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

  void trackAnalyticsEvent({
    eventType: "ADD_TO_CART",
    productId: variant.productId,
    sessionToken: cart.sessionToken,
    metadata: { variantId, quantity },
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
    await prisma.cart.update({
      where: { id: cart.id },
      data: { appliedCouponCode: null },
    });
  }
  return getCartSummaryByToken(token);
}

export async function applyCouponToCurrentCart(code: string): Promise<CartSummaryDTO> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    throw new Error("Please enter a coupon code.");
  }

  const token = await getCartTokenFromCookie();
  if (!token) throw new Error("Your cart is empty.");

  const cart = await prisma.cart.findUnique({
    where: { sessionToken: token },
    include: { items: { include: { variant: true } } },
  });
  if (!cart || cart.items.length === 0) {
    throw new Error("Add items to your cart before applying a coupon.");
  }

  const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
  if (!coupon) {
    throw new Error("Invalid coupon code.");
  }

  const subtotalPkr = cart.items.reduce(
    (sum, i) => sum + i.variant.sellingPricePkr * i.quantity,
    0
  );
  const calc = evaluateCouponDiscount(coupon, subtotalPkr);
  if (!calc.valid) {
    throw new Error(calc.reason ?? "Coupon is not valid.");
  }

  await prisma.cart.update({
    where: { id: cart.id },
    data: { appliedCouponCode: normalized },
  });

  return getCartSummaryByToken(token);
}

export async function removeCouponFromCurrentCart(): Promise<CartSummaryDTO> {
  const token = await getCartTokenFromCookie();
  if (!token) return getCartSummaryByToken(null);

  await prisma.cart.updateMany({
    where: { sessionToken: token },
    data: { appliedCouponCode: null },
  });

  return getCartSummaryByToken(token);
}
