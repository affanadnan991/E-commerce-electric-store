import { CustomerAvailabilityStatus } from "@/modules/inventory/availability";

export interface CartItemDTO {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantTitle: string;
  sku: string;
  brandName: string;
  categorySlug: string;
  primaryImageUrl: string | null;
  quantity: number;
  unitPricePkr: number;
  lineTotalPkr: number;
  availabilityStatus: CustomerAvailabilityStatus;
  availabilityLabel: string;
  availabilitySource: "CLIENT_PHYSICAL" | "SUPPLIER_VERIFIED" | "PENDING_VERIFICATION" | "NONE";
  canPurchase: boolean;
  allowOnlinePrepayment: boolean;
  maxOrderableQty: number | null;
}

export interface CartSummaryDTO {
  cartId: string | null;
  items: CartItemDTO[];
  totalQuantity: number;
  subtotalPkr: number;
  appliedCouponCode: string | null;
  discountPkr: number;
  couponError: string | null;
  shippingFeePkr: number;
  totalPkr: number;
  freeShippingThresholdPkr: number;
  hasOutOfStockItems: boolean;
  allowOnlinePrepayment: boolean;
}
