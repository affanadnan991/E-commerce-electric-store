import { redirect } from "next/navigation";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { getDualInventoryAndSuppliersData } from "@/modules/suppliers/suppliers.service";
import { AdminNavShell } from "@/components/admin/AdminNavShell";
import { AdminInventoryClient } from "@/components/admin/AdminInventoryClient";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.SUPPLIERS_READ)) {
    redirect("/admin");
  }

  const canViewCosts = hasPermission(
    session.permissions,
    PERMISSIONS.SUPPLIERS_COST_READ
  );
  const data = await getDualInventoryAndSuppliersData(canViewCosts);

  return (
    <AdminNavShell user={session} activeTab="inventory">
      <AdminInventoryClient
        variants={JSON.parse(JSON.stringify(data.variants))}
        suppliers={JSON.parse(JSON.stringify(data.suppliers))}
        recentLedger={JSON.parse(JSON.stringify(data.recentLedger))}
        permissions={{
          canAdjustPhysical: hasPermission(
            session.permissions,
            PERMISSIONS.INVENTORY_PHYSICAL_ADJUST
          ),
          canVerifySupplier: hasPermission(
            session.permissions,
            PERMISSIONS.SUPPLIERS_VERIFY_STOCK
          ),
          canWriteSupplier: hasPermission(
            session.permissions,
            PERMISSIONS.SUPPLIERS_WRITE
          ),
          canViewCosts,
        }}
      />
    </AdminNavShell>
  );
}
