import type { ExpenseRecord, PaymentMode } from '../db/schema';

export interface ExpenseFilters {
  monthKey?: string;
  date?: string;
  search?: string;
  categoryId?: string;
  paymentMode?: PaymentMode | 'all';
  categoryNameLookup?: (categoryId?: string) => string;
}

export interface DayExpenseGroup {
  date: string;
  totalPaise: number;
  entries: ExpenseRecord[];
}

/**
 * Sums integer paise for a list of expenses (ignoring soft-deleted records).
 */
export function sumExpensesPaise(expenses: readonly ExpenseRecord[]): number {
  return expenses.reduce((sum, item) => (item.deletedAt ? sum : sum + item.amountPaise), 0);
}

/**
 * Filters non-deleted expenses by month, day, search text, category, and payment mode.
 */
export function filterExpenses(
  expenses: readonly ExpenseRecord[],
  filters: ExpenseFilters,
): ExpenseRecord[] {
  const query = filters.search?.trim().toLowerCase() ?? '';

  return expenses.filter((item) => {
    if (item.deletedAt) return false;
    if (filters.monthKey && !item.date.startsWith(filters.monthKey)) return false;
    if (filters.date && item.date !== filters.date) return false;
    if (filters.categoryId && filters.categoryId !== 'all' && item.categoryId !== filters.categoryId) {
      return false;
    }
    if (
      filters.paymentMode &&
      filters.paymentMode !== 'all' &&
      item.paymentMode !== filters.paymentMode
    ) {
      return false;
    }
    if (query) {
      const noteMatch = item.note?.toLowerCase().includes(query) ?? false;
      const categoryName = filters.categoryNameLookup?.(item.categoryId).toLowerCase() ?? '';
      const categoryMatch = categoryName.includes(query);
      if (!noteMatch && !categoryMatch) return false;
    }
    return true;
  });
}

/**
 * Sorts expenses newest-date first, then newest-createdAt first.
 */
export function sortExpensesNewestFirst(expenses: readonly ExpenseRecord[]): ExpenseRecord[] {
  return [...expenses].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

/**
 * Groups expenses by YYYY-MM-DD (newest day first) with calculated day totals.
 */
export function groupExpensesByDay(expenses: readonly ExpenseRecord[]): DayExpenseGroup[] {
  const sorted = sortExpensesNewestFirst(expenses);
  const byDay = new Map<string, ExpenseRecord[]>();

  for (const item of sorted) {
    if (item.deletedAt) continue;
    const list = byDay.get(item.date);
    if (list) {
      list.push(item);
    } else {
      byDay.set(item.date, [item]);
    }
  }

  return Array.from(byDay.entries()).map(([date, entries]) => ({
    date,
    totalPaise: sumExpensesPaise(entries),
    entries,
  }));
}

/**
 * Returns non-deleted entries that need a category assigned.
 */
export function getNeedsCategoryExpenses(expenses: readonly ExpenseRecord[]): ExpenseRecord[] {
  return sortExpensesNewestFirst(
    expenses.filter((item) => !item.deletedAt && (item.needsCategory || !item.categoryId)),
  );
}
