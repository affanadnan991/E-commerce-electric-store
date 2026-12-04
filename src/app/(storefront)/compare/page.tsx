import { getComparisonMatrixByIds } from "@/modules/catalog/compare.service";
import { ComparePageClient } from "@/components/storefront/ComparePageClient";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const idsRaw = Array.isArray(sp.ids) ? sp.ids[0] : sp.ids ?? "";
  const ids = idsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const matrix = await getComparisonMatrixByIds(ids);

  return (
    <ComparePageClient
      initialMatrix={matrix}
      hasQueryIds={ids.length > 0}
    />
  );
}
