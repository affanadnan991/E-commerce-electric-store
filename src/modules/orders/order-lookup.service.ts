import { prisma } from "@/lib/prisma";
import { normalizePkPhone } from "@/modules/checkout/phone";

export async function getOrderConfirmationByNumber(orderNumber: string) {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      statusHistory: {
        where: { isCustomerVisible: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!order) return null;

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    city: order.city,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    customerStatus: order.customerStatus,
    subtotalPkr: order.subtotalPkr,
    shippingFeePkr: order.shippingFeePkr,
    totalPkr: order.totalPkr,
    courierName: order.courierName,
    trackingNumber: order.trackingNumber,
    estimatedDeliveryDate: order.estimatedDeliveryDate,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      id: item.id,
      productName: item.productNameSnapshot,
      variantTitle: item.variantTitleSnapshot,
      sku: item.skuSnapshot,
      quantity: item.quantity,
      unitSellingPricePkr: item.unitSellingPricePkr,
      lineTotalPkr: item.lineTotalPkr,
    })),
    timeline: order.statusHistory.map((h) => ({
      id: h.id,
      domain: h.domain,
      toStatus: h.toStatus,
      note: h.note,
      createdAt: h.createdAt,
    })),
  };
}

/**
 * Guest order status lookup gated by Order Number + matching normalized Phone Number
 * so third parties cannot enumerate customer orders or addresses.
 */
export async function lookupGuestOrder(orderNumber: string, phone: string) {
  const normalizedPhone = normalizePkPhone(phone);
  const order = await prisma.order.findUnique({
    where: { orderNumber: orderNumber.trim().toUpperCase() },
    include: {
      items: true,
      statusHistory: {
        where: { isCustomerVisible: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!order || order.customerPhone !== normalizedPhone) {
    return null;
  }

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    city: order.city,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    customerStatus: order.customerStatus,
    subtotalPkr: order.subtotalPkr,
    shippingFeePkr: order.shippingFeePkr,
    totalPkr: order.totalPkr,
    courierName: order.courierName,
    trackingNumber: order.trackingNumber,
    estimatedDeliveryDate: order.estimatedDeliveryDate,
    cancelledReason: order.cancelledReason,
    canRetryOnlinePayment:
      order.paymentMethod === "ONLINE_GATEWAY" &&
      (order.paymentStatus === "FAILED" || order.paymentStatus === "PENDING") &&
      order.customerStatus !== "CANCELLED",
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      id: item.id,
      productName: item.productNameSnapshot,
      variantTitle: item.variantTitleSnapshot,
      sku: item.skuSnapshot,
      quantity: item.quantity,
      unitSellingPricePkr: item.unitSellingPricePkr,
      lineTotalPkr: item.lineTotalPkr,
    })),
    timeline: order.statusHistory.map((h) => ({
      id: h.id,
      domain: h.domain,
      toStatus: h.toStatus,
      note: h.note,
      createdAt: h.createdAt,
    })),
  };
}
