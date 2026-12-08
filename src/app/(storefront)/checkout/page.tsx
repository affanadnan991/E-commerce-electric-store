import { getEnv } from "@/lib/env";
import { trackAnalyticsEvent } from "@/modules/analytics/analytics.service";
import { getCurrentCartSummary } from "@/modules/cart/cart.service";
import { CheckoutClient } from "@/components/storefront/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [cart, env] = await Promise.all([
    getCurrentCartSummary(),
    Promise.resolve(getEnv()),
  ]);

  if (cart.items.length > 0) {
    void trackAnalyticsEvent({
      eventType: "CHECKOUT_START",
      metadata: { totalPkr: cart.totalPkr, itemCount: cart.totalQuantity },
    });
  }

  return (
    <CheckoutClient
      cart={cart}
      onlinePaymentEnabled={env.ONLINE_PAYMENT_ENABLED}
    />
  );
}
