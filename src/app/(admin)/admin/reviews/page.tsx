import { redirect } from "next/navigation";
import { getCurrentSession } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/rbac/permissions";
import { listAdminReviews } from "@/modules/reviews/reviews.service";
import { AdminNavShell } from "@/components/admin/AdminNavShell";
import { AdminReviewsClient } from "@/components/admin/AdminReviewsClient";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.permissions, PERMISSIONS.REVIEWS_MODERATE)) {
    redirect("/admin");
  }

  const reviews = await listAdminReviews();

  return (
    <AdminNavShell user={session} activeTab="reviews">
      <AdminReviewsClient reviews={JSON.parse(JSON.stringify(reviews))} />
    </AdminNavShell>
  );
}
