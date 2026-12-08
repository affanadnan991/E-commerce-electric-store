import { AnalyticsEventType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function trackAnalyticsEvent(params: {
  eventType: AnalyticsEventType;
  productId?: string | null;
  sessionToken?: string | null;
  metadata?: Prisma.InputJsonValue;
}) {
  await prisma.analyticsEvent
    .create({
      data: {
        eventType: params.eventType,
        productId: params.productId ?? null,
        sessionToken: params.sessionToken ?? null,
        metadata: params.metadata ?? Prisma.JsonNull,
      },
    })
    .catch(() => undefined);
}

export async function getAdminAnalyticsOverview() {
  const [eventCounts, orders, orderItems] = await Promise.all([
    prisma.analyticsEvent.groupBy({
      by: ["eventType"],
      _count: { _all: true },
    }),
    prisma.order.findMany({
      include: { financials: true },
    }),
    prisma.orderItem.findMany({
      where: { order: { customerStatus: { not: "CANCELLED" } } },
      select: {
        productNameSnapshot: true,
        skuSnapshot: true,
        quantity: true,
        lineTotalPkr: true,
      },
    }),
  ]);

  const countMap = new Map<AnalyticsEventType, number>();
  for (const row of eventCounts) {
    countMap.set(row.eventType, row._count._all);
  }

  const productViews = countMap.get("PRODUCT_VIEW") ?? 0;
  const addToCarts = countMap.get("ADD_TO_CART") ?? 0;
  const checkoutStarts = countMap.get("CHECKOUT_START") ?? 0;
  const ordersPlacedEvents = countMap.get("ORDER_PLACED") ?? orders.length;

  const activeOrders = orders.filter((o) => o.customerStatus !== "CANCELLED");
  const deliveredOrders = orders.filter((o) => o.customerStatus === "DELIVERED");
  const cancelledOrders = orders.filter((o) => o.customerStatus === "CANCELLED");

  const grossRevenuePkr = activeOrders.reduce((sum, o) => sum + o.totalPkr, 0);
  const totalDiscountsPkr = activeOrders.reduce((sum, o) => sum + o.discountPkr, 0);
  const totalContributionPkr = activeOrders.reduce(
    (sum, o) => sum + (o.financials?.estimatedContributionPkr ?? 0),
    0
  );

  const codCount = activeOrders.filter((o) => o.paymentMethod === "COD").length;
  const onlineCount = activeOrders.filter(
    (o) => o.paymentMethod === "ONLINE_GATEWAY"
  ).length;

  const productPerf = new Map<
    string,
    { sku: string; name: string; units: number; revenuePkr: number }
  >();
  for (const item of orderItems) {
    const existing = productPerf.get(item.skuSnapshot) ?? {
      sku: item.skuSnapshot,
      name: item.productNameSnapshot,
      units: 0,
      revenuePkr: 0,
    };
    existing.units += item.quantity;
    existing.revenuePkr += item.lineTotalPkr;
    productPerf.set(item.skuSnapshot, existing);
  }

  const topProducts = Array.from(productPerf.values())
    .sort((a, b) => b.revenuePkr - a.revenuePkr)
    .slice(0, 8);

  return {
    funnel: {
      productViews,
      addToCarts,
      checkoutStarts,
      ordersPlaced: Math.max(ordersPlacedEvents, orders.length),
    },
    sales: {
      totalOrders: orders.length,
      activeOrders: activeOrders.length,
      deliveredOrders: deliveredOrders.length,
      cancelledOrders: cancelledOrders.length,
      grossRevenuePkr,
      totalDiscountsPkr,
      totalContributionPkr,
      codCount,
      onlineCount,
    },
    topProducts,
  };
}
