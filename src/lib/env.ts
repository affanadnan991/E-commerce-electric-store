import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1).default("postgresql://postgres:postgres@localhost:5433/ecommerce_db?schema=public"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  SESSION_SECRET: z.string().min(16).default("dev-session-secret-change-in-production"),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  SMTP_FROM: z.string().default("VoltGear PK <orders@example.com>"),
  ONLINE_PAYMENT_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  PAYMENT_GATEWAY_PROVIDER: z
    .enum(["SANDBOX", "SAFEPAY", "PAYFAST", "JAZZCASH", "EASYPAISA"])
    .default("SANDBOX"),
  PAYMENT_WEBHOOK_SECRET: z.string().min(8).default("dev-webhook-secret"),
});

export function getEnv() {
  return envSchema.parse(process.env);
}
