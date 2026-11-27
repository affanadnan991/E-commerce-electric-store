import { describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

describe("Sliding-window rate limiter", () => {
  it("allows requests within limit and blocks once exceeded", () => {
    const key = "test:login:ip:127.0.0.1";
    resetRateLimit(key);

    const t0 = 1_000_000;
    expect(checkRateLimit(key, 3, 60_000, t0).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000, t0 + 100).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000, t0 + 200).allowed).toBe(true);

    const blocked = checkRateLimit(key, 3, 60_000, t0 + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Resets after window expires
    const afterWindow = checkRateLimit(key, 3, 60_000, t0 + 60_001);
    expect(afterWindow.allowed).toBe(true);
    expect(afterWindow.remaining).toBe(2);
  });
});
