"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPkr } from "@/config/brand.config";

interface OrderDetailData {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  city: string;
  shippingAddress: string;
  deliveryNotes: string | null;
  paymentMethod: string;
  paymentStatus: string;
  customerStatus: string;
  procurementStatus: string;
  codVerificationStatus: string;
  codRiskReasons: string[];
  subtotalPkr: number;
  shippingFeePkr: number;
  totalPkr: number;
  courierName: string | null;
  trackingNumber: string | null;
  cancelledReason: string | null;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    variantTitleSnapshot: string;
    skuSnapshot: string;
    quantity: number;
    unitSellingPricePkr: number;
    lineTotalPkr: number;
    fulfillmentSource: string;
    procurementItem: {
      id: string;
      supplierId: string | null;
      status: string;
      unitPurchaseCostPkr: number | null;
      supplierConfirmedQty: number | null;
      serialNumber: string | null;
      inspectionChecklist: Record<string, boolean> | null;
      notes: string | null;
      supplier: { id: string; name: string; whatsapp: string | null } | null;
    } | null;
    availableSuppliers: Array<{
      supplierId: string;
      supplierName: string;
      whatsapp: string | null;
      phone: string;
      verificationStatus: string;
      lastSupplierQty: number;
      purchaseCostPkr: number | null;
    }>;
  }>;
  financials: {
    grossRevenuePkr: number;
    supplierCostPkr: number;
    inboundTransportPkr: number;
    packagingCostPkr: number;
    gatewayFeePkr: number;
    outboundShippingCostPkr: number;
    estimatedContributionPkr: number;
  } | null;
  refunds: Array<{
    id: string;
    amountPkr: number;
    method: string;
    reason: string;
    status: string;
    externalRef: string | null;
  }>;
  statusHistory: Array<{
    id: string;
    domain: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    isCustomerVisible: boolean;
    createdAt: string | Date;
    changedByUser: { name: string } | null;
  }>;
  riskProfile: {
    totalOrders: number;
    deliveredCount: number;
    codRefusedCount: number;
    cancelledCount: number;
    isFlagged: boolean;
  } | null;
  whatsappTemplates: {
    confirmOrderUrl: string;
    confirmOrderText: string;
    dispatchUrl: string;
    dispatchText: string;
    unavailableUrl: string;
    unavailableText: string;
  };
}

interface AdminOrderDetailClientProps {
  order: OrderDetailData;
  permissions: {
    canConfirm: boolean;
    canProcure: boolean;
    canDispatch: boolean;
    canCancel: boolean;
    canViewMargins: boolean;
    canEditCosts: boolean;
    canManageRefunds: boolean;
  };
}

const DEFAULT_CHECKLIST = {
  modelMatch: false,
  physicalOk: false,
  functionalOk: false,
  accessoriesComplete: false,
  warrantyDocPresent: false,
  packagingOk: false,
};

export function AdminOrderDetailClient({
  order,
  permissions,
}: AdminOrderDetailClientProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [courierName, setCourierName] = useState(order.courierName ?? "TCS");
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber ?? "");
  const [cancelReason, setCancelReason] = useState("");
  const [isCodRefused, setIsCodRefused] = useState(false);

  const [inboundCost, setInboundCost] = useState(
    order.financials?.inboundTransportPkr ?? 150
  );
  const [packagingCost, setPackagingCost] = useState(
    order.financials?.packagingCostPkr ?? 100
  );
  const [gatewayFee, setGatewayFee] = useState(
    order.financials?.gatewayFeePkr ?? 0
  );
  const [outboundCost, setOutboundCost] = useState(
    order.financials?.outboundShippingCostPkr ?? order.shippingFeePkr
  );

  async function callOrderApi(payload: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Operation failed.");
        return;
      }
      setFeedback(successMsg);
      router.refresh();
    } catch {
      setError("Network error while updating order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-brand-primary hover:underline"
          >
            ← Back to Orders Queue
          </Link>
          <h1 className="mt-1 font-mono text-xl font-bold text-brand-ink sm:text-2xl">
            {order.orderNumber}
          </h1>
          <p className="text-xs text-brand-ink-muted">
            Customer: <strong>{order.customerStatus}</strong> · Procurement:{" "}
            <strong>{order.procurementStatus}</strong> · Payment:{" "}
            <strong>
              {order.paymentMethod} ({order.paymentStatus})
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={order.whatsappTemplates.confirmOrderUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            WhatsApp: Confirm Order
          </a>
          <a
            href={order.whatsappTemplates.dispatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center rounded-xl border border-emerald-600 px-3.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            WhatsApp: Dispatch Info
          </a>
          <a
            href={order.whatsappTemplates.unavailableUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center rounded-xl border border-amber-500 px-3.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
          >
            WhatsApp: Stock Issue
          </a>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      {/* COD Risk Banner */}
      {order.codVerificationStatus === "FLAGGED" && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <p className="font-bold">COD Risk Alert — Additional Verification Recommended</p>
          <p className="mt-1">
            Reasons: {order.codRiskReasons.join("; ") || "Repeat COD refusals"}
            {order.riskProfile &&
              ` (History: ${order.riskProfile.deliveredCount} delivered, ${order.riskProfile.codRefusedCount} refused)`}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Customer Info, Items & Internal Procurement */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
            <h2 className="text-sm font-bold text-brand-ink">
              Customer & Shipping Details
            </h2>
            <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-brand-ink-muted">Name</dt>
                <dd className="font-semibold text-brand-ink">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-brand-ink-muted">Phone</dt>
                <dd className="font-semibold text-brand-ink">{order.customerPhone}</dd>
              </div>
              <div>
                <dt className="text-brand-ink-muted">City</dt>
                <dd className="font-semibold text-brand-ink">{order.city}</dd>
              </div>
              <div>
                <dt className="text-brand-ink-muted">Order Total</dt>
                <dd className="font-bold text-brand-ink">{formatPkr(order.totalPkr)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-brand-ink-muted">Address</dt>
                <dd className="font-medium text-brand-ink">{order.shippingAddress}</dd>
              </div>
              {order.deliveryNotes && (
                <div className="sm:col-span-2">
                  <dt className="text-brand-ink-muted">Notes</dt>
                  <dd className="text-brand-ink">{order.deliveryNotes}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Items & Separated Procurement + Inspection */}
          <section className="space-y-4 rounded-2xl border border-brand-border bg-brand-surface p-5">
            <h2 className="text-sm font-bold text-brand-ink">
              Order Items & Internal Procurement / Pre-Dispatch QA
            </h2>

            {order.items.map((item) => (
              <ProcurementItemCard
                key={item.id}
                item={item}
                orderNumber={order.orderNumber}
                canProcure={permissions.canProcure}
                busy={busy}
                onSave={(payload) =>
                  callOrderApi(
                    { action: "UPDATE_PROCUREMENT", ...payload },
                    `Procurement updated for ${item.skuSnapshot}.`
                  )
                }
              />
            ))}
          </section>

          {/* Audit / Status Timeline */}
          <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
            <h2 className="text-sm font-bold text-brand-ink">
              Separated Status History (Customer + Internal)
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs">
              {order.statusHistory.map((h) => (
                <li
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2"
                >
                  <div>
                    <span className="mr-2 rounded bg-[#202028] px-1.5 py-0.5 text-[10px] font-bold">
                      {h.domain}
                    </span>
                    <span className="font-semibold text-brand-ink">
                      {h.toStatus}
                    </span>
                    {h.note && (
                      <p className="mt-0.5 text-brand-ink-muted">{h.note}</p>
                    )}
                  </div>
                  <div className="text-right text-[11px] text-slate-400">
                    <p>{h.isCustomerVisible ? "Customer Visible" : "Internal Only"}</p>
                    <p>{h.changedByUser?.name ?? "System"}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right Column: Customer Actions, Dispatch, Margins & Refunds */}
        <div className="space-y-6 lg:col-span-5">
          {permissions.canConfirm &&
            order.customerStatus === "PENDING_CONFIRMATION" && (
              <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
                <h2 className="text-sm font-bold text-brand-ink">
                  Step 1: Verify & Confirm Order
                </h2>
                <p className="mt-1 text-xs text-brand-ink-muted">
                  Confirm customer intent via WhatsApp/call (for COD) before purchasing from supplier.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    callOrderApi(
                      { action: "CONFIRM_ORDER", orderId: order.id },
                      "Order confirmed."
                    )
                  }
                  className="mt-3 min-h-[44px] w-full rounded-xl bg-brand-primary text-xs font-semibold text-white hover:bg-brand-primary-hover disabled:opacity-60"
                >
                  Verify & Confirm Order
                </button>
              </section>
            )}

          {permissions.canDispatch &&
            ["CONFIRMED", "PROCESSING"].includes(order.customerStatus) && (
              <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
                <h2 className="text-sm font-bold text-brand-ink">
                  Courier & Dispatch
                </h2>
                <div className="mt-3 space-y-3">
                  <input
                    type="text"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="Courier (TCS, Leopards, PostEx, Trax)"
                    className="min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Tracking Number"
                    className="min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy || !trackingNumber.trim()}
                    onClick={() =>
                      callOrderApi(
                        {
                          action: "DISPATCH_ORDER",
                          orderId: order.id,
                          courierName,
                          trackingNumber,
                        },
                        "Order marked SHIPPED with tracking."
                      )
                    }
                    className="min-h-[44px] w-full rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    Assign Tracking & Mark Shipped
                  </button>
                </div>
              </section>
            )}

          {permissions.canDispatch && order.customerStatus === "SHIPPED" && (
            <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
              <h2 className="text-sm font-bold text-brand-ink">
                Delivery Completion
              </h2>
              <p className="mt-1 text-xs text-brand-ink-muted">
                Courier: {order.courierName} · Tracking: {order.trackingNumber}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  callOrderApi(
                    { action: "MARK_DELIVERED", orderId: order.id },
                    "Order marked DELIVERED and COD payment reconciled."
                  )
                }
                className="mt-3 min-h-[44px] w-full rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Mark Delivered & Reconcile Payment
              </button>
            </section>
          )}

          {/* Financials & Profit Margin (Owner Only) */}
          {permissions.canViewMargins && order.financials && (
            <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
              <h2 className="text-sm font-bold text-brand-ink">
                Order Profitability & Variable Costs
              </h2>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-brand-ink-muted">Gross Revenue</dt>
                  <dd className="font-semibold">
                    {formatPkr(order.financials.grossRevenuePkr)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-brand-ink-muted">Supplier Cost</dt>
                  <dd className="font-semibold text-rose-700">
                    - {formatPkr(order.financials.supplierCostPkr)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold">
                  <dt>Contribution Before Overhead</dt>
                  <dd
                    className={
                      order.financials.estimatedContributionPkr >= 0
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }
                  >
                    {formatPkr(order.financials.estimatedContributionPkr)}
                  </dd>
                </div>
              </dl>

              {permissions.canEditCosts && (
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 text-xs">
                  <label>
                    <span className="text-[11px] text-brand-ink-muted">Inbound (Rs)</span>
                    <input
                      type="number"
                      value={inboundCost}
                      onChange={(e) => setInboundCost(Number(e.target.value) || 0)}
                      className="mt-0.5 min-h-[36px] w-full rounded-lg border border-brand-border px-2"
                    />
                  </label>
                  <label>
                    <span className="text-[11px] text-brand-ink-muted">Packaging (Rs)</span>
                    <input
                      type="number"
                      value={packagingCost}
                      onChange={(e) => setPackagingCost(Number(e.target.value) || 0)}
                      className="mt-0.5 min-h-[36px] w-full rounded-lg border border-brand-border px-2"
                    />
                  </label>
                  <label>
                    <span className="text-[11px] text-brand-ink-muted">Gateway Fee (Rs)</span>
                    <input
                      type="number"
                      value={gatewayFee}
                      onChange={(e) => setGatewayFee(Number(e.target.value) || 0)}
                      className="mt-0.5 min-h-[36px] w-full rounded-lg border border-brand-border px-2"
                    />
                  </label>
                  <label>
                    <span className="text-[11px] text-brand-ink-muted">Outbound Courier (Rs)</span>
                    <input
                      type="number"
                      value={outboundCost}
                      onChange={(e) => setOutboundCost(Number(e.target.value) || 0)}
                      className="mt-0.5 min-h-[36px] w-full rounded-lg border border-brand-border px-2"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      callOrderApi(
                        {
                          action: "UPDATE_COSTS",
                          orderId: order.id,
                          inboundTransportPkr: inboundCost,
                          packagingCostPkr: packagingCost,
                          gatewayFeePkr: gatewayFee,
                          outboundShippingCostPkr: outboundCost,
                        },
                        "Variable costs & contribution updated."
                      )
                    }
                    className="col-span-2 mt-1 min-h-[38px] rounded-xl bg-slate-900 text-xs font-semibold text-white"
                  >
                    Recalculate Margin
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Refunds */}
          {order.refunds.length > 0 && (
            <section className="rounded-2xl border border-brand-border bg-brand-surface p-5">
              <h2 className="text-sm font-bold text-brand-ink">Refund Records</h2>
              <div className="mt-3 space-y-3 text-xs">
                {order.refunds.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-white/10 bg-[#16161b] p-3"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>{formatPkr(r.amountPkr)}</span>
                      <span>{r.status}</span>
                    </div>
                    <p className="mt-1 text-brand-ink-muted">{r.reason}</p>
                    {permissions.canManageRefunds && r.status !== "COMPLETED" && (
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            callOrderApi(
                              {
                                action: "UPDATE_REFUND",
                                refundId: r.id,
                                status: "COMPLETED",
                                externalRef: `REF-${order.orderNumber}`,
                              },
                              "Refund marked COMPLETED."
                            )
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white"
                        >
                          Mark Refund Completed
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Cancel / COD Refusal */}
          {permissions.canCancel &&
            !["CANCELLED", "DELIVERED"].includes(order.customerStatus) && (
              <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
                <h2 className="text-sm font-bold text-rose-800">
                  Cancel Order / Failed COD Delivery
                </h2>
                <p className="mt-1 text-xs text-rose-700">
                  Automatically restores reserved physical stock and creates a refund record if prepaid.
                </p>
                <div className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason (e.g., Supplier out of stock / Customer refused COD)"
                    className="min-h-[40px] w-full rounded-xl border border-rose-200 bg-[#131317] px-3 text-xs"
                  />
                  <label className="flex items-center gap-2 text-xs text-rose-900">
                    <input
                      type="checkbox"
                      checked={isCodRefused}
                      onChange={(e) => setIsCodRefused(e.target.checked)}
                    />
                    <span>Record as COD delivery refusal (updates risk profile)</span>
                  </label>
                  <button
                    type="button"
                    disabled={busy || cancelReason.trim().length < 3}
                    onClick={() =>
                      callOrderApi(
                        {
                          action: "CANCEL_ORDER",
                          orderId: order.id,
                          reason: cancelReason,
                          isCodRefused,
                        },
                        "Order cancelled & stock restored."
                      )
                    }
                    className="min-h-[42px] w-full rounded-xl bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    Cancel Order
                  </button>
                </div>
              </section>
            )}
        </div>
      </div>
    </div>
  );
}

function ProcurementItemCard({
  item,
  orderNumber,
  canProcure,
  busy,
  onSave,
}: {
  item: OrderDetailData["items"][number];
  orderNumber: string;
  canProcure: boolean;
  busy: boolean;
  onSave: (payload: Record<string, unknown>) => void;
}) {
  const proc = item.procurementItem;
  const [supplierId, setSupplierId] = useState(proc?.supplierId ?? "");
  const [status, setStatus] = useState(proc?.status ?? "STOCK_CHECK_PENDING");
  const [cost, setCost] = useState(
    proc?.unitPurchaseCostPkr !== null && proc?.unitPurchaseCostPkr !== undefined
      ? String(proc.unitPurchaseCostPkr)
      : ""
  );
  const [serialNumber, setSerialNumber] = useState(proc?.serialNumber ?? "");
  const [notes, setNotes] = useState(proc?.notes ?? "");
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    ...DEFAULT_CHECKLIST,
    ...(proc?.inspectionChecklist ?? {}),
  });

  const selectedSupplier = item.availableSuppliers.find(
    (s) => s.supplierId === supplierId
  );

  const supplierWaUrl =
    selectedSupplier?.whatsapp || selectedSupplier?.phone
      ? `https://wa.me/${(selectedSupplier.whatsapp ?? selectedSupplier.phone).replace(
          /\D/g,
          ""
        )}?text=${encodeURIComponent(
          `Assalam-o-Alaikum ${selectedSupplier.supplierName}, checking availability & latest price for SKU ${item.skuSnapshot} (${item.productNameSnapshot}), Qty: ${item.quantity} for order ${orderNumber}.`
        )}`
      : null;

  return (
    <div className="rounded-xl border border-white/10 bg-[#16161b]/70 p-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-brand-ink">{item.productNameSnapshot}</p>
          <p className="text-brand-ink-muted">
            {item.variantTitleSnapshot} · SKU: {item.skuSnapshot} · Qty: {item.quantity}
          </p>
        </div>
        <span className="rounded-full bg-[#131317] px-2.5 py-0.5 text-[11px] font-semibold text-brand-ink ring-1 ring-slate-200">
          {item.fulfillmentSource === "CLIENT_PHYSICAL"
            ? "Client Physical Stock"
            : "Supplier Procurement"}
        </span>
      </div>

      {proc && (
        <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <label>
              <span className="text-[11px] font-semibold text-slate-600">
                Supplier
              </span>
              <select
                disabled={!canProcure}
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="mt-0.5 min-h-[38px] w-full rounded-lg border border-brand-border bg-[#131317] px-2"
              >
                <option value="">Unassigned</option>
                {item.availableSuppliers.map((s) => (
                  <option key={s.supplierId} value={s.supplierId}>
                    {s.supplierName} ({s.verificationStatus})
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="text-[11px] font-semibold text-slate-600">
                Procurement Status
              </span>
              <select
                disabled={!canProcure}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-0.5 min-h-[38px] w-full rounded-lg border border-brand-border bg-[#131317] px-2"
              >
                <option value="STOCK_CHECK_PENDING">Stock Check Pending</option>
                <option value="SUPPLIER_CONFIRMED">Supplier Confirmed</option>
                <option value="PURCHASE_REQUESTED">Purchase Requested</option>
                <option value="RECEIVED">Received at Warehouse</option>
                <option value="INSPECTION_PASSED">Inspection Passed</option>
                <option value="INSPECTION_FAILED">Inspection Failed</option>
                <option value="UNAVAILABLE">Unavailable at Supplier</option>
              </select>
            </label>

            <label>
              <span className="text-[11px] font-semibold text-slate-600">
                Unit Purchase Cost (PKR)
              </span>
              <input
                type="number"
                disabled={!canProcure}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="e.g. 12800"
                className="mt-0.5 min-h-[38px] w-full rounded-lg border border-brand-border bg-[#131317] px-2"
              />
            </label>
          </div>

          {/* Pre-Dispatch Quality Inspection Checklist */}
          <div className="rounded-lg border border-white/10 bg-[#131317] p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Pre-Dispatch Quality Inspection Checklist
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {[
                ["modelMatch", "Model Matches"],
                ["physicalOk", "Physical Condition OK"],
                ["functionalOk", "Functional Test OK"],
                ["accessoriesComplete", "All Accessories"],
                ["warrantyDocPresent", "Warranty Card"],
                ["packagingOk", "Packaging Sealed/OK"],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    disabled={!canProcure}
                    checked={Boolean(checklist[key])}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                disabled={!canProcure}
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="Serial Number (if applicable)"
                className="min-h-[36px] rounded-lg border border-brand-border px-2.5"
              />
              <input
                type="text"
                disabled={!canProcure}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Internal procurement / QA notes"
                className="min-h-[36px] rounded-lg border border-brand-border px-2.5"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {supplierWaUrl && (
              <a
                href={supplierWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center rounded-lg border border-emerald-600 px-3 font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                WhatsApp Supplier Check
              </a>
            )}
            {canProcure && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onSave({
                    procurementItemId: proc.id,
                    supplierId: supplierId || null,
                    status,
                    unitPurchaseCostPkr: cost ? Number(cost) : null,
                    serialNumber: serialNumber || null,
                    inspectionChecklist: checklist,
                    notes: notes || null,
                  })
                }
                className="min-h-[38px] rounded-xl bg-brand-primary px-4 font-semibold text-white hover:bg-brand-primary-hover disabled:opacity-60"
              >
                Save Procurement & QA
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
