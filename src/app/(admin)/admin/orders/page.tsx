import { redirect } from "next/navigation";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { listAdminOrders } from "@/modules/orders/admin-orders.service";
import { AdminNavShell } from "@/components/admin/AdminNavShell";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

interface AdminOrdersPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminOrdersPage({
  searchParams,
}: AdminOrdersPageProps) {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.ORDERS_READ)) {
    redirect("/admin");
  }

  const sp = await searchParams;
  const filter = Array.isArray(sp.filter) ? sp.filter[0] : sp.filter;
  const canViewMargins = hasPermission(
    session.permissions,
    PERMISSIONS.FINANCIALS_MARGINS_READ
  );

  const orders = await listAdminOrders(canViewMargins);

  return (
    <AdminNavShell user={session} activeTab="orders">
      <AdminOrdersClient
        orders={orders}
        initialFilter={filter ?? "ALL"}
        canViewMargins={canViewMargins}
      />
    </AdminNavShell>
  );
}
