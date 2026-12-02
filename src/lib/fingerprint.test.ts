import { describe, expect, it } from 'vitest';
import { computeMessageFingerprint } from './fingerprint';
import type { ParsedBankMessage } from './sms-parser';

describe('computeMessageFingerprint', () => {
  it('uses upiRef when available regardless of wording', () => {
    const a: ParsedBankMessage = { amountPaise: 45000, direction: 'debit', upiRef: '634512349876' };
    const b: ParsedBankMessage = { amountPaise: 45000, direction: 'debit', upiRef: '634512349876' };
    expect(computeMessageFingerprint(a, 'msg 1')).toBe('upi:634512349876');
    expect(computeMessageFingerprint(a, 'msg 1')).toBe(computeMessageFingerprint(b, 'msg 2'));
  });

  it('hashes normalized content when upiRef is absent', () => {
    const parsed: ParsedBankMessage = { amountPaise: 12000, direction: 'debit', payee: 'Chai' };
    const fp1 = computeMessageFingerprint(parsed, 'Paid   Rs 120 to Chai');
    const fp2 = computeMessageFingerprint(parsed, 'paid rs 120 to chai');
    expect(fp1).toBe(fp2);
    expect(fp1.startsWith('hash:')).toBe(true);
  });
});
