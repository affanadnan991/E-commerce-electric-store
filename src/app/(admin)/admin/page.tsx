import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { AdminNavShell } from "@/components/admin/AdminNavShell";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/admin/login");
  }

  const canReadOrders = hasPermission(session.permissions, PERMISSIONS.ORDERS_READ);
  const canReadSuppliers = hasPermission(session.permissions, PERMISSIONS.SUPPLIERS_READ);
  const canReadCatalog = hasPermission(session.permissions, PERMISSIONS.CATALOG_READ);

  const now = new Date();
  const [
    pendingConfirmOrders,
    procurementPendingOrders,
    readyToDispatchOrders,
    pendingRefunds,
    expiredSupplierLinks,
    costAlertCount,
    publishedProducts,
  ] = await Promise.all([
    canReadOrders
      ? prisma.order.count({ where: { customerStatus: "PENDING_CONFIRMATION" } })
      : 0,
    canReadOrders
      ? prisma.order.count({
          where: {
            customerStatus: { notIn: ["CANCELLED", "DELIVERED"] },
            procurementStatus: {
              in: ["STOCK_CHECK_PENDING", "SUPPLIER_CONFIRMED", "PURCHASE_REQUESTED", "RECEIVED"],
            },
          },
        })
      : 0,
    canReadOrders
      ? prisma.order.count({
          where: {
            customerStatus: { in: ["CONFIRMED", "PROCESSING"] },
            procurementStatus: { in: ["NOT_REQUIRED", "INSPECTION_PASSED"] },
          },
        })
      : 0,
    canReadOrders
      ? prisma.refundRecord.count({
          where: { status: { in: ["REQUESTED", "APPROVED", "PROCESSING"] } },
        })
      : 0,
    canReadSuppliers
      ? prisma.productSupplier.count({
          where: {
            OR: [
              { verificationStatus: "EXPIRED" },
              { verificationStatus: "UNCONFIRMED" },
              {
                verificationStatus: "CONFIRMED",
                verificationExpiresAt: { lte: now },
              },
            ],
          },
        })
      : 0,
    canReadSuppliers
      ? prisma.productSupplier.count({ where: { costChangeAlert: true } })
      : 0,
    canReadCatalog ? prisma.product.count({ where: { isPublished: true } }) : 0,
  ]);

  return (
    <AdminNavShell user={session} activeTab="overview">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-brand-ink sm:text-2xl">
          Operational Overview
        </h1>
        <p className="mt-1 text-sm text-brand-ink-muted">
          Signed in as <strong>{session.roleName}</strong> ({session.permissions.length} RBAC permissions active).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {canReadOrders && (
          <>
            <Link
              href="/admin/orders?filter=PENDING_CONFIRMATION"
              className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm transition hover:border-blue-300"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
                Pending Order Verification
              </p>
              <p className="mt-2 text-3xl font-extrabold text-brand-ink">
                {pendingConfirmOrders}
              </p>
              <p className="mt-1 text-xs text-brand-primary">Review & confirm →</p>
            </Link>

            <Link
              href="/admin/orders?filter=PROCUREMENT"
              className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm transition hover:border-blue-300"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
                Active Supplier Procurement
              </p>
              <p className="mt-2 text-3xl font-extrabold text-brand-ink">
                {procurementPendingOrders}
              </p>
              <p className="mt-1 text-xs text-brand-primary">Verify / inspect →</p>
            </Link>

            <Link
              href="/admin/orders?filter=READY_TO_DISPATCH"
              className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm transition hover:border-blue-300"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
                Ready for Dispatch
              </p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-700">
                {readyToDispatchOrders}
              </p>
              <p className="mt-1 text-xs text-brand-primary">Assign courier →</p>
            </Link>

            <Link
              href="/admin/orders?filter=REFUND_PENDING"
              className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm transition hover:border-blue-300"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
                Open Refunds
              </p>
              <p className="mt-2 text-3xl font-extrabold text-rose-600">
                {pendingRefunds}
              </p>
              <p className="mt-1 text-xs text-brand-primary">Process refunds →</p>
            </Link>
          </>
        )}

        {canReadSuppliers && (
          <>
            <Link
              href="/admin/inventory"
              className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm transition hover:border-blue-300"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
                Supplier Checks Expired / Pending
              </p>
              <p className="mt-2 text-3xl font-extrabold text-amber-700">
                {expiredSupplierLinks}
              </p>
              <p className="mt-1 text-xs text-brand-primary">Verify availability →</p>
            </Link>

            <Link
              href="/admin/inventory"
              className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm transition hover:border-blue-300"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
                Supplier Cost Increase Alerts
              </p>
              <p className="mt-2 text-3xl font-extrabold text-rose-600">
                {costAlertCount}
              </p>
              <p className="mt-1 text-xs text-brand-primary">Review costs →</p>
            </Link>
          </>
        )}

        {canReadCatalog && (
          <Link
            href="/admin/catalog"
            className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm transition hover:border-blue-300"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
              Published Products
            </p>
            <p className="mt-2 text-3xl font-extrabold text-brand-ink">
              {publishedProducts}
            </p>
            <p className="mt-1 text-xs text-brand-primary">Manage catalog →</p>
          </Link>
        )}
      </div>
    </AdminNavShell>
  );
}
