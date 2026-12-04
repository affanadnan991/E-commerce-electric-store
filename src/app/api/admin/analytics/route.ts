import { NextResponse } from "next/server";
import { handleAuthRouteError, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getAdminAnalyticsOverview } from "@/modules/analytics/analytics.service";

export async function GET() {
  try {
    await requirePermission(PERMISSIONS.ANALYTICS_READ);
    const analytics = await getAdminAnalyticsOverview();
    return NextResponse.json(analytics);
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
