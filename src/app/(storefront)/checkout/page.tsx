import { getEnv } from "@/lib/env";
import { getCurrentCartSummary } from "@/modules/cart/cart.service";
import { CheckoutClient } from "@/components/storefront/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [cart, env] = await Promise.all([
    getCurrentCartSummary(),
    Promise.resolve(getEnv()),
  ]);

  return (
    <CheckoutClient
      cart={cart}
      onlinePaymentEnabled={env.ONLINE_PAYMENT_ENABLED}
    />
  );
}
