import { redirect } from "next/navigation";
import { formatPkr } from "@/config/brand.config";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { getAdminAnalyticsOverview } from "@/modules/analytics/analytics.service";
import { AdminNavShell } from "@/components/admin/AdminNavShell";

export const dynamic = "force-dynamic";

function pct(part: number, whole: number): string {
  if (whole <= 0) return "0%";
  return `${Math.round((part / whole) * 100)}%`;
}

export default async function AdminAnalyticsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.ANALYTICS_READ)) {
    redirect("/admin");
  }

  const data = await getAdminAnalyticsOverview();

  return (
    <AdminNavShell user={session} activeTab="analytics">
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-brand-ink sm:text-2xl">
            Sales, Margins & Conversion Funnel
          </h1>
          <p className="text-xs text-brand-ink-muted">
            Live revenue, contribution margins, payment split, and shopping funnel events.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
              Active Gross Revenue
            </p>
            <p className="mt-2 text-2xl font-extrabold text-brand-ink">
              {formatPkr(data.sales.grossRevenuePkr)}
            </p>
            <p className="mt-1 text-xs text-brand-ink-muted">
              {data.sales.activeOrders} non-cancelled orders
            </p>
          </div>

          <div className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
              Est. Contribution Margin
            </p>
            <p className="mt-2 text-2xl font-extrabold text-emerald-700">
              {formatPkr(data.sales.totalContributionPkr)}
            </p>
            <p className="mt-1 text-xs text-brand-ink-muted">
              After supplier & variable costs
            </p>
          </div>

          <div className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
              Promo Discounts Given
            </p>
            <p className="mt-2 text-2xl font-extrabold text-amber-700">
              {formatPkr(data.sales.totalDiscountsPkr)}
            </p>
            <p className="mt-1 text-xs text-brand-ink-muted">
              Across redeemed coupons
            </p>
          </div>

          <div className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink-muted">
              Payment Split (COD / Online)
            </p>
            <p className="mt-2 text-2xl font-extrabold text-brand-ink">
              {data.sales.codCount} / {data.sales.onlineCount}
            </p>
            <p className="mt-1 text-xs text-brand-ink-muted">
              Delivered: {data.sales.deliveredOrders} · Cancelled: {data.sales.cancelledOrders}
            </p>
          </div>
        </div>

        {/* Conversion Funnel */}
        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm">
          <h2 className="text-sm font-bold text-brand-ink">
            Customer Conversion Funnel
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-[#16161b] p-4">
              <p className="text-xs text-brand-ink-muted">Product Views</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-ink">
                {data.funnel.productViews}
              </p>
            </div>
            <div className="rounded-xl bg-[#d926a9]/15/70 p-4">
              <p className="text-xs text-brand-ink-muted">Add to Cart</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-primary">
                {data.funnel.addToCarts}
              </p>
              <p className="text-[11px] text-brand-ink-muted">
                {pct(data.funnel.addToCarts, data.funnel.productViews)} of views
              </p>
            </div>
            <div className="rounded-xl bg-[#d926a9]/15 p-4">
              <p className="text-xs text-brand-ink-muted">Checkout Starts</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-primary">
                {data.funnel.checkoutStarts}
              </p>
              <p className="text-[11px] text-brand-ink-muted">
                {pct(data.funnel.checkoutStarts, data.funnel.addToCarts)} of carts
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs text-brand-ink-muted">Orders Placed</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                {data.funnel.ordersPlaced}
              </p>
              <p className="text-[11px] text-emerald-700">
                {pct(data.funnel.ordersPlaced, data.funnel.checkoutStarts)} of checkouts
              </p>
            </div>
          </div>
        </section>

        {/* Top Products */}
        <section className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm">
          <h2 className="text-sm font-bold text-brand-ink">
            Top Performing Products
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="border-b border-white/10 text-slate-500">
                <tr>
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">Units Sold</th>
                  <th className="py-2 pr-3 text-right">Gross Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {data.topProducts.map((p) => (
                  <tr key={p.sku}>
                    <td className="py-2.5 pr-3 font-mono">{p.sku}</td>
                    <td className="py-2.5 pr-3 font-semibold text-brand-ink">
                      {p.name}
                    </td>
                    <td className="py-2.5 pr-3">{p.units}</td>
                    <td className="py-2.5 pr-3 text-right font-bold">
                      {formatPkr(p.revenuePkr)}
                    </td>
                  </tr>
                ))}
                {data.topProducts.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-brand-ink-muted">
                      No order revenue recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminNavShell>
  );
}
