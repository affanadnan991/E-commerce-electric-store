import { RoleCode } from "@prisma/client";

export const PERMISSIONS = {
  CATALOG_READ: "catalog:read",
  CATALOG_WRITE: "catalog:write",
  INVENTORY_PHYSICAL_ADJUST: "inventory:physical:adjust",
  SUPPLIERS_READ: "suppliers:read",
  SUPPLIERS_WRITE: "suppliers:write",
  SUPPLIERS_VERIFY_STOCK: "suppliers:verify_stock",
  SUPPLIERS_COST_READ: "suppliers:cost:read",
  ORDERS_READ: "orders:read",
  ORDERS_VERIFY_AND_CONFIRM: "orders:verify_and_confirm",
  ORDERS_PROCURE_AND_INSPECT: "orders:procure_and_inspect",
  ORDERS_DISPATCH_AND_TRACK: "orders:dispatch_and_track",
  ORDERS_CANCEL: "orders:cancel",
  FINANCIALS_MARGINS_READ: "financials:margins:read",
  FINANCIALS_EDIT_COSTS: "financials:edit_costs",
  PAYMENTS_REFUNDS_REQUEST: "payments:refunds:request",
  PAYMENTS_REFUNDS_MANAGE: "payments:refunds:manage",
  RBAC_USERS_MANAGE: "rbac:users:manage",
  AUDIT_READ: "audit:read",
  REVIEWS_MODERATE: "reviews:moderate",
  RETURNS_MANAGE: "returns:manage",
  COUPONS_WRITE: "coupons:write",
  ANALYTICS_READ: "analytics:read",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_DEFINITIONS: Array<{
  key: PermissionKey;
  module: string;
  description: string;
}> = [
  { key: PERMISSIONS.CATALOG_READ, module: "catalog", description: "View products, categories, and specs" },
  { key: PERMISSIONS.CATALOG_WRITE, module: "catalog", description: "Create and edit products, variants, media, and categories" },
  { key: PERMISSIONS.INVENTORY_PHYSICAL_ADJUST, module: "inventory", description: "Adjust physical client warehouse stock" },
  { key: PERMISSIONS.SUPPLIERS_READ, module: "suppliers", description: "View suppliers and verification status" },
  { key: PERMISSIONS.SUPPLIERS_WRITE, module: "suppliers", description: "Create and update supplier profiles" },
  { key: PERMISSIONS.SUPPLIERS_VERIFY_STOCK, module: "suppliers", description: "Record manual supplier stock verification" },
  { key: PERMISSIONS.SUPPLIERS_COST_READ, module: "suppliers", description: "View supplier purchase costs and price history" },
  { key: PERMISSIONS.ORDERS_READ, module: "orders", description: "View customer orders" },
  { key: PERMISSIONS.ORDERS_VERIFY_AND_CONFIRM, module: "orders", description: "Verify COD/payments and confirm orders" },
  { key: PERMISSIONS.ORDERS_PROCURE_AND_INSPECT, module: "orders", description: "Manage internal procurement and pre-dispatch QA inspection" },
  { key: PERMISSIONS.ORDERS_DISPATCH_AND_TRACK, module: "orders", description: "Assign courier, tracking number, and mark delivered" },
  { key: PERMISSIONS.ORDERS_CANCEL, module: "orders", description: "Cancel orders before dispatch" },
  { key: PERMISSIONS.FINANCIALS_MARGINS_READ, module: "financials", description: "View order contribution and profit margins" },
  { key: PERMISSIONS.FINANCIALS_EDIT_COSTS, module: "financials", description: "Edit inbound/packaging/variable costs" },
  { key: PERMISSIONS.PAYMENTS_REFUNDS_REQUEST, module: "payments", description: "Request refund records for cancelled/failed orders" },
  { key: PERMISSIONS.PAYMENTS_REFUNDS_MANAGE, module: "payments", description: "Approve, process, and complete refunds" },
  { key: PERMISSIONS.RBAC_USERS_MANAGE, module: "rbac", description: "Manage admin staff accounts and role assignments" },
  { key: PERMISSIONS.AUDIT_READ, module: "audit", description: "View system security and inventory audit logs" },
  { key: PERMISSIONS.REVIEWS_MODERATE, module: "reviews", description: "Approve or reject customer product reviews" },
  { key: PERMISSIONS.RETURNS_MANAGE, module: "returns", description: "Review and process customer return/warranty requests" },
  { key: PERMISSIONS.COUPONS_WRITE, module: "coupons", description: "Create and manage promotional coupons and creator bundles" },
  { key: PERMISSIONS.ANALYTICS_READ, module: "analytics", description: "View conversion funnel and sales analytics dashboard" },
];

export const ROLE_PERMISSIONS: Record<RoleCode, PermissionKey[]> = {
  OWNER: Object.values(PERMISSIONS),
  ORDER_MANAGER: [
    PERMISSIONS.CATALOG_READ,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_VERIFY_AND_CONFIRM,
    PERMISSIONS.ORDERS_DISPATCH_AND_TRACK,
    PERMISSIONS.ORDERS_CANCEL,
    PERMISSIONS.PAYMENTS_REFUNDS_REQUEST,
    PERMISSIONS.RETURNS_MANAGE,
  ],
  INVENTORY_MANAGER: [
    PERMISSIONS.CATALOG_READ,
    PERMISSIONS.INVENTORY_PHYSICAL_ADJUST,
    PERMISSIONS.SUPPLIERS_READ,
    PERMISSIONS.SUPPLIERS_WRITE,
    PERMISSIONS.SUPPLIERS_VERIFY_STOCK,
    PERMISSIONS.SUPPLIERS_COST_READ,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_PROCURE_AND_INSPECT,
  ],
  CATALOG_MANAGER: [
    PERMISSIONS.CATALOG_READ,
    PERMISSIONS.CATALOG_WRITE,
    PERMISSIONS.REVIEWS_MODERATE,
    PERMISSIONS.COUPONS_WRITE,
  ],
};

export function hasPermission(
  userPermissions: readonly string[],
  required: PermissionKey
): boolean {
  return userPermissions.includes(required);
}

export function hasAnyPermission(
  userPermissions: readonly string[],
  required: readonly PermissionKey[]
): boolean {
  return required.some((perm) => userPermissions.includes(perm));
}
