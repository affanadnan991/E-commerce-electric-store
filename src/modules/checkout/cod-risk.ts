import { CodVerificationStatus, PaymentMethod } from "@prisma/client";
import { brandConfig } from "@/config/brand.config";

export interface CodRiskInput {
  paymentMethod: PaymentMethod;
  totalPkr: number;
  priorCodRefusedCount: number;
  isPreviouslyFlagged: boolean;
}

export interface CodRiskResult {
  status: CodVerificationStatus;
  reasons: string[];
}

/**
 * Proportionate COD risk assessment: avoids treating normal customers as suspicious
 * while flagging repeat refused deliveries or high-value orders for phone confirmation.
 */
export function evaluateCodRisk(input: CodRiskInput): CodRiskResult {
  if (input.paymentMethod !== "COD") {
    return { status: "NOT_REQUIRED", reasons: [] };
  }

  const reasons: string[] = [];

  if (input.isPreviouslyFlagged || input.priorCodRefusedCount >= 2) {
    reasons.push(
      `Previous refused COD deliveries (${input.priorCodRefusedCount})`
    );
  }

  if (input.totalPkr >= brandConfig.policies.codVerificationThresholdPkr) {
    reasons.push(
      `High-value COD order (>= Rs. ${brandConfig.policies.codVerificationThresholdPkr.toLocaleString()})`
    );
  }

  if (
    input.isPreviouslyFlagged ||
    input.priorCodRefusedCount >= 2
  ) {
    return { status: "FLAGGED", reasons };
  }

  return { status: "PENDING", reasons };
}
