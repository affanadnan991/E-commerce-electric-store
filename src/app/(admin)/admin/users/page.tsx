import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { AdminNavShell } from "@/components/admin/AdminNavShell";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.RBAC_USERS_MANAGE)) {
    redirect("/admin");
  }

  const [users, auditLogs] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        role: { select: { code: true, name: true } },
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        actorUser: { select: { name: true, email: true } },
      },
    }),
  ]);

  return (
    <AdminNavShell user={session} activeTab="users">
      <AdminUsersClient
        users={users}
        auditLogs={JSON.parse(JSON.stringify(auditLogs))}
      />
    </AdminNavShell>
  );
}
