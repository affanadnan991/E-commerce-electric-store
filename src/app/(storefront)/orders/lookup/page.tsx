import { OrderLookupClient } from "@/components/storefront/OrderLookupClient";

export const dynamic = "force-dynamic";

interface OrderLookupPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function OrderLookupPage({
  searchParams,
}: OrderLookupPageProps) {
  const sp = await searchParams;
  const order = Array.isArray(sp.order) ? sp.order[0] : sp.order ?? "";

  return <OrderLookupClient initialOrderNumber={order} />;
}
