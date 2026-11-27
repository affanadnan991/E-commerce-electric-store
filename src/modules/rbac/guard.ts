import { NextResponse } from "next/server";
import { AuthenticatedUser, getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PermissionKey } from "./permissions";

export class UnauthorizedError extends Error {
  status = 401;
  constructor(message = "Authentication required.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = "You do not have permission to perform this action.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export async function requireAuth(): Promise<AuthenticatedUser> {
  const session = await getCurrentSession();
  if (!session) {
    throw new UnauthorizedError();
  }
  return session;
}

export async function requirePermission(
  permission: PermissionKey
): Promise<AuthenticatedUser> {
  const session = await requireAuth();
  if (!hasPermission(session.permissions, permission)) {
    throw new ForbiddenError(`Missing permission: ${permission}`);
  }
  return session;
}

export function handleAuthRouteError(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
  if (error instanceof ForbiddenError) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
  console.error("Unhandled route error:", error);
  return NextResponse.json(
    { error: "Internal server error." },
    { status: 500 }
  );
}
