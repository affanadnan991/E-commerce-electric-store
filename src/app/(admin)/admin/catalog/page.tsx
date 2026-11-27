import { redirect } from "next/navigation";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { getAdminCatalogData } from "@/modules/catalog/admin-catalog.service";
import { AdminNavShell } from "@/components/admin/AdminNavShell";
import { AdminCatalogClient } from "@/components/admin/AdminCatalogClient";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.CATALOG_READ)) {
    redirect("/admin");
  }

  const data = await getAdminCatalogData();
  const canWrite = hasPermission(session.permissions, PERMISSIONS.CATALOG_WRITE);

  return (
    <AdminNavShell user={session} activeTab="catalog">
      <AdminCatalogClient
        products={JSON.parse(JSON.stringify(data.products))}
        categories={data.categories}
        brands={data.brands}
        suppliers={data.suppliers}
        canWrite={canWrite}
      />
    </AdminNavShell>
  );
}
