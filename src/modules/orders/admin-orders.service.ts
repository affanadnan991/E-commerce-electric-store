import {
  CustomerOrderStatus,
  ProcurementItemStatus,
  ProcurementOrderStatus,
  RefundStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/audit.service";
import {
  buildOrderWhatsAppTemplate,
  buildWhatsAppClickToChatUrl,
} from "@/modules/notifications/notifications.service";
import { brandConfig, formatPkr } from "@/config/brand.config";

export class AdminOrderError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "AdminOrderError";
    this.statusCode = statusCode;
  }
}

/**
 * Pure rollup helper computing order-level internal procurement status
 * from individual OrderProcurementItem statuses.
 */
export function computeOrderProcurementRollup(
  itemStatuses: ProcurementItemStatus[]
): ProcurementOrderStatus {
  if (itemStatuses.length === 0) return "NOT_REQUIRED";
  if (itemStatuses.some((s) => s === "INSPECTION_FAILED" || s === "UNAVAILABLE")) {
    return "INSPECTION_FAILED";
  }
  if (itemStatuses.every((s) => s === "INSPECTION_PASSED")) {
    return "INSPECTION_PASSED";
  }
  if (itemStatuses.every((s) => s === "RECEIVED" || s === "INSPECTION_PASSED")) {
    return "RECEIVED";
  }
  if (
    itemStatuses.some(
      (s) => s === "PURCHASE_REQUESTED" || s === "RECEIVED" || s === "INSPECTION_PASSED"
    )
  ) {
    return "PURCHASE_REQUESTED";
  }
  if (itemStatuses.every((s) => s === "SUPPLIER_CONFIRMED")) {
    return "SUPPLIER_CONFIRMED";
  }
  return "STOCK_CHECK_PENDING";
}

export function computeOrderContributionPkr(params: {
  grossRevenuePkr: number;
  supplierCostPkr: number;
  inboundTransportPkr: number;
  packagingCostPkr: number;
  gatewayFeePkr: number;
  outboundShippingCostPkr: number;
}): number {
  return (
    params.grossRevenuePkr -
    params.supplierCostPkr -
    params.inboundTransportPkr -
    params.packagingCostPkr -
    params.gatewayFeePkr -
    params.outboundShippingCostPkr
  );
}

export async function listAdminOrders(includeFinancials: boolean) {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      items: { select: { id: true, quantity: true, fulfillmentSource: true } },
      financials: includeFinancials,
      refunds: { select: { id: true, status: true, amountPkr: true } },
    },
    take: 100,
  });

  return orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    city: o.city,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    customerStatus: o.customerStatus,
    procurementStatus: o.procurementStatus,
    codVerificationStatus: o.codVerificationStatus,
    codRiskReasons: o.codRiskReasons,
    totalPkr: o.totalPkr,
    itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
    courierName: o.courierName,
    trackingNumber: o.trackingNumber,
    createdAt: o.createdAt,
    financials: includeFinancials ? o.financials : null,
    pendingRefundCount: o.refunds.filter(
      (r) => r.status !== "COMPLETED" && r.status !== "REJECTED"
    ).length,
  }));
}

export async function getAdminOrderDetail(
  orderId: string,
  includeFinancials: boolean,
  includeSupplierCosts: boolean
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              supplierLinks: {
                where: { supplier: { isActive: true } },
                include: { supplier: true },
              },
            },
          },
          procurementItem: {
            include: { supplier: true, inspectedByUser: { select: { name: true } } },
          },
        },
      },
      financials: includeFinancials,
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: { changedByUser: { select: { name: true, role: { select: { code: true } } } } },
      },
      paymentTransactions: { orderBy: { createdAt: "desc" } },
      refunds: {
        orderBy: { createdAt: "desc" },
        include: { processedByUser: { select: { name: true } } },
      },
    },
  });

  if (!order) return null;

  const riskProfile = await prisma.customerRiskProfile.findUnique({
    where: { phoneNormalized: order.customerPhone },
  });

  const confirmMsg = buildOrderWhatsAppTemplate({
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    totalPkr: order.totalPkr,
    paymentMethod: order.paymentMethod,
  });

  const dispatchMsg = order.trackingNumber
    ? `Assalam-o-Alaikum ${order.customerName}, your ${brandConfig.name} order *${order.orderNumber}* has been dispatched via *${order.courierName ?? "Courier"}*. Tracking #: *${order.trackingNumber}*.`
    : `Assalam-o-Alaikum ${order.customerName}, your ${brandConfig.name} order *${order.orderNumber}* (${formatPkr(order.totalPkr)}) is being prepared for dispatch.`;

  const unavailableMsg = `Assalam-o-Alaikum ${order.customerName}, regarding your ${brandConfig.name} order *${order.orderNumber}*: one of the requested items is temporarily out of stock with our supplier. Would you like an alternative recommendation or a full cancellation/refund?`;

  return {
    ...order,
    financials: includeFinancials ? order.financials : null,
    items: order.items.map((item) => ({
      ...item,
      procurementItem: item.procurementItem
        ? {
            ...item.procurementItem,
            unitPurchaseCostPkr:
              includeSupplierCosts || includeFinancials
                ? item.procurementItem.unitPurchaseCostPkr
                : null,
          }
        : null,
      availableSuppliers: item.variant.supplierLinks.map((sl) => ({
        supplierId: sl.supplierId,
        supplierName: sl.supplier.name,
        whatsapp: sl.supplier.whatsapp,
        phone: sl.supplier.phone,
        verificationStatus: sl.verificationStatus,
        lastSupplierQty: sl.lastSupplierQty,
        purchaseCostPkr:
          includeSupplierCosts || includeFinancials ? sl.purchaseCostPkr : null,
      })),
    })),
    riskProfile,
    whatsappTemplates: {
      confirmOrderUrl: buildWhatsAppClickToChatUrl(order.customerPhone, confirmMsg),
      confirmOrderText: confirmMsg,
      dispatchUrl: buildWhatsAppClickToChatUrl(order.customerPhone, dispatchMsg),
      dispatchText: dispatchMsg,
      unavailableUrl: buildWhatsAppClickToChatUrl(order.customerPhone, unavailableMsg),
      unavailableText: unavailableMsg,
    },
  };
}

export async function verifyAndConfirmOrder(
  orderId: string,
  actorUserId: string,
  note?: string
) {
  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AdminOrderError("Order not found.", 404);
    if (order.customerStatus === "CANCELLED" || order.customerStatus === "DELIVERED") {
      throw new AdminOrderError("Cannot confirm a cancelled or delivered order.");
    }
    if (order.paymentMethod === "ONLINE_GATEWAY" && order.paymentStatus !== "PAID") {
      throw new AdminOrderError(
        "Online payment has not been verified yet. Wait for gateway confirmation."
      );
    }

    const next = await tx.order.update({
      where: { id: orderId },
      data: {
        customerStatus: "CONFIRMED",
        codVerificationStatus:
          order.paymentMethod === "COD" ? "VERIFIED" : order.codVerificationStatus,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        domain: "CUSTOMER",
        fromStatus: order.customerStatus,
        toStatus: "CONFIRMED",
        changedByUserId: actorUserId,
        note: note?.trim() || "Order verified and confirmed.",
        isCustomerVisible: true,
      },
    });

    return next;
  });

  await recordAuditLog({
    actorUserId,
    action: "ORDER_CONFIRMED",
    entityType: "Order",
    entityId: orderId,
    metadata: { orderNumber: updated.orderNumber },
  });

  return updated;
}

export async function updateProcurementAndInspection(
  procurementItemId: string,
  actorUserId: string,
  payload: {
    supplierId?: string | null;
    status: ProcurementItemStatus;
    unitPurchaseCostPkr?: number | null;
    supplierConfirmedQty?: number | null;
    serialNumber?: string | null;
    inspectionChecklist?: Record<string, boolean> | null;
    notes?: string | null;
  }
) {
  if (payload.status === "INSPECTION_PASSED" && payload.inspectionChecklist) {
    const allPassed = Object.values(payload.inspectionChecklist).every(Boolean);
    if (!allPassed) {
      throw new AdminOrderError(
        "All quality inspection checklist items must pass before marking INSPECTION_PASSED."
      );
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    const procItem = await tx.orderProcurementItem.findUnique({
      where: { id: procurementItemId },
      include: { orderItem: { include: { order: true } } },
    });
    if (!procItem) {
      throw new AdminOrderError("Procurement item not found.", 404);
    }

    const order = procItem.orderItem.order;
    if (order.customerStatus === "CANCELLED") {
      throw new AdminOrderError("Cannot update procurement on a cancelled order.");
    }

    await tx.orderProcurementItem.update({
      where: { id: procurementItemId },
      data: {
        supplierId:
          payload.supplierId !== undefined
            ? payload.supplierId
            : procItem.supplierId,
        status: payload.status,
        unitPurchaseCostPkr:
          payload.unitPurchaseCostPkr !== undefined
            ? payload.unitPurchaseCostPkr
            : procItem.unitPurchaseCostPkr,
        supplierConfirmedQty:
          payload.supplierConfirmedQty !== undefined
            ? payload.supplierConfirmedQty
            : procItem.supplierConfirmedQty,
        serialNumber:
          payload.serialNumber !== undefined
            ? payload.serialNumber
            : procItem.serialNumber,
        inspectionChecklist:
          payload.inspectionChecklist !== undefined
            ? (payload.inspectionChecklist as object)
            : (procItem.inspectionChecklist as object | undefined),
        notes: payload.notes !== undefined ? payload.notes : procItem.notes,
        receivedAt:
          payload.status === "RECEIVED" && !procItem.receivedAt
            ? new Date()
            : procItem.receivedAt,
        inspectedByUserId:
          payload.status === "INSPECTION_PASSED" ||
          payload.status === "INSPECTION_FAILED"
            ? actorUserId
            : procItem.inspectedByUserId,
      },
    });

    const siblingItems = await tx.orderProcurementItem.findMany({
      where: { orderItem: { orderId: order.id } },
      include: { orderItem: true },
    });

    const nextOrderProcStatus = computeOrderProcurementRollup(
      siblingItems.map((i) => i.status)
    );

    const nextCustomerStatus: CustomerOrderStatus =
      order.customerStatus === "CONFIRMED" &&
      (nextOrderProcStatus === "PURCHASE_REQUESTED" ||
        nextOrderProcStatus === "RECEIVED" ||
        nextOrderProcStatus === "INSPECTION_PASSED")
        ? "PROCESSING"
        : order.customerStatus;

    await tx.order.update({
      where: { id: order.id },
      data: {
        procurementStatus: nextOrderProcStatus,
        customerStatus: nextCustomerStatus,
      },
    });

    if (nextOrderProcStatus !== order.procurementStatus) {
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          domain: "PROCUREMENT",
          fromStatus: order.procurementStatus,
          toStatus: nextOrderProcStatus,
          changedByUserId: actorUserId,
          note: payload.notes ?? `Procurement updated to ${payload.status}`,
          isCustomerVisible: false,
        },
      });
    }

    if (nextCustomerStatus !== order.customerStatus) {
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          domain: "CUSTOMER",
          fromStatus: order.customerStatus,
          toStatus: nextCustomerStatus,
          changedByUserId: actorUserId,
          note: "Order is being prepared for dispatch.",
          isCustomerVisible: true,
        },
      });
    }

    // Recalculate OrderFinancials supplierCostPkr
    const totalSupplierCost = siblingItems.reduce(
      (sum, item) =>
        sum + (item.unitPurchaseCostPkr ?? 0) * item.orderItem.quantity,
      0
    );

    const existingFin = await tx.orderFinancials.findUnique({
      where: { orderId: order.id },
    });
    if (existingFin) {
      await tx.orderFinancials.update({
        where: { orderId: order.id },
        data: {
          supplierCostPkr: totalSupplierCost,
          estimatedContributionPkr: computeOrderContributionPkr({
            grossRevenuePkr: existingFin.grossRevenuePkr,
            supplierCostPkr: totalSupplierCost,
            inboundTransportPkr: existingFin.inboundTransportPkr,
            packagingCostPkr: existingFin.packagingCostPkr,
            gatewayFeePkr: existingFin.gatewayFeePkr,
            outboundShippingCostPkr: existingFin.outboundShippingCostPkr,
          }),
        },
      });
    }

    return { orderId: order.id, procurementStatus: nextOrderProcStatus };
  });

  await recordAuditLog({
    actorUserId,
    action: "PROCUREMENT_UPDATED",
    entityType: "OrderProcurementItem",
    entityId: procurementItemId,
    metadata: { status: payload.status, orderId: result.orderId },
  });

  return result;
}

export async function dispatchOrderWithTracking(
  orderId: string,
  actorUserId: string,
  payload: {
    courierName: string;
    trackingNumber: string;
    estimatedDeliveryDays?: number;
  }
) {
  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AdminOrderError("Order not found.", 404);
    if (order.customerStatus === "CANCELLED") {
      throw new AdminOrderError("Cannot dispatch a cancelled order.");
    }
    if (
      order.procurementStatus !== "NOT_REQUIRED" &&
      order.procurementStatus !== "INSPECTION_PASSED"
    ) {
      throw new AdminOrderError(
        `Cannot dispatch while internal procurement status is ${order.procurementStatus}. Pre-dispatch QA inspection must pass first.`
      );
    }
    if (order.paymentMethod === "ONLINE_GATEWAY" && order.paymentStatus !== "PAID") {
      throw new AdminOrderError(
        "Cannot dispatch unpaid online gateway order."
      );
    }

    const eta = new Date(
      Date.now() + (payload.estimatedDeliveryDays ?? 3) * 24 * 60 * 60 * 1000
    );

    const next = await tx.order.update({
      where: { id: orderId },
      data: {
        customerStatus: "SHIPPED",
        courierName: payload.courierName.trim(),
        trackingNumber: payload.trackingNumber.trim(),
        estimatedDeliveryDate: eta,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        domain: "CUSTOMER",
        fromStatus: order.customerStatus,
        toStatus: "SHIPPED",
        changedByUserId: actorUserId,
        note: `Dispatched via ${payload.courierName.trim()} (Tracking: ${payload.trackingNumber.trim()}).`,
        isCustomerVisible: true,
      },
    });

    return next;
  });

  await recordAuditLog({
    actorUserId,
    action: "ORDER_DISPATCHED",
    entityType: "Order",
    entityId: orderId,
    metadata: payload,
  });

  return updated;
}

export async function markOrderDelivered(orderId: string, actorUserId: string) {
  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new AdminOrderError("Order not found.", 404);
    if (order.customerStatus !== "SHIPPED") {
      throw new AdminOrderError("Order must be SHIPPED before marking DELIVERED.");
    }

    // Deduct reserved physical stock permanently
    for (const item of order.items) {
      if (item.fulfillmentSource === "CLIENT_PHYSICAL") {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
        });
        if (variant) {
          const prevQty = variant.physicalStockQty;
          const nextQty = Math.max(0, prevQty - item.quantity);
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: {
              physicalStockQty: nextQty,
              reservedPhysicalQty: Math.max(
                0,
                variant.reservedPhysicalQty - item.quantity
              ),
            },
          });

          await tx.inventoryLedger.create({
            data: {
              variantId: item.variantId,
              layer: "CLIENT_PHYSICAL",
              deltaQty: -item.quantity,
              previousQty: prevQty,
              newQty: nextQty,
              reason: "ORDER_DEDUCT",
              orderId: order.id,
              actorUserId,
              note: `Delivered order ${order.orderNumber}`,
            },
          });
        }
      }
    }

    const nextPaymentStatus =
      order.paymentMethod === "COD" ? "PAID" : order.paymentStatus;

    const next = await tx.order.update({
      where: { id: orderId },
      data: {
        customerStatus: "DELIVERED",
        paymentStatus: nextPaymentStatus,
      },
    });

    await tx.customerRiskProfile.upsert({
      where: { phoneNormalized: order.customerPhone },
      update: { deliveredCount: { increment: 1 } },
      create: { phoneNormalized: order.customerPhone, deliveredCount: 1 },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        domain: "CUSTOMER",
        fromStatus: order.customerStatus,
        toStatus: "DELIVERED",
        changedByUserId: actorUserId,
        note: "Order delivered to customer.",
        isCustomerVisible: true,
      },
    });

    return next;
  });

  await recordAuditLog({
    actorUserId,
    action: "ORDER_DELIVERED",
    entityType: "Order",
    entityId: orderId,
  });

  return updated;
}

export async function cancelOrderWithRestoration(
  orderId: string,
  actorUserId: string,
  params: { reason: string; isCodRefused?: boolean }
) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        paymentTransactions: {
          where: { status: "SUCCEEDED" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
    if (!order) throw new AdminOrderError("Order not found.", 404);
    if (order.customerStatus === "DELIVERED" || order.customerStatus === "CANCELLED") {
      throw new AdminOrderError("Cannot cancel a delivered or already cancelled order.");
    }

    // Restore reserved physical stock atomically
    for (const item of order.items) {
      if (item.fulfillmentSource === "CLIENT_PHYSICAL") {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
        });
        if (variant) {
          const prevAvail = variant.physicalStockQty - variant.reservedPhysicalQty;
          const nextReserved = Math.max(
            0,
            variant.reservedPhysicalQty - item.quantity
          );
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { reservedPhysicalQty: nextReserved },
          });

          await tx.inventoryLedger.create({
            data: {
              variantId: item.variantId,
              layer: "CLIENT_PHYSICAL",
              deltaQty: item.quantity,
              previousQty: prevAvail,
              newQty: variant.physicalStockQty - nextReserved,
              reason: "ORDER_CANCEL_RESTORE",
              orderId: order.id,
              actorUserId,
              note: `Restored from cancelled order ${order.orderNumber}`,
            },
          });
        }
      }
    }

    const needsRefund = order.paymentStatus === "PAID";
    const nextPaymentStatus = needsRefund ? "REFUND_PENDING" : order.paymentStatus;

    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        customerStatus: "CANCELLED",
        paymentStatus: nextPaymentStatus,
        cancelledReason: params.reason.trim(),
        cancelledAt: new Date(),
      },
    });

    if (needsRefund) {
      await tx.refundRecord.create({
        data: {
          orderId: order.id,
          paymentTransactionId: order.paymentTransactions[0]?.id ?? null,
          amountPkr: order.totalPkr,
          method:
            order.paymentMethod === "ONLINE_GATEWAY"
              ? "GATEWAY_REFUND"
              : "BANK_PAYOUT",
          reason: params.reason.trim(),
          status: "REQUESTED",
          processedByUserId: actorUserId,
        },
      });
    }

    const profile = await tx.customerRiskProfile.findUnique({
      where: { phoneNormalized: order.customerPhone },
    });
    const nextRefused =
      (profile?.codRefusedCount ?? 0) + (params.isCodRefused ? 1 : 0);

    await tx.customerRiskProfile.upsert({
      where: { phoneNormalized: order.customerPhone },
      update: {
        cancelledCount: { increment: 1 },
        codRefusedCount: params.isCodRefused ? { increment: 1 } : undefined,
        isFlagged: nextRefused >= 2 ? true : undefined,
      },
      create: {
        phoneNormalized: order.customerPhone,
        cancelledCount: 1,
        codRefusedCount: params.isCodRefused ? 1 : 0,
        isFlagged: nextRefused >= 2,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        domain: "CUSTOMER",
        fromStatus: order.customerStatus,
        toStatus: "CANCELLED",
        changedByUserId: actorUserId,
        note: params.reason.trim(),
        isCustomerVisible: true,
      },
    });

    return { updatedOrder, refundCreated: needsRefund };
  });

  await recordAuditLog({
    actorUserId,
    action: params.isCodRefused ? "ORDER_COD_REFUSED" : "ORDER_CANCELLED",
    entityType: "Order",
    entityId: orderId,
    metadata: params,
  });

  return result;
}

export async function updateOrderFinancialCosts(
  orderId: string,
  actorUserId: string,
  costs: {
    inboundTransportPkr: number;
    packagingCostPkr: number;
    gatewayFeePkr: number;
    outboundShippingCostPkr: number;
  }
) {
  const fin = await prisma.orderFinancials.findUnique({ where: { orderId } });
  if (!fin) throw new AdminOrderError("Order financials record not found.", 404);

  const contribution = computeOrderContributionPkr({
    grossRevenuePkr: fin.grossRevenuePkr,
    supplierCostPkr: fin.supplierCostPkr,
    ...costs,
  });

  const updated = await prisma.orderFinancials.update({
    where: { orderId },
    data: {
      ...costs,
      estimatedContributionPkr: contribution,
    },
  });

  await recordAuditLog({
    actorUserId,
    action: "ORDER_FINANCIALS_UPDATED",
    entityType: "OrderFinancials",
    entityId: updated.id,
    metadata: { orderId, ...costs, estimatedContributionPkr: contribution },
  });

  return updated;
}

export async function updateRefundStatus(
  refundId: string,
  actorUserId: string,
  payload: { status: RefundStatus; externalRef?: string }
) {
  const updated = await prisma.$transaction(async (tx) => {
    const refund = await tx.refundRecord.findUnique({
      where: { id: refundId },
      include: { order: true },
    });
    if (!refund) throw new AdminOrderError("Refund record not found.", 404);

    const next = await tx.refundRecord.update({
      where: { id: refundId },
      data: {
        status: payload.status,
        externalRef: payload.externalRef ?? refund.externalRef,
        processedByUserId: actorUserId,
        processedAt:
          payload.status === "COMPLETED" || payload.status === "REJECTED"
            ? new Date()
            : refund.processedAt,
      },
    });

    if (payload.status === "COMPLETED") {
      const nextPaymentStatus =
        refund.amountPkr >= refund.order.totalPkr
          ? "REFUNDED"
          : "PARTIALLY_REFUNDED";

      await tx.order.update({
        where: { id: refund.orderId },
        data: { paymentStatus: nextPaymentStatus },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: refund.orderId,
          domain: "PAYMENT",
          fromStatus: refund.order.paymentStatus,
          toStatus: nextPaymentStatus,
          changedByUserId: actorUserId,
          note: `Refund of ${formatPkr(refund.amountPkr)} completed (${payload.externalRef ?? refund.method}).`,
          isCustomerVisible: true,
        },
      });
    }

    return next;
  });

  await recordAuditLog({
    actorUserId,
    action: "REFUND_STATUS_UPDATED",
    entityType: "RefundRecord",
    entityId: refundId,
    metadata: payload,
  });

  return updated;
}
