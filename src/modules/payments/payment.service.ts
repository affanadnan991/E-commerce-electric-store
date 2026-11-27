import { randomUUID } from "node:crypto";
import { PaymentProvider, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";
import { getPaymentGatewayAdapter } from "./payment.adapter";

export async function initiateOnlinePaymentForOrder(
  orderId: string,
  providerOverride?: PaymentProvider
) {
  const env = getEnv();
  if (!env.ONLINE_PAYMENT_ENABLED) {
    throw new Error("Online payment is currently disabled.");
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw new Error("Order not found.");
  }
  if (order.paymentStatus === "PAID") {
    throw new Error("Order is already paid.");
  }
  if (order.customerStatus === "CANCELLED") {
    throw new Error("Cannot initiate payment for a cancelled order.");
  }

  const provider = providerOverride ?? env.PAYMENT_GATEWAY_PROVIDER;
  const adapter = getPaymentGatewayAdapter(provider);

  const transaction = await prisma.paymentTransaction.create({
    data: {
      orderId: order.id,
      provider,
      idempotencyKey: `tx_${order.id}_${randomUUID()}`,
      amountPkr: order.totalPkr,
      status: "INITIATED",
    },
  });

  const session = await adapter.createPaymentSession({
    orderId: order.id,
    orderNumber: order.orderNumber,
    amountPkr: order.totalPkr,
    transactionId: transaction.id,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
  });

  await prisma.paymentTransaction.update({
    where: { id: transaction.id },
    data: {
      providerRef: session.providerRef,
      status: "PENDING",
    },
  });

  await prisma.order.update({
    where: { id: order.id },
    data: { paymentStatus: "PENDING" },
  });

  return {
    transactionId: transaction.id,
    providerRef: session.providerRef,
    redirectUrl: session.redirectUrl,
  };
}

/**
 * Processes a payment gateway webhook/callback ONLY after verifying signature,
 * currency, and exact amount match inside a database transaction.
 */
export async function processPaymentWebhook(
  provider: PaymentProvider,
  headers: Headers,
  rawBody: string
) {
  const adapter = getPaymentGatewayAdapter(provider);
  const event = await adapter.verifyWebhook(headers, rawBody);

  if (event.currency !== "PKR") {
    throw new Error(`Unexpected currency: ${event.currency}`);
  }

  return prisma.$transaction(async (tx) => {
    const transaction = await tx.paymentTransaction.findFirst({
      where: { providerRef: event.providerRef, provider },
      include: { order: true },
    });

    if (!transaction) {
      throw new Error("Payment transaction not found.");
    }

    // Idempotent webhook replay handling
    if (transaction.status === "SUCCEEDED" && event.status === "SUCCEEDED") {
      return {
        alreadyProcessed: true,
        orderNumber: transaction.order.orderNumber,
        paymentStatus: transaction.order.paymentStatus,
      };
    }

    if (event.amountPkr !== transaction.order.totalPkr) {
      throw new Error(
        `Payment amount mismatch: expected ${transaction.order.totalPkr}, got ${event.amountPkr}`
      );
    }

    await tx.paymentTransaction.update({
      where: { id: transaction.id },
      data: {
        status: event.status,
        rawPayload: event.rawPayload as object,
        verifiedAt: new Date(),
      },
    });

    const nextPaymentStatus: PaymentStatus =
      event.status === "SUCCEEDED" ? "PAID" : "FAILED";

    if (transaction.order.paymentStatus !== nextPaymentStatus) {
      await tx.order.update({
        where: { id: transaction.orderId },
        data: { paymentStatus: nextPaymentStatus },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: transaction.orderId,
          domain: "PAYMENT",
          fromStatus: transaction.order.paymentStatus,
          toStatus: nextPaymentStatus,
          note:
            nextPaymentStatus === "PAID"
              ? `Verified ${provider} payment (${event.providerRef}).`
              : `Payment ${event.status.toLowerCase()} via ${provider}.`,
          isCustomerVisible: true,
        },
      });
    }

    return {
      alreadyProcessed: false,
      orderNumber: transaction.order.orderNumber,
      paymentStatus: nextPaymentStatus,
    };
  });
}
