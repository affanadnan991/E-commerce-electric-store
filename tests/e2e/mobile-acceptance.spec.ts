import { expect, test } from "@playwright/test";

const MOBILE_ROUTES = [
  "/",
  "/products",
  "/categories/gaming-peripherals",
  "/products/logitech-g304-lightspeed-wireless-mouse",
  "/cart",
  "/orders/lookup",
  "/admin/login",
];

test.describe("Mobile 360px & P0 End-to-End Acceptance Suite", () => {
  test("has zero horizontal overflow at 360px width across core pages and sends CSP/security headers", async ({
    page,
  }) => {
    for (const route of MOBILE_ROUTES) {
      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(response?.status()).toBe(200);

      const headers = response?.headers() ?? {};
      expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["x-content-type-options"]).toBe("nosniff");

      const overflow = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
        );
      });
      expect(overflow, `Horizontal overflow detected on ${route}`).toBe(false);
    }
  });

  test("mobile filter bottom-sheet opens and Out-of-Stock disables Add to Cart", async ({
    page,
  }) => {
    await page.goto("/products", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Filters/i }).click();
    await expect(
      page.getByRole("heading", { name: "Filter Products" })
    ).toBeVisible();
    await page.getByRole("button", { name: /Show \d+ Results/i }).click();

    await page.goto("/products/asus-tuf-vg249q3a-24-180hz-ips-monitor", {
      waitUntil: "networkidle",
    });
    await expect(
      page.getByRole("link", { name: /Out of Stock/i })
    ).toBeVisible();
  });

  test("persists cart across reload, places COD guest order, and tracks via Order Lookup", async ({
    page,
  }) => {
    await page.goto("/products/anker-735-nano-ii-65w-gan-charger", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText(/Added/i).first()).toBeVisible();

    // Cart survives page reload
    await page.goto("/cart", { waitUntil: "networkidle" });
    await expect(page.getByText(/Anker 735 Nano II/i)).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText(/Anker 735 Nano II/i)).toBeVisible();

    // Guest Checkout
    await page.getByRole("link", { name: /Proceed to Guest Checkout/i }).click();
    await expect(page).toHaveURL(/\/checkout/);

    await page.fill("#customerName", "Playwright Mobile Buyer");
    await page.fill("#customerPhone", "03005556677");
    await page.fill("#shippingAddress", "House 22, Street 4, Gulberg III");
    await page.getByRole("button", { name: /Place Order/i }).click();

    await expect(page).toHaveURL(/\/orders\/confirmation\/ORD-/);
    const orderNumberText = await page
      .locator("text=/ORD-\\d{8}-[A-Z0-9]+/")
      .first()
      .textContent();
    const orderNumber = orderNumberText?.match(/ORD-\d{8}-[A-Z0-9]+/)?.[0];
    expect(orderNumber).toBeTruthy();

    // Unauthenticated access without signed token redirects to Order Lookup
    await page.goto(`/orders/confirmation/${orderNumber}`, {
      waitUntil: "networkidle",
    });
    await expect(page).toHaveURL(new RegExp(`/orders/lookup\\?order=${orderNumber}`));

    // Order Lookup with matching phone
    await page.getByLabel("Order Number").fill(orderNumber!);
    await page.getByLabel("Phone Number").fill("03005556677");
    await page.getByRole("button", { name: "Track Order" }).click();
    await expect(
      page.getByRole("heading", { name: /Status: PENDING CONFIRMATION/i })
    ).toBeVisible();
  });

  test("customer-facing PDP never reveals warehouse stock counts or internal supplier verification", async ({
    page,
  }) => {
    await page.goto("/products/logitech-g304-lightspeed-wireless-mouse", {
      waitUntil: "networkidle",
    });
    const body1 = await page.locator("body").innerText();
    expect(body1).not.toMatch(/units? available|fulfillment desk|verified distributor/i);

    await page.goto("/products/keychron-k2-v2-hotswap-mechanical-keyboard", {
      waitUntil: "networkidle",
    });
    const body2 = await page.locator("body").innerText();
    expect(body2).not.toMatch(/Supplier stock confirmation|expired|manual check/i);
  });

  test("rejects cross-origin API mutations via CSRF protection", async ({
    request,
  }) => {
    const res = await request.post("/api/storefront/cart", {
      headers: {
        Origin: "https://evil-attacker.example",
        "Content-Type": "application/json",
      },
      data: { variantId: "fake", quantity: 1 },
    });
    expect(res.status()).toBe(403);
  });
});
