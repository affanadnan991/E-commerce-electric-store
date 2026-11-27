import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

/**
 * Hashes a plaintext password using Node's scrypt KDF with a per-password random salt.
 */
export async function hashPassword(password: string): Promise<string> {
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }
  const salt = randomBytes(SALT_BYTES).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Verifies a plaintext password against a stored `scrypt:<salt>:<hash>` string
 * using constant-time comparison to prevent timing side-channels.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) {
    return false;
  }

  try {
    const expectedBuffer = Buffer.from(hashHex, "hex");
    const derivedKey = (await scryptAsync(
      password,
      salt,
      expectedBuffer.length
    )) as Buffer;

    if (derivedKey.length !== expectedBuffer.length) {
      return false;
    }
    return timingSafeEqual(derivedKey, expectedBuffer);
  } catch {
    return false;
  }
}
