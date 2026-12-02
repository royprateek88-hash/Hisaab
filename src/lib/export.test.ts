import { describe, expect, it } from 'vitest';
import type { CategoryRecord, ExpenseRecord } from '../db/schema';
import { buildExpensesCsv, buildExportRows, filterExpensesByDateRange } from './export';

const CATEGORIES: CategoryRecord[] = [
  { id: 'cat-groceries', nameKey: 'categories.groceries', icon: 'shopping-basket', color: '#CEF62E', order: 1, hidden: false },
];

function makeExpense(overrides: Partial<ExpenseRecord>): ExpenseRecord {
  return {
    id: overrides.id ?? 'e1',
    amountPaise: overrides.amountPaise ?? 45050,
    categoryId: overrides.categoryId ?? 'cat-groceries',
    date: overrides.date ?? '2026-12-02',
    note: overrides.note,
    paymentMode: overrides.paymentMode ?? 'upi',
    source: 'manual',
    needsCategory: false,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
    deletedAt: overrides.deletedAt,
  };
}

describe('export helpers', () => {
  it('filters by date range and builds UTF-8 BOM CSV with ₹ amounts', () => {
    const list = [
      makeExpense({ id: '1', date: '2026-11-30', amountPaise: 10000 }),
      makeExpense({ id: '2', date: '2026-12-02', amountPaise: 45050, note: 'Rice, dal' }),
      makeExpense({ id: '3', date: '2026-12-03', amountPaise: 20000, deletedAt: '2026-12-03T11:00:00Z' }),
    ];

    const filtered = filterExpensesByDateRange(list, '2026-12-01', '2026-12-31');
    expect(filtered).toHaveLength(1);

    const rows = buildExportRows(filtered, CATEGORIES, (cat) => (cat ? 'Groceries' : 'Other'));
    const csv = buildExpensesCsv(rows);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('2026-12-02,Groceries,"Rice, dal",UPI,₹450.50,450.5');
  });
});
