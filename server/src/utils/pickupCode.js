import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a human-friendly pickup verification code (e.g. "SP-K7M4Q2").
 * Excludes ambiguous characters (0/O, 1/I) for easier handover checks.
 */
export function generatePickupCode() {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `SP-${suffix}`;
}
