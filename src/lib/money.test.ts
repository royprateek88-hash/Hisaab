import { describe, expect, it } from 'vitest';
import {
  formatAmountForScreenReader,
  formatAmountParts,
  formatINR,
  paiseToRupees,
  rupeesToPaise,
} from './money';

describe('money helpers', () => {
  it('converts rupees to integer paise without float drift', () => {
    expect(rupeesToPaise(450.5)).toBe(45050);
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise('1,250.75')).toBe(125075);
    expect(rupeesToPaise(0)).toBe(0);
  });

  it('throws on invalid rupee inputs', () => {
    expect(() => rupeesToPaise('abc')).toThrow();
    expect(() => rupeesToPaise(Number.NaN)).toThrow();
  });

  it('converts paise back to rupees and validates integer paise', () => {
    expect(paiseToRupees(45050)).toBe(450.5);
    expect(() => paiseToRupees(12.5)).toThrow();
  });

  it('formats Indian grouping and hides .00 for whole rupees', () => {
    expect(formatINR(10000000)).toBe('₹1,00,000');
    expect(formatINR(45000)).toBe('₹450');
    expect(formatINR(45050)).toBe('₹450.50');
    expect(formatINR(45005)).toBe('₹450.05');
    expect(formatINR(-125000)).toBe('-₹1,250');
  });

  it('splits amount parts cleanly', () => {
    expect(formatAmountParts(42000)).toEqual({
      sign: '',
      currency: '₹',
      whole: '420',
      paise: null,
    });
    expect(formatAmountParts(42050)).toEqual({
      sign: '',
      currency: '₹',
      whole: '420',
      paise: '.50',
    });
    expect(formatAmountParts(-10000005)).toEqual({
      sign: '-',
      currency: '₹',
      whole: '1,00,000',
      paise: '.05',
    });
  });

  it('formats screen-reader-friendly text', () => {
    expect(formatAmountForScreenReader(45000)).toBe('450 rupees');
    expect(formatAmountForScreenReader(42050)).toBe('420 rupees 50 paise');
    expect(formatAmountForScreenReader(101)).toBe('1 rupee 1 paisa');
    expect(formatAmountForScreenReader(-5000)).toBe('minus 50 rupees');
  });
});
