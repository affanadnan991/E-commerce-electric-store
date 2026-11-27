import { getCurrentCartSummary } from "@/modules/cart/cart.service";
import { CartClient } from "@/components/storefront/CartClient";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const cart = await getCurrentCartSummary();
  return <CartClient initialCart={cart} />;
}
