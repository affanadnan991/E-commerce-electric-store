import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  getApprovedProductReviews,
  ReviewValidationError,
  submitVerifiedPurchaseReview,
} from "@/modules/reviews/reviews.service";

const createReviewSchema = z.object({
  productId: z.string().min(1),
  orderNumber: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(7).max(20),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  comment: z.string().trim().min(10).max(1000),
});

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "productId required." }, { status: 400 });
  }
  const data = await getApprovedProductReviews(productId);
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const limit = checkRateLimit(`reviews:ip:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many review attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill out all review fields properly." },
        { status: 400 }
      );
    }

    const review = await submitVerifiedPurchaseReview(parsed.data);
    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    if (error instanceof ReviewValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to submit review." },
      { status: 500 }
    );
  }
}
