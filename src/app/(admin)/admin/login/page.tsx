import Link from "next/link";
import { redirect } from "next/navigation";
import { brandConfig } from "@/config/brand.config";
import { getCurrentSession } from "@/modules/auth/session";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export default async function AdminLoginPage() {
  const session = await getCurrentSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            {brandConfig.name}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-brand-ink">
            Admin Operations Portal
          </h1>
          <p className="mt-1 text-sm text-brand-ink-muted">
            Sign in with your assigned staff role to manage orders, suppliers, inventory, or catalog.
          </p>
        </div>

        <AdminLoginForm />

        <div className="mt-6 border-t border-brand-border pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-brand-ink-muted hover:text-brand-ink"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    </main>
  );
}
