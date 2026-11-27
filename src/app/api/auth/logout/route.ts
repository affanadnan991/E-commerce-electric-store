import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  clearSessionCookie,
  getCurrentSession,
  revokeSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/modules/auth/session";
import { recordAuditLog } from "@/modules/audit/audit.service";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  await revokeSessionByToken(rawToken);
  await clearSessionCookie();

  if (session) {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    await recordAuditLog({
      actorUserId: session.id,
      action: "AUTH_LOGOUT",
      entityType: "Session",
      entityId: session.sessionId,
      ipAddress: ip,
    }).catch(() => undefined);
  }

  return NextResponse.json({ ok: true });
}
