import Link from "next/link";
import { brandConfig } from "@/config/brand.config";
import { AuthenticatedUser } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS, PermissionKey } from "@/modules/rbac/permissions";
import { LogoutButton } from "./LogoutButton";

interface AdminNavShellProps {
  user: AuthenticatedUser;
  activeTab:
    | "overview"
    | "orders"
    | "inventory"
    | "catalog"
    | "returns"
    | "reviews"
    | "marketing"
    | "analytics"
    | "users";
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminNavShellProps["activeTab"];
  label: string;
  href: string;
  permission?: PermissionKey;
}> = [
  { id: "overview", label: "Overview", href: "/admin" },
  {
    id: "orders",
    label: "Orders & Procurement",
    href: "/admin/orders",
    permission: PERMISSIONS.ORDERS_READ,
  },
  {
    id: "inventory",
    label: "Inventory & Suppliers",
    href: "/admin/inventory",
    permission: PERMISSIONS.SUPPLIERS_READ,
  },
  {
    id: "catalog",
    label: "Catalog",
    href: "/admin/catalog",
    permission: PERMISSIONS.CATALOG_READ,
  },
  {
    id: "returns",
    label: "Returns",
    href: "/admin/returns",
    permission: PERMISSIONS.RETURNS_MANAGE,
  },
  {
    id: "reviews",
    label: "Reviews",
    href: "/admin/reviews",
    permission: PERMISSIONS.REVIEWS_MODERATE,
  },
  {
    id: "marketing",
    label: "Coupons & Bundles",
    href: "/admin/marketing",
    permission: PERMISSIONS.COUPONS_WRITE,
  },
  {
    id: "analytics",
    label: "Analytics",
    href: "/admin/analytics",
    permission: PERMISSIONS.ANALYTICS_READ,
  },
  {
    id: "users",
    label: "Staff & Audit",
    href: "/admin/users",
    permission: PERMISSIONS.RBAC_USERS_MANAGE,
  },
];

export function AdminNavShell({
  user,
  activeTab,
  children,
}: AdminNavShellProps) {
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(user.permissions, item.permission)
  );

  return (
    <div className="min-h-screen bg-brand-surface-muted">
      <header className="border-b border-brand-border bg-brand-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-primary text-xs font-bold text-white"
            >
              VG
            </Link>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
                {brandConfig.name} Operations
              </p>
              <p className="text-sm font-bold text-brand-ink">Admin Console</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden text-xs font-semibold text-brand-primary hover:underline sm:inline"
            >
              Storefront →
            </Link>
            <div className="text-right">
              <p className="text-xs font-semibold text-brand-ink sm:text-sm">
                {user.name}
              </p>
              <p className="text-[11px] text-brand-ink-muted">{user.roleName}</p>
            </div>
            <LogoutButton />
          </div>
        </div>

        <nav
          aria-label="Admin sections"
          className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 sm:px-6"
        >
          {visibleItems.map((item) => {
            const active = item.id === activeTab;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-brand-primary text-white"
                    : "text-brand-ink-muted hover:bg-slate-100 hover:text-brand-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
