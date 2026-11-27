import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RoleCode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/modules/auth/password";
import { handleAuthRouteError, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { recordAuditLog } from "@/modules/audit/audit.service";

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  phone: z.string().trim().min(7).max(20).optional(),
  password: z.string().min(8).max(128),
  roleCode: z.nativeEnum(RoleCode),
});

export async function GET() {
  try {
    await requirePermission(PERMISSIONS.RBAC_USERS_MANAGE);
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        role: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ users });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.RBAC_USERS_MANAGE);
    const body = await req.json().catch(() => null);
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid user input.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    const role = await prisma.role.findUnique({
      where: { code: parsed.data.roleCode },
    });
    if (!role) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        phone: parsed.data.phone ?? null,
        passwordHash,
        roleId: role.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        role: { select: { code: true, name: true } },
      },
    });

    await recordAuditLog({
      actorUserId: actor.id,
      action: "RBAC_USER_CREATED",
      entityType: "User",
      entityId: created.id,
      metadata: { roleCode: role.code, email: created.email },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
