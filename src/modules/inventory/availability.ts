import {
  AvailabilityOverride,
  SupplierVerificationStatus,
} from "@prisma/client";

export type CustomerAvailabilityStatus =
  | "AVAILABLE_TO_ORDER"
  | "AVAILABILITY_PENDING"
  | "OUT_OF_STOCK";

export interface SupplierLinkSnapshot {
  verificationStatus: SupplierVerificationStatus;
  lastSupplierQty: number;
  verificationExpiresAt: Date | null;
}

export interface VariantAvailabilityInput {
  isActive: boolean;
  physicalStockQty: number;
  reservedPhysicalQty: number;
  availabilityOverride: AvailabilityOverride;
  supplierLinks: SupplierLinkSnapshot[];
  now?: Date;
}

export interface ComputedAvailability {
  status: CustomerAvailabilityStatus;
  label: string;
  canPurchase: boolean;
  allowOnlinePrepayment: boolean;
  source: "CLIENT_PHYSICAL" | "SUPPLIER_VERIFIED" | "PENDING_VERIFICATION" | "NONE";
  availablePhysicalQty: number;
  hasExpiredSupplierConfirmation: boolean;
}

/**
 * Computes honest customer-facing availability without treating expired supplier
 * confirmations as fresh stock or merging supplier stock into physical inventory.
 */
export function computeVariantAvailability(
  input: VariantAvailabilityInput
): ComputedAvailability {
  const now = input.now ?? new Date();
  const availablePhysicalQty = Math.max(
    0,
    input.physicalStockQty - input.reservedPhysicalQty
  );

  if (!input.isActive || input.availabilityOverride === "FORCE_OUT_OF_STOCK") {
    return {
      status: "OUT_OF_STOCK",
      label: "Out of Stock",
      canPurchase: false,
      allowOnlinePrepayment: false,
      source: "NONE",
      availablePhysicalQty,
      hasExpiredSupplierConfirmation: false,
    };
  }

  if (input.availabilityOverride === "FORCE_AVAILABLE") {
    return {
      status: "AVAILABLE_TO_ORDER",
      label: "Available to Order",
      canPurchase: true,
      allowOnlinePrepayment: true,
      source: availablePhysicalQty > 0 ? "CLIENT_PHYSICAL" : "SUPPLIER_VERIFIED",
      availablePhysicalQty,
      hasExpiredSupplierConfirmation: false,
    };
  }

  if (input.availabilityOverride === "FORCE_PENDING") {
    return {
      status: "AVAILABILITY_PENDING",
      label: "Availability Pending",
      canPurchase: true,
      allowOnlinePrepayment: false,
      source: "PENDING_VERIFICATION",
      availablePhysicalQty,
      hasExpiredSupplierConfirmation: false,
    };
  }

  // 1. Client physical stock has highest priority
  if (availablePhysicalQty > 0) {
    return {
      status: "AVAILABLE_TO_ORDER",
      label: "In Stock — Ready to Dispatch",
      canPurchase: true,
      allowOnlinePrepayment: true,
      source: "CLIENT_PHYSICAL",
      availablePhysicalQty,
      hasExpiredSupplierConfirmation: false,
    };
  }

  // 2. Check fresh (non-expired) confirmed supplier stock
  const hasFreshConfirmedSupplier = input.supplierLinks.some(
    (link) =>
      link.verificationStatus === "CONFIRMED" &&
      link.lastSupplierQty > 0 &&
      link.verificationExpiresAt !== null &&
      link.verificationExpiresAt > now
  );

  if (hasFreshConfirmedSupplier) {
    return {
      status: "AVAILABLE_TO_ORDER",
      label: "Available to Order",
      canPurchase: true,
      allowOnlinePrepayment: true,
      source: "SUPPLIER_VERIFIED",
      availablePhysicalQty: 0,
      hasExpiredSupplierConfirmation: false,
    };
  }

  // 3. Detect expired or unconfirmed active supplier links
  const hasExpiredConfirmation = input.supplierLinks.some(
    (link) =>
      link.verificationStatus === "EXPIRED" ||
      (link.verificationStatus === "CONFIRMED" &&
        (link.verificationExpiresAt === null || link.verificationExpiresAt <= now))
  );

  const hasUnconfirmedSupplier = input.supplierLinks.some(
    (link) => link.verificationStatus === "UNCONFIRMED"
  );

  if (hasExpiredConfirmation || hasUnconfirmedSupplier) {
    return {
      status: "AVAILABILITY_PENDING",
      label: "Availability Pending (COD Only)",
      canPurchase: true,
      allowOnlinePrepayment: false,
      source: "PENDING_VERIFICATION",
      availablePhysicalQty: 0,
      hasExpiredSupplierConfirmation: hasExpiredConfirmation,
    };
  }

  // 4. All suppliers unavailable and zero physical stock
  return {
    status: "OUT_OF_STOCK",
    label: "Out of Stock",
    canPurchase: false,
    allowOnlinePrepayment: false,
    source: "NONE",
    availablePhysicalQty: 0,
    hasExpiredSupplierConfirmation: false,
  };
}
