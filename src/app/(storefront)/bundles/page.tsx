import { listPublishedBundles } from "@/modules/bundles/bundles.service";
import { BundlesClient } from "@/components/storefront/BundlesClient";

export const dynamic = "force-dynamic";

export default async function BundlesPage() {
  const bundles = await listPublishedBundles();
  return <BundlesClient bundles={bundles} />;
}
