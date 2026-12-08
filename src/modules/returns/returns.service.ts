import { randomBytes } from "node:crypto";
import { ReturnReason, ReturnRequestStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/audit.service";
import { normalizePkPhone } from "@/modules/checkout/phone";

export class ReturnPortalError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ReturnPortalError";
    this.statusCode = statusCode;
  }
}

function generateReturnNumber(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  return `RET-${ymd}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

export async function lookupOrderForReturn(orderNumber: string, phone: string) {
  const normalizedPhone = normalizePkPhone(phone);
  const order = await prisma.order.findUnique({
    where: { orderNumber: orderNumber.trim().toUpperCase() },
    include: {
      items: true,
      returnRequests: {
        orderBy: { createdAt: "desc" },
        include: { orderItem: { select: { productNameSnapshot: true } } },
      },
    },
  });

  if (!order || order.customerPhone !== normalizedPhone) {
    throw new ReturnPortalError(
      "No matching order found for that Order Number and Phone Number.",
      404
    );
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerStatus: order.customerStatus,
    isEligible: order.customerStatus === "DELIVERED",
    items: order.items.map((item) => ({
      id: item.id,
      productName: item.productNameSnapshot,
      variantTitle: item.variantTitleSnapshot,
      sku: item.skuSnapshot,
      quantity: item.quantity,
      lineTotalPkr: item.lineTotalPkr,
    })),
    existingRequests: order.returnRequests.map((r) => ({
      id: r.id,
      requestNumber: r.requestNumber,
      productName: r.orderItem.productNameSnapshot,
      reason: r.reason,
      status: r.status,
      resolutionNotes: r.resolutionNotes,
      createdAt: r.createdAt,
    })),
  };
}

export async function submitReturnOrWarrantyRequest(input: {
  orderNumber: string;
  phone: string;
  orderItemId: string;
  reason: ReturnReason;
  description: string;
}) {
  const normalizedPhone = normalizePkPhone(input.phone);
  const order = await prisma.order.findUnique({
    where: { orderNumber: input.orderNumber.trim().toUpperCase() },
    include: { items: true },
  });

  if (!order || order.customerPhone !== normalizedPhone) {
    throw new ReturnPortalError("Order not found.", 404);
  }
  if (order.customerStatus !== "DELIVERED") {
    throw new ReturnPortalError(
      "Return or warranty requests can only be submitted for delivered orders."
    );
  }

  const orderItem = order.items.find((i) => i.id === input.orderItemId);
  if (!orderItem) {
    throw new ReturnPortalError("Selected item does not belong to this order.");
  }

  const openExisting = await prisma.returnRequest.findFirst({
    where: {
      orderItemId: orderItem.id,
      status: { in: ["SUBMITTED", "UNDER_REVIEW", "APPROVED"] },
    },
  });
  if (openExisting) {
    throw new ReturnPortalError(
      `An active return request (${openExisting.requestNumber}) already exists for this item.`
    );
  }

  const created = await prisma.returnRequest.create({
    data: {
      requestNumber: generateReturnNumber(),
      orderId: order.id,
      orderItemId: orderItem.id,
      customerPhone: normalizedPhone,
      reason: input.reason,
      description: input.description.trim(),
      status: "SUBMITTED",
    },
  });

  await prisma.orderStatusHistory.create({
    data: {
      orderId: order.id,
      domain: "CUSTOMER",
      fromStatus: order.customerStatus,
      toStatus: order.customerStatus,
      note: `Return/warranty request ${created.requestNumber} submitted (${input.reason}).`,
      isCustomerVisible: true,
    },
  });

  return created;
}

export async function listAdminReturnRequests() {
  return prisma.returnRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      order: { select: { id: true, orderNumber: true, customerName: true, city: true } },
      orderItem: { select: { productNameSnapshot: true, skuSnapshot: true, lineTotalPkr: true } },
      reviewedByUser: { select: { name: true } },
    },
  });
}

export async function updateReturnRequestStatus(
  returnId: string,
  actorUserId: string,
  input: { status: ReturnRequestStatus; resolutionNotes?: string }
) {
  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.returnRequest.findUnique({
      where: { id: returnId },
      include: { order: true },
    });
    if (!existing) throw new ReturnPortalError("Return request not found.", 404);

    const next = await tx.returnRequest.update({
      where: { id: returnId },
      data: {
        status: input.status,
        resolutionNotes: input.resolutionNotes?.trim() || existing.resolutionNotes,
        reviewedByUserId: actorUserId,
        reviewedAt: new Date(),
      },
    });

    if (input.status === "COMPLETED" && existing.order.customerStatus === "DELIVERED") {
      await tx.order.update({
        where: { id: existing.orderId },
        data: { customerStatus: "RETURNED" },
      });
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId: existing.orderId,
        domain: "CUSTOMER",
        fromStatus: existing.order.customerStatus,
        toStatus: input.status === "COMPLETED" ? "RETURNED" : existing.order.customerStatus,
        changedByUserId: actorUserId,
        note: `Return ${existing.requestNumber} marked ${input.status}${
          input.resolutionNotes ? `: ${input.resolutionNotes}` : ""
        }`,
        isCustomerVisible: true,
      },
    });

    return next;
  });

  await recordAuditLog({
    actorUserId,
    action: "RETURN_STATUS_UPDATED",
    entityType: "ReturnRequest",
    entityId: returnId,
    metadata: input,
  });

  return updated;
}
