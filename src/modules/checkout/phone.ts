/**
 * Normalizes Pakistani mobile numbers into `03XXXXXXXXX` when possible,
 * or stripped digits for consistent risk profile and order lookup matching.
 */
export function normalizePkPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("923") && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith("00923") && digits.length === 14) {
    return `0${digits.slice(4)}`;
  }
  return digits;
}

export function isValidPkPhone(raw: string): boolean {
  const normalized = normalizePkPhone(raw);
  return /^03\d{9}$/.test(normalized) || /^\d{10,13}$/.test(normalized);
}
