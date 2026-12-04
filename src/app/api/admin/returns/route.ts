import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleAuthRouteError, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import {
  listAdminReturnRequests,
  ReturnPortalError,
  updateReturnRequestStatus,
} from "@/modules/returns/returns.service";

export async function GET() {
  try {
    await requirePermission(PERMISSIONS.RETURNS_MANAGE);
    const requests = await listAdminReturnRequests();
    return NextResponse.json({ requests });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

const updateSchema = z.object({
  returnId: z.string().min(1),
  status: z.enum(["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "COMPLETED"]),
  resolutionNotes: z.string().trim().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.RETURNS_MANAGE);
    const body = await req.json().catch(() => null);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid return update." }, { status: 400 });
    }
    const updated = await updateReturnRequestStatus(
      parsed.data.returnId,
      actor.id,
      parsed.data
    );
    return NextResponse.json({ returnRequest: updated });
  } catch (error) {
    if (error instanceof ReturnPortalError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    return handleAuthRouteError(error);
  }
}
