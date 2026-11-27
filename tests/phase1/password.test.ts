import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/modules/auth/password";

describe("Password hashing & verification", () => {
  it("hashes and verifies a valid password using scrypt", async () => {
    const hash = await hashPassword("StrongPass@2026");
    expect(hash.startsWith("scrypt:")).toBe(true);

    const valid = await verifyPassword("StrongPass@2026", hash);
    const invalid = await verifyPassword("WrongPass@2026", hash);

    expect(valid).toBe(true);
    expect(invalid).toBe(false);
  });

  it("uses a unique random salt for identical passwords", async () => {
    const hash1 = await hashPassword("SamePassword123");
    const hash2 = await hashPassword("SamePassword123");
    expect(hash1).not.toBe(hash2);
  });

  it("rejects short passwords and malformed hashes", async () => {
    await expect(hashPassword("short")).rejects.toThrow();
    expect(await verifyPassword("anything", "invalid-format")).toBe(false);
  });
});
