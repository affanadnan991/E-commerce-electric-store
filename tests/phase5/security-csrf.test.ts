import { describe, expect, it } from "vitest";
import { isSameOriginMutationRequest } from "@/modules/security/csrf";

describe("CSRF same-origin enforcement", () => {
  it("allows safe GET requests regardless of origin", () => {
    expect(
      isSameOriginMutationRequest({
        method: "GET",
        pathname: "/api/storefront/search",
        hostHeader: "voltgearpk.example",
        originHeader: "https://other-site.example",
        refererHeader: null,
      })
    ).toBe(true);
  });

  it("blocks cross-origin POST/PATCH/DELETE mutations", () => {
    expect(
      isSameOriginMutationRequest({
        method: "POST",
        pathname: "/api/admin/orders",
        hostHeader: "voltgearpk.example",
        originHeader: "https://evil.example",
        refererHeader: null,
      })
    ).toBe(false);
  });

  it("allows same-origin mutations and exempts signed payment webhooks", () => {
    expect(
      isSameOriginMutationRequest({
        method: "POST",
        pathname: "/api/storefront/checkout",
        hostHeader: "localhost:3000",
        originHeader: "http://localhost:3000",
        refererHeader: null,
      })
    ).toBe(true);

    expect(
      isSameOriginMutationRequest({
        method: "POST",
        pathname: "/api/payments/webhook/SANDBOX",
        hostHeader: "voltgearpk.example",
        originHeader: "https://gateway.provider.example",
        refererHeader: null,
      })
    ).toBe(true);
  });
});
