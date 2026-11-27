import { NextResponse } from "next/server";
import { createSignedUploadParams, isCloudinaryConfigured } from "@/lib/cloudinary";
import {
  handleAuthRouteError,
  requirePermission,
} from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

export async function POST() {
  try {
    await requirePermission(PERMISSIONS.CATALOG_WRITE);
    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Cloudinary credentials are not configured in .env." },
        { status: 503 }
      );
    }

    const params = createSignedUploadParams();
    return NextResponse.json(params);
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
