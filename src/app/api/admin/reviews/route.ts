import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleAuthRouteError, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import {
  listAdminReviews,
  moderateProductReview,
} from "@/modules/reviews/reviews.service";

export async function GET() {
  try {
    await requirePermission(PERMISSIONS.REVIEWS_MODERATE);
    const reviews = await listAdminReviews();
    return NextResponse.json({ reviews });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

const moderateSchema = z.object({
  reviewId: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED"]),
});

export async function POST(req: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSIONS.REVIEWS_MODERATE);
    const body = await req.json().catch(() => null);
    const parsed = moderateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid moderation payload." }, { status: 400 });
    }
    const review = await moderateProductReview(
      parsed.data.reviewId,
      actor.id,
      parsed.data.status
    );
    return NextResponse.json({ review });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
