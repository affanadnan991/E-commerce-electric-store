import nodemailer from "nodemailer";
import { brandConfig, formatPkr } from "@/config/brand.config";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export function buildOrderWhatsAppTemplate(params: {
  orderNumber: string;
  customerName: string;
  totalPkr: number;
  paymentMethod: string;
}): string {
  return (
    `Assalam-o-Alaikum ${params.customerName}, thank you for ordering from ${brandConfig.name}! ` +
    `Your order *${params.orderNumber}* (${formatPkr(params.totalPkr)}, ${params.paymentMethod}) has been received. ` +
    `Please reply *CONFIRM* to proceed with verification & dispatch.`
  );
}

export function buildWhatsAppClickToChatUrl(
  phoneE164OrLocal: string,
  message: string
): string {
  const digits = phoneE164OrLocal.replace(/\D/g, "");
  const e164 = digits.startsWith("03") ? `92${digits.slice(1)}` : digits;
  return `https://wa.me/${e164}?text=${encodeURIComponent(message)}`;
}

export async function sendOrderConfirmationEmail(params: {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string | null;
  totalPkr: number;
  paymentMethod: string;
}): Promise<void> {
  if (!params.customerEmail) return;

  const env = getEnv();
  const subject = `${brandConfig.name} — Order Received (${params.orderNumber})`;
  const textBody = [
    `Assalam-o-Alaikum ${params.customerName},`,
    "",
    `We have received your order ${params.orderNumber}.`,
    `Total: ${formatPkr(params.totalPkr)} (${params.paymentMethod})`,
    "",
    `Track your order anytime at ${env.APP_URL}/orders/lookup`,
    "",
    `Thank you for shopping with ${brandConfig.name}!`,
  ].join("\n");

  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    await prisma.notificationLog.create({
      data: {
        orderId: params.orderId,
        channel: "EMAIL",
        recipient: params.customerEmail,
        templateKey: "ORDER_CONFIRMATION",
        status: "GENERATED",
        errorMessage: "SMTP not configured; logged locally for dev.",
      },
    });
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });

    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: params.customerEmail,
      subject,
      text: textBody,
    });

    await prisma.notificationLog.create({
      data: {
        orderId: params.orderId,
        channel: "EMAIL",
        recipient: params.customerEmail,
        templateKey: "ORDER_CONFIRMATION",
        status: "SENT",
      },
    });
  } catch (error) {
    await prisma.notificationLog.create({
      data: {
        orderId: params.orderId,
        channel: "EMAIL",
        recipient: params.customerEmail,
        templateKey: "ORDER_CONFIRMATION",
        status: "FAILED",
        errorMessage: error instanceof Error ? error.message : "Email error",
      },
    });
  }
}
