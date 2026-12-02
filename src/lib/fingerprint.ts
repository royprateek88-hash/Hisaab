import type { ParsedBankMessage } from './sms-parser';

/**
 * Produces a deterministic FNV-1a hex fingerprint for duplicate detection.
 * Uses `upiRef` if present, otherwise hashes normalized amount + payee + date + text.
 */
export function computeMessageFingerprint(parsed: ParsedBankMessage, rawText: string): string {
  if (parsed.upiRef) {
    return `upi:${parsed.upiRef.trim().toLowerCase()}`;
  }

  const normalizedText = rawText.toLowerCase().replace(/\s+/g, ' ').trim();
  const payload = [
    String(parsed.amountPaise),
    (parsed.payee ?? '').toLowerCase().trim(),
    parsed.date ?? '',
    normalizedText,
  ].join('|');

  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `hash:${(hash >>> 0).toString(16).padStart(8, '0')}`;
}
