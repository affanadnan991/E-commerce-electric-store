const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface CsrfCheckInput {
  method: string;
  pathname: string;
  hostHeader: string | null;
  originHeader: string | null;
  refererHeader: string | null;
  appUrl?: string;
}

/**
 * Validates same-origin CSRF protection for mutating browser API requests.
 * Payment gateway webhooks are exempt because they are authenticated via HMAC signatures.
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
  if (input.hostHeader) {
    allowedHosts.add(input.hostHeader.toLowerCase());
  }
  if (input.appUrl) {
    try {
      allowedHosts.add(new URL(input.appUrl).host.toLowerCase());
    } catch {
      // Ignore malformed APP_URL
    }
  }

  // Same-origin check via Origin header
  if (input.originHeader) {
    try {
      const originHost = new URL(input.originHeader).host.toLowerCase();
      return allowedHosts.has(originHost);
    } catch {
      return false;
    }
  }

  // Fallback to Referer when Origin is absent
  if (input.refererHeader) {
    try {
      const refererHost = new URL(input.refererHeader).host.toLowerCase();
      return allowedHosts.has(refererHost);
    } catch {
      return false;
    }
  }

  // Allow non-browser / server-to-server calls without Origin/Referer when Host is valid
  return allowedHosts.size > 0;
}
