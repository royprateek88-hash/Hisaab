import { describe, expect, it } from 'vitest';
import { parseVoiceExpense } from './voice-parser';

describe('parseVoiceExpense', () => {
  it('parses digit amounts, category, and strips filler words from note', () => {
    expect(parseVoiceExpense('200 rupees for sabzi')).toEqual({
      amountPaise: 20000,
      categoryId: 'cat-vegetables',
      paymentMode: undefined,
      note: 'sabzi',
    });

    expect(parseVoiceExpense('auto ke 80')).toEqual({
      amountPaise: 8000,
      categoryId: 'cat-travel',
      paymentMode: undefined,
      note: 'auto',
    });
  });

  it('parses English and Hindi spoken number words', () => {
    expect(parseVoiceExpense('two hundred fifty groceries')).toEqual({
      amountPaise: 25000,
      categoryId: 'cat-groceries',
      paymentMode: undefined,
      note: 'groceries',
    });

    expect(parseVoiceExpense('sau rupaye chai')).toEqual({
      amountPaise: 10000,
      categoryId: 'cat-refreshments',
      paymentMode: undefined,
      note: 'chai',
    });

    expect(parseVoiceExpense('dedh sau auto')).toEqual({
      amountPaise: 15000,
      categoryId: 'cat-travel',
      paymentMode: undefined,
      note: 'auto',
    });
  });

  it('supports Devanagari numerals and detects payment mode', () => {
    expect(parseVoiceExpense('१२० दूध')).toEqual({
      amountPaise: 12000,
      categoryId: 'cat-milk',
      paymentMode: undefined,
      note: 'दूध',
    });

    expect(parseVoiceExpense('150 auto upi')).toEqual({
      amountPaise: 15000,
      categoryId: 'cat-travel',
      paymentMode: 'upi',
      note: 'auto upi',
    });

    expect(parseVoiceExpense('80 chai cash')).toEqual({
      amountPaise: 8000,
      categoryId: 'cat-refreshments',
      paymentMode: 'cash',
      note: 'chai cash',
    });
  });

  it('returns null when no valid amount is spoken', () => {
    expect(parseVoiceExpense('')).toBeNull();
    expect(parseVoiceExpense('sabzi')).toBeNull();
    expect(parseVoiceExpense('0 rupees')).toBeNull();
  });
});
