import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyPassword } from "@/modules/auth/password";
import {
  createUserSession,
  setSessionCookie,
} from "@/modules/auth/session";
import { recordAuditLog } from "@/modules/audit/audit.service";

const loginSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().min(1).max(128),
});

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipLimit = checkRateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid email and password." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const emailLimit = checkRateLimit(`login:email:${email}`, 10, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many failed attempts for this account. Try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(emailLimit.retryAfterSeconds) },
        }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    const passwordValid =
      user && user.isActive
        ? await verifyPassword(parsed.data.password, user.passwordHash)
        : false;

    if (!user || !passwordValid) {
      await recordAuditLog({
        actorUserId: user?.id ?? null,
        action: "AUTH_LOGIN_FAILED",
        entityType: "User",
        entityId: user?.id ?? email,
        ipAddress: ip,
      }).catch(() => undefined);

      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const { rawToken, expiresAt } = await createUserSession(user.id, {
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });
    await setSessionCookie(rawToken, expiresAt);

    await recordAuditLog({
      actorUserId: user.id,
      action: "AUTH_LOGIN_SUCCESS",
      entityType: "User",
      entityId: user.id,
      metadata: { role: user.role.code },
      ipAddress: ip,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        roleCode: user.role.code,
        roleName: user.role.name,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to process login." },
      { status: 500 }
    );
  }
}
