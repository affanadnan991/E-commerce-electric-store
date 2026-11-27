import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  handleAuthRouteError,
  requirePermission,
} from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

export async function GET() {
  try {
    await requirePermission(PERMISSIONS.AUDIT_READ);
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        actorUser: { select: { name: true, email: true, role: { select: { code: true } } } },
      },
    });
    return NextResponse.json({ logs });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
