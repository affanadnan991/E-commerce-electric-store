import { describe, expect, it } from "vitest";
import { isSameOriginMutationRequest } from "@/modules/security/csrf";

describe("CSRF same-origin enforcement", () => {
  it("allows safe GET requests regardless of origin", () => {
    expect(
      isSameOriginMutationRequest({
        method: "GET",
        pathname: "/api/storefront/search",
        originHeader: "https://other-site.example",
        refererHeader: null,
        appUrl: "https://store.example.pk",
        nodeEnv: "production",
      })
    ).toBe(true);
  });

  it("blocks cross-origin POST/PATCH/DELETE mutations", () => {
    expect(
      isSameOriginMutationRequest({
        method: "POST",
        pathname: "/api/admin/orders",
        originHeader: "https://evil.example",
        refererHeader: null,
        appUrl: "https://store.example.pk",
        nodeEnv: "production",
      })
    ).toBe(false);
  });

  it("rejects missing Origin and Referer when Sec-Fetch-Site is absent", () => {
    expect(
      isSameOriginMutationRequest({
        method: "POST",
        pathname: "/api/storefront/cart",
        originHeader: null,
        refererHeader: null,
        secFetchSiteHeader: null,
        appUrl: "https://store.example.pk",
        nodeEnv: "production",
      })
    ).toBe(false);

    expect(
      isSameOriginMutationRequest({
        method: "POST",
        pathname: "/api/storefront/cart",
        originHeader: null,
        refererHeader: null,
        secFetchSiteHeader: "same-origin",
        appUrl: "https://store.example.pk",
        nodeEnv: "production",
      })
    ).toBe(true);
  });

  it("allows same-origin mutations matching APP_URL and exempts signed payment webhooks", () => {
    expect(
      isSameOriginMutationRequest({
        method: "POST",
        pathname: "/api/storefront/checkout",
        originHeader: "https://store.example.pk",
        refererHeader: null,
        appUrl: "https://store.example.pk",
        nodeEnv: "production",
      })
    ).toBe(true);

    expect(
      isSameOriginMutationRequest({
        method: "POST",
        pathname: "/api/payments/webhook/SANDBOX",
        originHeader: "https://gateway.provider.example",
        refererHeader: null,
        appUrl: "https://store.example.pk",
        nodeEnv: "production",
      })
    ).toBe(true);
  });
});
