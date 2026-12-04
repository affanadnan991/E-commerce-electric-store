const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface CsrfCheckInput {
  method: string;
  pathname: string;
  originHeader: string | null;
  refererHeader: string | null;
  secFetchSiteHeader?: string | null;
  appUrl?: string;
  nodeEnv?: string;
}

/**
 * Validates same-origin CSRF protection for mutating API requests.
 * - Never trusts client-supplied `Host` headers.
 * - Rejects requests missing Origin/Referer unless `Sec-Fetch-Site: same-origin` is present.
 * - Exempts `/api/payments/webhook/*` which authenticate via HMAC signatures.
 */
export function isSameOriginMutationRequest(input: CsrfCheckInput): boolean {
  if (!MUTATING_METHODS.has(input.method.toUpperCase())) {
    return true;
  }

  // Gateway webhooks arrive server-to-server and verify HMAC signatures
  if (input.pathname.startsWith("/api/payments/webhook/")) {
    return true;
  }

  const allowedHosts = new Set<string>();
  const envUrl = input.appUrl ?? "http://localhost:3000";
  try {
    allowedHosts.add(new URL(envUrl).host.toLowerCase());
  } catch {
    return false;
  }

  if (input.nodeEnv !== "production") {
    allowedHosts.add("localhost:3000");
    allowedHosts.add("127.0.0.1:3000");
  }

  if (input.originHeader) {
    try {
      const originHost = new URL(input.originHeader).host.toLowerCase();
      return allowedHosts.has(originHost);
    } catch {
      return false;
    }
  }

  if (input.refererHeader) {
    try {
      const refererHost = new URL(input.refererHeader).host.toLowerCase();
      return allowedHosts.has(refererHost);
    } catch {
      return false;
    }
  }

  // Only allow missing Origin/Referer when browser explicitly asserts Sec-Fetch-Site: same-origin
  return input.secFetchSiteHeader?.toLowerCase() === "same-origin";
}
