import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { brandConfig, formatPkr } from "@/config/brand.config";
import { buildOrderWhatsAppTemplate, buildWhatsAppClickToChatUrl } from "@/modules/notifications/notifications.service";
import { verifyOrderConfirmationToken } from "@/modules/orders/confirmation-token";
import { getOrderConfirmationByNumber } from "@/modules/orders/order-lookup.service";

export const dynamic = "force-dynamic";

interface OrderConfirmationPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: OrderConfirmationPageProps) {
  const { orderNumber } = await params;
  const sp = await searchParams;
  const token = Array.isArray(sp.t) ? sp.t[0] : sp.t;

  if (!verifyOrderConfirmationToken(orderNumber, token)) {
    redirect(`/orders/lookup?order=${encodeURIComponent(orderNumber)}`);
  }

  const order = await getOrderConfirmationByNumber(orderNumber);
  if (!order) {
    notFound();
  }

  const isOnlineFailed =
    order.paymentMethod === "ONLINE_GATEWAY" && order.paymentStatus === "FAILED";
  const isOnlinePending =
    order.paymentMethod === "ONLINE_GATEWAY" && order.paymentStatus === "PENDING";

  const waMessage = buildOrderWhatsAppTemplate({
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    totalPkr: order.totalPkr,
    paymentMethod: order.paymentMethod,
  });
  const waConfirmUrl = buildWhatsAppClickToChatUrl(
    brandConfig.contact.whatsappNumber,
    waMessage
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-3">
          {isOnlineFailed ? (
            <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0 text-rose-600" />
          ) : isOnlinePending ? (
            <Clock className="mt-0.5 h-7 w-7 shrink-0 text-amber-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Order Reference: {order.orderNumber}
            </p>
            <h1 className="mt-1 text-xl font-bold text-brand-ink sm:text-2xl">
              {isOnlineFailed
                ? "Order Saved — Online Payment Failed"
                : isOnlinePending
                  ? "Order Saved — Payment Verification Pending"
                  : "Thank You! Your Order Is Received"}
            </h1>
            <p className="mt-1.5 text-sm text-brand-ink-muted">
              {isOnlineFailed
                ? "Your online payment did not succeed, so your order has NOT been marked paid. You can retry payment from Order Lookup."
                : order.paymentMethod === "COD"
                  ? "Our team will verify stock & confirm your Cash on Delivery order shortly before dispatch."
                  : "Your online payment has been verified. Our team is preparing your order for dispatch."}
            </p>
          </div>
        </div>

        {/* Status Summary */}
        <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#131317] p-4 text-xs sm:grid-cols-4">
          <div>
            <p className="text-brand-ink-muted">Order Status</p>
            <p className="mt-0.5 font-bold text-brand-ink">
              {order.customerStatus.replaceAll("_", " ")}
            </p>
          </div>
          <div>
            <p className="text-brand-ink-muted">Payment Method</p>
            <p className="mt-0.5 font-bold text-brand-ink">
              {order.paymentMethod === "COD" ? "Cash on Delivery" : "Online Gateway"}
            </p>
          </div>
          <div>
            <p className="text-brand-ink-muted">Payment Status</p>
            <p className="mt-0.5 font-bold text-brand-ink">
              {order.paymentStatus}
            </p>
          </div>
          <div>
            <p className="text-brand-ink-muted">Destination</p>
            <p className="mt-0.5 font-bold text-brand-ink">{order.city}</p>
          </div>
        </div>

        {/* Items */}
        <div className="mt-6">
          <h2 className="text-sm font-bold text-brand-ink">Order Summary</h2>
          <ul className="mt-2 divide-y divide-white/10 rounded-xl border border-white/10">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-brand-ink">{item.productName}</p>
                  <p className="text-xs text-brand-ink-muted">
                    {item.variantTitle} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-semibold text-brand-ink">
                  {formatPkr(item.lineTotalPkr)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-brand-ink-muted">
              <dt>Subtotal</dt>
              <dd>{formatPkr(order.subtotalPkr)}</dd>
            </div>
            <div className="flex justify-between text-brand-ink-muted">
              <dt>Delivery Fee</dt>
              <dd>
                {order.shippingFeePkr === 0
                  ? "Free"
                  : formatPkr(order.shippingFeePkr)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-brand-ink">
              <dt>Total</dt>
              <dd>{formatPkr(order.totalPkr)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={waConfirmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Confirm via WhatsApp
          </a>
          <Link
            href={`/orders/lookup?order=${encodeURIComponent(order.orderNumber)}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
          >
            Track Order Status
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-brand-border px-5 text-sm font-medium text-brand-ink hover:bg-slate-50"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
