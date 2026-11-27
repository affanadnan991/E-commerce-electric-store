import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAuthRouteError,
  requirePermission,
} from "@/modules/rbac/guard";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import {
  cancelOrderWithRestoration,
  dispatchOrderWithTracking,
  getAdminOrderDetail,
  listAdminOrders,
  markOrderDelivered,
  updateOrderFinancialCosts,
  updateProcurementAndInspection,
  updateRefundStatus,
  verifyAndConfirmOrder,
  AdminOrderError,
} from "@/modules/orders/admin-orders.service";

export async function GET() {
  try {
    const user = await requirePermission(PERMISSIONS.ORDERS_READ);
    const includeFinancials = hasPermission(
      user.permissions,
      PERMISSIONS.FINANCIALS_MARGINS_READ
    );
    const orders = await listAdminOrders(includeFinancials);
    return NextResponse.json({ orders });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

const orderActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CONFIRM_ORDER"),
    orderId: z.string().min(1),
    note: z.string().max(300).optional(),
  }),
  z.object({
    action: z.literal("UPDATE_PROCUREMENT"),
    procurementItemId: z.string().min(1),
    supplierId: z.string().nullable().optional(),
    status: z.enum([
      "STOCK_CHECK_PENDING",
      "SUPPLIER_CONFIRMED",
      "PURCHASE_REQUESTED",
      "RECEIVED",
      "INSPECTION_PASSED",
      "INSPECTION_FAILED",
      "UNAVAILABLE",
    ]),
    unitPurchaseCostPkr: z.coerce.number().int().min(0).nullable().optional(),
    supplierConfirmedQty: z.coerce.number().int().min(0).nullable().optional(),
    serialNumber: z.string().max(120).nullable().optional(),
    inspectionChecklist: z.record(z.boolean()).nullable().optional(),
    notes: z.string().max(500).nullable().optional(),
  }),
  z.object({
    action: z.literal("DISPATCH_ORDER"),
    orderId: z.string().min(1),
    courierName: z.string().trim().min(2).max(80),
    trackingNumber: z.string().trim().min(3).max(80),
    estimatedDeliveryDays: z.coerce.number().int().min(1).max(30).optional(),
  }),
  z.object({
    action: z.literal("MARK_DELIVERED"),
    orderId: z.string().min(1),
  }),
  z.object({
    action: z.literal("CANCEL_ORDER"),
    orderId: z.string().min(1),
    reason: z.string().trim().min(3).max(400),
    isCodRefused: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("UPDATE_COSTS"),
    orderId: z.string().min(1),
    inboundTransportPkr: z.coerce.number().int().min(0),
    packagingCostPkr: z.coerce.number().int().min(0),
    gatewayFeePkr: z.coerce.number().int().min(0),
    outboundShippingCostPkr: z.coerce.number().int().min(0),
  }),
  z.object({
    action: z.literal("UPDATE_REFUND"),
    refundId: z.string().min(1),
    status: z.enum(["REQUESTED", "APPROVED", "PROCESSING", "COMPLETED", "REJECTED"]),
    externalRef: z.string().trim().max(120).optional(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = orderActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order operation payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    switch (data.action) {
      case "CONFIRM_ORDER": {
        const actor = await requirePermission(PERMISSIONS.ORDERS_VERIFY_AND_CONFIRM);
        const res = await verifyAndConfirmOrder(data.orderId, actor.id, data.note);
        return NextResponse.json({ order: res });
      }
      case "UPDATE_PROCUREMENT": {
        const actor = await requirePermission(PERMISSIONS.ORDERS_PROCURE_AND_INSPECT);
        const res = await updateProcurementAndInspection(
          data.procurementItemId,
          actor.id,
          data
        );
        return NextResponse.json({ result: res });
      }
      case "DISPATCH_ORDER": {
        const actor = await requirePermission(PERMISSIONS.ORDERS_DISPATCH_AND_TRACK);
        const res = await dispatchOrderWithTracking(data.orderId, actor.id, data);
        return NextResponse.json({ order: res });
      }
      case "MARK_DELIVERED": {
        const actor = await requirePermission(PERMISSIONS.ORDERS_DISPATCH_AND_TRACK);
        const res = await markOrderDelivered(data.orderId, actor.id);
        return NextResponse.json({ order: res });
      }
      case "CANCEL_ORDER": {
        const actor = await requirePermission(PERMISSIONS.ORDERS_CANCEL);
        const res = await cancelOrderWithRestoration(data.orderId, actor.id, {
          reason: data.reason,
          isCodRefused: data.isCodRefused,
        });
        return NextResponse.json(res);
      }
      case "UPDATE_COSTS": {
        const actor = await requirePermission(PERMISSIONS.FINANCIALS_EDIT_COSTS);
        const res = await updateOrderFinancialCosts(data.orderId, actor.id, data);
        return NextResponse.json({ financials: res });
      }
      case "UPDATE_REFUND": {
        const actor = await requirePermission(PERMISSIONS.PAYMENTS_REFUNDS_MANAGE);
        const res = await updateRefundStatus(data.refundId, actor.id, {
          status: data.status,
          externalRef: data.externalRef,
        });
        return NextResponse.json({ refund: res });
      }
    }
  } catch (error) {
    if (error instanceof AdminOrderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    return handleAuthRouteError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requirePermission(PERMISSIONS.ORDERS_READ);
    const orderId = req.nextUrl.searchParams.get("orderId");
    if (!orderId) {
      return NextResponse.json({ error: "orderId required." }, { status: 400 });
    }
    const detail = await getAdminOrderDetail(
      orderId,
      hasPermission(user.permissions, PERMISSIONS.FINANCIALS_MARGINS_READ),
      hasPermission(user.permissions, PERMISSIONS.SUPPLIERS_COST_READ)
    );
    if (!detail) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json({ order: detail });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
