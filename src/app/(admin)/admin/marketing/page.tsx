import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { listAdminCoupons } from "@/modules/coupons/coupons.service";
import { listAllAdminBundles } from "@/modules/bundles/bundles.service";
import { AdminNavShell } from "@/components/admin/AdminNavShell";
import { AdminMarketingClient } from "@/components/admin/AdminMarketingClient";

export const dynamic = "force-dynamic";

export default async function AdminMarketingPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.COUPONS_WRITE)) {
    redirect("/admin");
  }

  const [coupons, bundles, variants] = await Promise.all([
    listAdminCoupons(),
    listAllAdminBundles(),
    prisma.productVariant.findMany({
      where: { isActive: true },
      select: { id: true, sku: true, title: true, product: { select: { name: true } } },
    }),
  ]);

  return (
    <AdminNavShell user={session} activeTab="marketing">
      <AdminMarketingClient
        coupons={JSON.parse(JSON.stringify(coupons))}
        bundles={JSON.parse(JSON.stringify(bundles))}
        variants={variants}
      />
    </AdminNavShell>
  );
}
