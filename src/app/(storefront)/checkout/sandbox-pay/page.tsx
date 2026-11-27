import { SandboxPayClient } from "@/components/storefront/SandboxPayClient";

export const dynamic = "force-dynamic";

interface SandboxPayPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SandboxPayPage({
  searchParams,
}: SandboxPayPageProps) {
  const sp = await searchParams;
  const tx = Array.isArray(sp.tx) ? sp.tx[0] : sp.tx ?? "";
  const order = Array.isArray(sp.order) ? sp.order[0] : sp.order ?? "";
  const amountRaw = Array.isArray(sp.amount) ? sp.amount[0] : sp.amount ?? "0";
  const amountPkr = Number(amountRaw) || 0;

  return (
    <SandboxPayClient
      transactionId={tx}
      orderNumber={order}
      amountPkr={amountPkr}
    />
  );
}
