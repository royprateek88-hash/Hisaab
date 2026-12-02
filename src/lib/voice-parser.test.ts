import { describe, expect, it } from 'vitest';
import { parseVoiceExpense } from './voice-parser';

describe('parseVoiceExpense (22 spoken-phrase fixtures)', () => {
  const fixtures: Array<{ phrase: string; amountPaise: number; categoryId?: string }> = [
    { phrase: '200 sabzi', amountPaise: 20000, categoryId: 'cat-vegetables' },
    { phrase: 'doodh 60', amountPaise: 6000, categoryId: 'cat-milk' },
    { phrase: 'auto ke 80', amountPaise: 8000, categoryId: 'cat-travel' },
    { phrase: '450.50 ration', amountPaise: 45050, categoryId: 'cat-groceries' },
    { phrase: '₹120 chai samosa', amountPaise: 12000, categoryId: 'cat-refreshments' },
    { phrase: 'petrol 500', amountPaise: 50000, categoryId: 'cat-travel' },
    { phrase: 'bijli bill 1,250', amountPaise: 125000, categoryId: 'cat-bills' },
    { phrase: 'kiraya 8000', amountPaise: 800000, categoryId: 'cat-rent' },
    { phrase: 'dawai 340', amountPaise: 34000, categoryId: 'cat-health' },
    { phrase: 'doctor fees 500', amountPaise: 50000, categoryId: 'cat-health' },
    { phrase: 'school fees 2500', amountPaise: 250000, categoryId: 'cat-education' },
    { phrase: 'kapde 1500', amountPaise: 150000, categoryId: 'cat-shopping' },
    { phrase: 'bai 1200', amountPaise: 120000, categoryId: 'cat-house-help' },
    { phrase: 'diwali gift 600', amountPaise: 60000, categoryId: 'cat-gifts' },
    { phrase: 'dinner 350', amountPaise: 35000, categoryId: 'cat-food' },
    { phrase: 'सब्जी 150', amountPaise: 15000, categoryId: 'cat-vegetables' },
    { phrase: 'दूध के 70 रुपये', amountPaise: 7000, categoryId: 'cat-milk' },
    { phrase: 'ऑटो किराया 90', amountPaise: 9000, categoryId: 'cat-travel' },
    { phrase: 'दवाई 220', amountPaise: 22000, categoryId: 'cat-health' },
    { phrase: 'चाय 30', amountPaise: 3000, categoryId: 'cat-refreshments' },
    { phrase: 'किराया 10000', amountPaise: 1000000, categoryId: 'cat-rent' },
    { phrase: 'misc spend 250', amountPaise: 25000, categoryId: undefined },
  ];

  it('parses all 22 spoken-phrase fixtures accurately', () => {
    for (const f of fixtures) {
      const parsed = parseVoiceExpense(f.phrase);
      expect(parsed, f.phrase).not.toBeNull();
      expect(parsed?.amountPaise, f.phrase).toBe(f.amountPaise);
      expect(parsed?.categoryId, f.phrase).toBe(f.categoryId);
    }
  });

  it('returns null when no positive number is present', () => {
    expect(parseVoiceExpense('sabzi')).toBeNull();
    expect(parseVoiceExpense('')).toBeNull();
  });
});
