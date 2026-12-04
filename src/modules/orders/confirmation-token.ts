import { createHmac, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/env";

const CONFIRMATION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export function signOrderConfirmationToken(
  orderNumber: string,
  nowMs = Date.now()
): string {
  const secret = getEnv().SESSION_SECRET;
  const expiresAt = nowMs + CONFIRMATION_TTL_MS;
  const payload = `${orderNumber}.${expiresAt}`;
  const sig = createHmac("sha256", secret).update(payload).digest("hex");
  return `${expiresAt}.${sig}`;
}

export function verifyOrderConfirmationToken(
  orderNumber: string,
  token: string | undefined | null,
  nowMs = Date.now()
): boolean {
  if (!token) return false;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return false;

  const expiresStr = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt < nowMs) {
    return false;
  }

  const secret = getEnv().SESSION_SECRET;
  const payload = `${orderNumber}.${expiresAt}`;
  const expectedSig = createHmac("sha256", secret).update(payload).digest("hex");

  const expectedBuf = Buffer.from(expectedSig, "utf8");
  const providedBuf = Buffer.from(providedSig, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}
