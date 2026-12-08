import { z } from "zod";

const KNOWN_DEV_SECRETS = new Set([
  "dev-session-secret-change-in-production",
  "dev-session-secret-change-in-production-min-32-chars",
  "replace-with-at-least-32-chars-random-secret-key",
  "dev-webhook-secret",
  "dev-webhook-secret-change-in-production",
  "replace-with-webhook-hmac-secret",
]);

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z
      .string()
      .min(1)
      .default("postgresql://postgres:postgres@localhost:5433/ecommerce_db?schema=public"),
    APP_URL: z.string().url().default("http://localhost:3000"),
    SESSION_SECRET: z
      .string()
      .min(16)
      .default("dev-session-secret-change-in-production"),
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
      .default("false")
      .transform((v) => v === "true"),
    PAYMENT_GATEWAY_PROVIDER: z
      .enum(["SANDBOX", "SAFEPAY", "PAYFAST", "JAZZCASH", "EASYPAISA"])
      .default("SANDBOX"),
    PAYMENT_WEBHOOK_SECRET: z.string().min(8).default("dev-webhook-secret"),
  })
  .superRefine((val, ctx) => {
    if (val.NODE_ENV !== "production") return;

    if (val.SESSION_SECRET.length < 32 || KNOWN_DEV_SECRETS.has(val.SESSION_SECRET)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SESSION_SECRET"],
        message: "Production SESSION_SECRET must be a strong, non-default secret (>= 32 chars).",
      });
    }

    if (
      val.DATABASE_URL.includes("postgres:postgres@localhost") ||
      val.DATABASE_URL.includes("localhost:5433")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DATABASE_URL"],
        message: "Production DATABASE_URL cannot use default local dev credentials.",
      });
    }

    if (val.PAYMENT_GATEWAY_PROVIDER === "SANDBOX") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["PAYMENT_GATEWAY_PROVIDER"],
        message: "SANDBOX payment provider is strictly forbidden in production.",
      });
    }

    if (val.ONLINE_PAYMENT_ENABLED) {
      if (
        val.PAYMENT_WEBHOOK_SECRET.length < 16 ||
        KNOWN_DEV_SECRETS.has(val.PAYMENT_WEBHOOK_SECRET)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["PAYMENT_WEBHOOK_SECRET"],
          message:
            "Production PAYMENT_WEBHOOK_SECRET must be a strong secret (>= 16 chars) when online payments are enabled.",
        });
      }
    }
  });

export function parseEnv(raw: NodeJS.ProcessEnv) {
  return envSchema.parse(raw);
}

export function getEnv() {
  return parseEnv(process.env);
}
