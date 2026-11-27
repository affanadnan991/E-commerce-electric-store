import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { FulfillmentSource, ProcurementOrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  calculateShippingFeePkr,
  CART_COOKIE_NAME,
} from "@/modules/cart/cart.service";
import { computeVariantAvailability } from "@/modules/inventory/availability";
import { initiateOnlinePaymentForOrder } from "@/modules/payments/payment.service";
import { sendOrderConfirmationEmail } from "@/modules/notifications/notifications.service";
import { GuestCheckoutInput } from "./checkout.validator";
import { evaluateCodRisk } from "./cod-risk";

export class CheckoutValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "CheckoutValidationError";
    this.statusCode = statusCode;
  }
}

function generateOrderNumber(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `ORD-${ymd}-${suffix}`;
}

export interface PlaceOrderResult {
  orderId: string;
  orderNumber: string;
  paymentMethod: "COD" | "ONLINE_GATEWAY";
  paymentRedirectUrl: string | null;
  deduplicated: boolean;
}

export async function placeGuestOrder(
  input: GuestCheckoutInput
): Promise<PlaceOrderResult> {
  // 1. Idempotency protection: prevent duplicate orders on double-tap or network retry
  const existingOrder = await prisma.order.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
  });
  if (existingOrder) {
    return {
      orderId: existingOrder.id,
      orderNumber: existingOrder.orderNumber,
      paymentMethod: existingOrder.paymentMethod,
      paymentRedirectUrl: null,
      deduplicated: true,
    };
  }

  const cookieStore = await cookies();
  const cartToken = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (!cartToken) {
    throw new CheckoutValidationError("Your cart is empty.");
  }

  const createdOrder = await prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { sessionToken: cartToken },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
                supplierLinks: {
                  where: { supplier: { isActive: true } },
                  orderBy: [{ isPrimary: "desc" }],
                },
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new CheckoutValidationError("Your cart is empty.");
    }

    let subtotalPkr = 0;
    let estimatedSupplierCostTotalPkr = 0;
    let requiresSupplierProcurement = false;

    const preparedItems: Array<{
      variantId: string;
      productNameSnapshot: string;
      variantTitleSnapshot: string;
      skuSnapshot: string;
      quantity: number;
      unitSellingPricePkr: number;
      lineTotalPkr: number;
      fulfillmentSource: FulfillmentSource;
      primarySupplierId: string | null;
      estimatedUnitPurchaseCostPkr: number | null;
      physicalPreviousQty: number;
    }> = [];

    for (const item of cart.items) {
      const v = item.variant;
      const availability = computeVariantAvailability({
        isActive: v.isActive && v.product.isPublished,
        physicalStockQty: v.physicalStockQty,
        reservedPhysicalQty: v.reservedPhysicalQty,
        availabilityOverride: v.availabilityOverride,
        supplierLinks: v.supplierLinks,
      });

      if (!availability.canPurchase) {
        throw new CheckoutValidationError(
          `"${v.product.name}" is currently out of stock. Please remove it from your cart.`
        );
      }

      if (
        input.paymentMethod === "ONLINE_GATEWAY" &&
        !availability.allowOnlinePrepayment
      ) {
        throw new CheckoutValidationError(
          `"${v.product.name}" requires supplier availability verification first and is currently eligible for Cash on Delivery (COD) only.`
        );
      }

      const lineTotalPkr = v.sellingPricePkr * item.quantity;
      subtotalPkr += lineTotalPkr;

      const primarySupplier = v.supplierLinks[0] ?? null;
      let fulfillmentSource: FulfillmentSource = "SUPPLIER_PROCURED";

      // Concurrency-safe atomic reservation when client physical stock can fulfill the item
      if (availability.availablePhysicalQty >= item.quantity) {
        const updatedRows = await tx.$executeRaw`
          UPDATE "ProductVariant"
          SET "reservedPhysicalQty" = "reservedPhysicalQty" + ${item.quantity}
          WHERE "id" = ${v.id}
            AND ("physicalStockQty" - "reservedPhysicalQty") >= ${item.quantity}
        `;

        if (updatedRows === 1) {
          fulfillmentSource = "CLIENT_PHYSICAL";
        } else {
          // Concurrent order claimed the physical stock; verify if supplier fallback exists
          if (!primarySupplier) {
            throw new CheckoutValidationError(
              `Insufficient remaining stock for "${v.product.name}". Please review your cart.`
            );
          }
          requiresSupplierProcurement = true;
        }
      } else {
        requiresSupplierProcurement = true;
      }

      if (primarySupplier) {
        estimatedSupplierCostTotalPkr +=
          primarySupplier.purchaseCostPkr * item.quantity;
      }

      preparedItems.push({
        variantId: v.id,
        productNameSnapshot: v.product.name,
        variantTitleSnapshot: v.title,
        skuSnapshot: v.sku,
        quantity: item.quantity,
        unitSellingPricePkr: v.sellingPricePkr,
        lineTotalPkr,
        fulfillmentSource,
        primarySupplierId: primarySupplier?.supplierId ?? null,
        estimatedUnitPurchaseCostPkr: primarySupplier?.purchaseCostPkr ?? null,
        physicalPreviousQty: v.physicalStockQty - v.reservedPhysicalQty,
      });
    }

    const shippingFeePkr = calculateShippingFeePkr(subtotalPkr);
    const totalPkr = subtotalPkr + shippingFeePkr;

    const existingRisk = await tx.customerRiskProfile.findUnique({
      where: { phoneNormalized: input.customerPhone },
    });

    const codRisk = evaluateCodRisk({
      paymentMethod: input.paymentMethod,
      totalPkr,
      priorCodRefusedCount: existingRisk?.codRefusedCount ?? 0,
      isPreviouslyFlagged: existingRisk?.isFlagged ?? false,
    });

    await tx.customerRiskProfile.upsert({
      where: { phoneNormalized: input.customerPhone },
      update: { totalOrders: { increment: 1 } },
      create: {
        phoneNormalized: input.customerPhone,
        totalOrders: 1,
      },
    });

    const procurementStatus: ProcurementOrderStatus = requiresSupplierProcurement
      ? "STOCK_CHECK_PENDING"
      : "NOT_REQUIRED";

    const orderNumber = generateOrderNumber();

    const order = await tx.order.create({
      data: {
        orderNumber,
        idempotencyKey: input.idempotencyKey,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail || null,
        city: input.city,
        shippingAddress: input.shippingAddress,
        deliveryNotes: input.deliveryNotes || null,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentMethod === "COD" ? "UNPAID" : "PENDING",
        customerStatus: "PENDING_CONFIRMATION",
        procurementStatus,
        subtotalPkr,
        shippingFeePkr,
        totalPkr,
        codVerificationStatus: codRisk.status,
        codRiskReasons: codRisk.reasons,
      },
    });

    for (const item of preparedItems) {
      const orderItem = await tx.orderItem.create({
        data: {
          orderId: order.id,
          variantId: item.variantId,
          productNameSnapshot: item.productNameSnapshot,
          variantTitleSnapshot: item.variantTitleSnapshot,
          skuSnapshot: item.skuSnapshot,
          quantity: item.quantity,
          unitSellingPricePkr: item.unitSellingPricePkr,
          lineTotalPkr: item.lineTotalPkr,
          fulfillmentSource: item.fulfillmentSource,
        },
      });

      if (item.fulfillmentSource === "CLIENT_PHYSICAL") {
        await tx.inventoryLedger.create({
          data: {
            variantId: item.variantId,
            layer: "CLIENT_PHYSICAL",
            deltaQty: -item.quantity,
            previousQty: item.physicalPreviousQty,
            newQty: item.physicalPreviousQty - item.quantity,
            reason: "ORDER_RESERVE",
            orderId: order.id,
            note: `Reserved for order ${order.orderNumber}`,
          },
        });
      } else {
        await tx.orderProcurementItem.create({
          data: {
            orderItemId: orderItem.id,
            supplierId: item.primarySupplierId,
            status: "STOCK_CHECK_PENDING",
            unitPurchaseCostPkr: item.estimatedUnitPurchaseCostPkr,
          },
        });
      }
    }

    await tx.orderFinancials.create({
      data: {
        orderId: order.id,
        grossRevenuePkr: totalPkr,
        supplierCostPkr: estimatedSupplierCostTotalPkr,
        estimatedContributionPkr:
          totalPkr - estimatedSupplierCostTotalPkr - shippingFeePkr,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        domain: "CUSTOMER",
        fromStatus: null,
        toStatus: "PENDING_CONFIRMATION",
        note: "Order placed by customer.",
        isCustomerVisible: true,
      },
    });

    // Clear cart items inside same transaction
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

    return order;
  });

  let paymentRedirectUrl: string | null = null;
  if (input.paymentMethod === "ONLINE_GATEWAY") {
    const paymentSession = await initiateOnlinePaymentForOrder(createdOrder.id);
    paymentRedirectUrl = paymentSession.redirectUrl;
  }

  // Non-blocking confirmation email / log
  void sendOrderConfirmationEmail({
    orderId: createdOrder.id,
    orderNumber: createdOrder.orderNumber,
    customerName: createdOrder.customerName,
    customerEmail: createdOrder.customerEmail,
    totalPkr: createdOrder.totalPkr,
    paymentMethod: createdOrder.paymentMethod,
  }).catch(() => undefined);

  return {
    orderId: createdOrder.id,
    orderNumber: createdOrder.orderNumber,
    paymentMethod: createdOrder.paymentMethod,
    paymentRedirectUrl,
    deduplicated: false,
  };
}
