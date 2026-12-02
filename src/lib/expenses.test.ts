import { describe, expect, it } from 'vitest';
import type { ExpenseRecord } from '../db/schema';
import {
  filterExpenses,
  getNeedsCategoryExpenses,
  groupExpensesByDay,
  sumExpensesPaise,
} from './expenses';

function makeExpense(overrides: Partial<ExpenseRecord>): ExpenseRecord {
  return {
    id: overrides.id ?? 'e1',
    amountPaise: overrides.amountPaise ?? 10000,
    categoryId: overrides.categoryId ?? 'cat-groceries',
    date: overrides.date ?? '2026-12-02',
    note: overrides.note,
    paymentMode: overrides.paymentMode ?? 'upi',
    source: overrides.source ?? 'manual',
    needsCategory: overrides.needsCategory ?? false,
    createdAt: overrides.createdAt ?? '2026-12-02T10:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-12-02T10:00:00.000Z',
    deletedAt: overrides.deletedAt,
  };
}

describe('expense helpers', () => {
  it('sums active expenses and ignores soft-deleted items', () => {
    const list = [
      makeExpense({ id: '1', amountPaise: 45000 }),
      makeExpense({ id: '2', amountPaise: 15050 }),
      makeExpense({ id: '3', amountPaise: 99900, deletedAt: '2026-12-02T12:00:00.000Z' }),
    ];
    expect(sumExpensesPaise(list)).toBe(60050);
  });

  it('filters by month, date, category, payment mode, and search query', () => {
    const list = [
      makeExpense({ id: '1', date: '2026-12-02', categoryId: 'cat-milk', paymentMode: 'cash', note: 'Morning milk' }),
      makeExpense({ id: '2', date: '2026-12-01', categoryId: 'cat-travel', paymentMode: 'upi', note: 'Auto rickshaw' }),
      makeExpense({ id: '3', date: '2026-11-30', categoryId: 'cat-milk', paymentMode: 'cash', note: 'Old milk' }),
    ];

    expect(filterExpenses(list, { monthKey: '2026-12' })).toHaveLength(2);
    expect(filterExpenses(list, { date: '2026-12-01' }).map((e) => e.id)).toEqual(['2']);
    expect(filterExpenses(list, { monthKey: '2026-12', paymentMode: 'cash' }).map((e) => e.id)).toEqual(['1']);
    expect(filterExpenses(list, { monthKey: '2026-12', search: 'auto' }).map((e) => e.id)).toEqual(['2']);
    expect(
      filterExpenses(list, {
        monthKey: '2026-12',
        search: 'dairy',
        categoryNameLookup: (id) => (id === 'cat-milk' ? 'Milk & Dairy' : ''),
      }).map((e) => e.id),
    ).toEqual(['1']);
  });

  it('groups expenses by day with accurate day totals', () => {
    const list = [
      makeExpense({ id: '1', date: '2026-12-01', amountPaise: 8000 }),
      makeExpense({ id: '2', date: '2026-12-02', amountPaise: 20000, createdAt: '2026-12-02T09:00:00.000Z' }),
      makeExpense({ id: '3', date: '2026-12-02', amountPaise: 5000, createdAt: '2026-12-02T11:00:00.000Z' }),
    ];
    const groups = groupExpensesByDay(list);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.date).toBe('2026-12-02');
    expect(groups[0]?.totalPaise).toBe(25000);
    expect(groups[0]?.entries.map((e) => e.id)).toEqual(['3', '2']);
    expect(groups[1]?.totalPaise).toBe(8000);
  });

  it('extracts needs-category quick notes', () => {
    const list = [
      makeExpense({ id: '1', needsCategory: true, categoryId: undefined, note: 'auto 80' }),
      makeExpense({ id: '2', needsCategory: false, categoryId: 'cat-milk' }),
    ];
    expect(getNeedsCategoryExpenses(list).map((e) => e.id)).toEqual(['1']);
  });
});
