import { notFound, redirect } from "next/navigation";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { getAdminOrderDetail } from "@/modules/orders/admin-orders.service";
import { AdminNavShell } from "@/components/admin/AdminNavShell";
import { AdminOrderDetailClient } from "@/components/admin/AdminOrderDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.ORDERS_READ)) {
    redirect("/admin");
  }

  const { id } = await params;
  const canViewMargins = hasPermission(
    session.permissions,
    PERMISSIONS.FINANCIALS_MARGINS_READ
  );
  const canViewCosts = hasPermission(
    session.permissions,
    PERMISSIONS.SUPPLIERS_COST_READ
  );

  const detail = await getAdminOrderDetail(id, canViewMargins, canViewCosts);
  if (!detail) {
    notFound();
  }

  return (
    <AdminNavShell user={session} activeTab="orders">
      <AdminOrderDetailClient
        order={JSON.parse(JSON.stringify(detail))}
        permissions={{
          canConfirm: hasPermission(
            session.permissions,
            PERMISSIONS.ORDERS_VERIFY_AND_CONFIRM
          ),
          canProcure: hasPermission(
            session.permissions,
            PERMISSIONS.ORDERS_PROCURE_AND_INSPECT
          ),
          canDispatch: hasPermission(
            session.permissions,
            PERMISSIONS.ORDERS_DISPATCH_AND_TRACK
          ),
          canCancel: hasPermission(session.permissions, PERMISSIONS.ORDERS_CANCEL),
          canViewMargins,
          canEditCosts: hasPermission(
            session.permissions,
            PERMISSIONS.FINANCIALS_EDIT_COSTS
          ),
          canManageRefunds: hasPermission(
            session.permissions,
            PERMISSIONS.PAYMENTS_REFUNDS_MANAGE
          ),
        }}
      />
    </AdminNavShell>
  );
}
