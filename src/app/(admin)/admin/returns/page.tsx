import { redirect } from "next/navigation";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { listAdminReturnRequests } from "@/modules/returns/returns.service";
import { AdminNavShell } from "@/components/admin/AdminNavShell";
import { AdminReturnsClient } from "@/components/admin/AdminReturnsClient";

export const dynamic = "force-dynamic";

export default async function AdminReturnsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.RETURNS_MANAGE)) {
    redirect("/admin");
  }

  const requests = await listAdminReturnRequests();

  return (
    <AdminNavShell user={session} activeTab="returns">
      <AdminReturnsClient requests={JSON.parse(JSON.stringify(requests))} />
    </AdminNavShell>
  );
}
