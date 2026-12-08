import { ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/audit.service";
import { normalizePkPhone } from "@/modules/checkout/phone";

export class ReviewValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ReviewValidationError";
    this.statusCode = statusCode;
  }
}

export async function getApprovedProductReviews(productId: string) {
  const reviews = await prisma.productReview.findMany({
    where: { productId, status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      reviewerName: true,
      reviewerCity: true,
      rating: true,
      title: true,
      comment: true,
      isVerifiedPurchase: true,
      createdAt: true,
    },
  });

  const totalCount = reviews.length;
  const averageRating =
    totalCount > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1)
        )
      : 0;

  return { reviews, totalCount, averageRating };
}

/**
 * Allows review submission ONLY when linked to a DELIVERED order containing
 * the target product, matching the customer's normalized phone number.
 */
export async function submitVerifiedPurchaseReview(input: {
  productId: string;
  orderNumber: string;
  phone: string;
  rating: number;
  title: string;
  comment: string;
}) {
  const normalizedPhone = normalizePkPhone(input.phone);
  const order = await prisma.order.findUnique({
    where: { orderNumber: input.orderNumber.trim().toUpperCase() },
    include: {
      items: {
        include: { variant: { select: { productId: true } } },
      },
    },
  });

  if (!order || order.customerPhone !== normalizedPhone) {
    throw new ReviewValidationError(
      "Order Number and Phone Number do not match a valid order.",
      404
    );
  }

  if (order.customerStatus !== "DELIVERED") {
    throw new ReviewValidationError(
      "Verified reviews can only be submitted after your order is DELIVERED."
    );
  }

  const containsProduct = order.items.some(
    (item) => item.variant.productId === input.productId
  );
  if (!containsProduct) {
    throw new ReviewValidationError(
      "This order does not include the selected product."
    );
  }

  const existing = await prisma.productReview.findUnique({
    where: {
      orderId_productId: { orderId: order.id, productId: input.productId },
    },
  });
  if (existing) {
    throw new ReviewValidationError(
      "A review for this product from this order has already been submitted."
    );
  }

  return prisma.productReview.create({
    data: {
      productId: input.productId,
      orderId: order.id,
      reviewerName: order.customerName,
      reviewerCity: order.city,
      rating: input.rating,
      title: input.title.trim(),
      comment: input.comment.trim(),
      isVerifiedPurchase: true,
      status: "PENDING",
    },
  });
}

export async function listAdminReviews() {
  return prisma.productReview.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      product: { select: { name: true, slug: true } },
      order: { select: { orderNumber: true } },
      moderatedByUser: { select: { name: true } },
    },
  });
}

export async function moderateProductReview(
  reviewId: string,
  actorUserId: string,
  status: Extract<ReviewStatus, "APPROVED" | "REJECTED">
) {
  const updated = await prisma.productReview.update({
    where: { id: reviewId },
    data: {
      status,
      moderatedByUserId: actorUserId,
      moderatedAt: new Date(),
    },
  });

  await recordAuditLog({
    actorUserId,
    action: `REVIEW_${status}`,
    entityType: "ProductReview",
    entityId: reviewId,
  });

  return updated;
}
