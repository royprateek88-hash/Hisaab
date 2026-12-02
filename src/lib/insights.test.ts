import { describe, expect, it } from 'vitest';
import type { CategoryRecord, ExpenseRecord } from '../db/schema';
import { computeInsightsSummary } from './insights';

function makeExpense(overrides: Partial<ExpenseRecord>): ExpenseRecord {
  return {
    id: overrides.id ?? 'e1',
    amountPaise: overrides.amountPaise ?? 10000,
    categoryId: overrides.categoryId ?? 'cat-groceries',
    date: overrides.date ?? '2026-12-02',
    paymentMode: 'upi',
    source: 'manual',
    needsCategory: false,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
  };
}

const CATEGORIES: CategoryRecord[] = [
  { id: 'cat-groceries', nameKey: 'categories.groceries', icon: 'shopping-basket', color: '#CEF62E', order: 1, hidden: false },
  { id: 'cat-travel', nameKey: 'categories.travel', icon: 'car', color: '#F472B6', order: 2, hidden: false },
];

describe('insights summary', () => {
  it('computes month change %, category slices, biggest week spend, and largest delta', () => {
    const expenses: ExpenseRecord[] = [
      // Last month (Nov 2026): Groceries 100000 (₹1,000), Travel 100000 (₹1,000) -> total ₹2,000
      makeExpense({ id: 'n1', date: '2026-11-10', categoryId: 'cat-groceries', amountPaise: 100000 }),
      makeExpense({ id: 'n2', date: '2026-11-12', categoryId: 'cat-travel', amountPaise: 100000 }),
      // This month (Dec 2026): Groceries 280000 (₹2,800) -> +₹1,800; Travel 20000 (₹200) -> total ₹3,000 (+50%)
      makeExpense({ id: 'd1', date: '2026-12-01', categoryId: 'cat-groceries', amountPaise: 280000 }),
      makeExpense({ id: 'd2', date: '2026-12-02', categoryId: 'cat-travel', amountPaise: 20000 }),
    ];

    const summary = computeInsightsSummary(expenses, CATEGORIES, '2026-12-02');
    expect(summary.thisMonthTotalPaise).toBe(300000);
    expect(summary.lastMonthTotalPaise).toBe(200000);
    expect(summary.monthChangePercent).toBe(50);
    expect(summary.categorySlices[0]?.categoryId).toBe('cat-groceries');
    expect(summary.biggestThisWeek).toEqual({ categoryId: 'cat-groceries', amountPaise: 280000 });
    expect(summary.biggestCategoryChange).toEqual({ categoryId: 'cat-groceries', deltaPaise: 180000 });
  });
});
