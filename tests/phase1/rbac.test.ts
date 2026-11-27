import { describe, expect, it } from "vitest";
import {
  hasPermission,
  PERMISSIONS,
  ROLE_PERMISSIONS,
} from "@/modules/rbac/permissions";

describe("RBAC permissions matrix", () => {
  it("grants OWNER every defined permission", () => {
    const ownerPerms = ROLE_PERMISSIONS.OWNER;
    for (const perm of Object.values(PERMISSIONS)) {
      expect(hasPermission(ownerPerms, perm)).toBe(true);
    }
  });

  it("restricts ORDER_MANAGER from supplier costs, margins, and RBAC management", () => {
    const perms = ROLE_PERMISSIONS.ORDER_MANAGER;
    expect(hasPermission(perms, PERMISSIONS.ORDERS_VERIFY_AND_CONFIRM)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.ORDERS_DISPATCH_AND_TRACK)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.SUPPLIERS_COST_READ)).toBe(false);
    expect(hasPermission(perms, PERMISSIONS.FINANCIALS_MARGINS_READ)).toBe(false);
    expect(hasPermission(perms, PERMISSIONS.RBAC_USERS_MANAGE)).toBe(false);
  });

  it("restricts INVENTORY_MANAGER to suppliers, stock, and procurement QA", () => {
    const perms = ROLE_PERMISSIONS.INVENTORY_MANAGER;
    expect(hasPermission(perms, PERMISSIONS.SUPPLIERS_VERIFY_STOCK)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.ORDERS_PROCURE_AND_INSPECT)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.ORDERS_CANCEL)).toBe(false);
    expect(hasPermission(perms, PERMISSIONS.CATALOG_WRITE)).toBe(false);
  });

  it("restricts CATALOG_MANAGER to catalog operations only", () => {
    const perms = ROLE_PERMISSIONS.CATALOG_MANAGER;
    expect(hasPermission(perms, PERMISSIONS.CATALOG_READ)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.CATALOG_WRITE)).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.ORDERS_READ)).toBe(false);
    expect(hasPermission(perms, PERMISSIONS.FINANCIALS_MARGINS_READ)).toBe(false);
  });
});
