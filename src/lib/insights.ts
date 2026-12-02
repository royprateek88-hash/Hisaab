import { format, parseISO, subDays } from 'date-fns';
import type { CategoryRecord, ExpenseRecord } from '../db/schema';
import { shiftMonthKey, toMonthKey } from './dates';
import { filterExpenses, sumExpensesPaise } from './expenses';

export interface CategorySpendSlice {
  categoryId: string;
  color: string;
  amountPaise: number;
}

export interface CategoryDeltaHighlight {
  categoryId: string;
  deltaPaise: number; // positive = spent more this month
}

export interface InsightsSummary {
  thisMonthTotalPaise: number;
  lastMonthTotalPaise: number;
  monthChangePercent: number | null;
  categorySlices: CategorySpendSlice[];
  biggestThisWeek: { categoryId: string; amountPaise: number } | null;
  biggestCategoryChange: CategoryDeltaHighlight | null;
}

/**
 * Computes monthly category breakdown, week top spend, and month-over-month deltas.
 */
export function computeInsightsSummary(
  expenses: readonly ExpenseRecord[],
  categories: readonly CategoryRecord[],
  todayIso: string,
): InsightsSummary {
  const currentMonth = toMonthKey(todayIso);
  const previousMonth = shiftMonthKey(currentMonth, -1);

  const thisMonthExpenses = filterExpenses(expenses, { monthKey: currentMonth });
  const lastMonthExpenses = filterExpenses(expenses, { monthKey: previousMonth });

  const thisMonthTotalPaise = sumExpensesPaise(thisMonthExpenses);
  const lastMonthTotalPaise = sumExpensesPaise(lastMonthExpenses);

  const monthChangePercent =
    lastMonthTotalPaise > 0
      ? Math.round(((thisMonthTotalPaise - lastMonthTotalPaise) / lastMonthTotalPaise) * 100)
      : null;

  const colorById = new Map(categories.map((c) => [c.id, c.color]));

  const thisMonthByCat = new Map<string, number>();
  for (const exp of thisMonthExpenses) {
    const catId = exp.categoryId ?? 'uncategorized';
    thisMonthByCat.set(catId, (thisMonthByCat.get(catId) ?? 0) + exp.amountPaise);
  }

  const lastMonthByCat = new Map<string, number>();
  for (const exp of lastMonthExpenses) {
    const catId = exp.categoryId ?? 'uncategorized';
    lastMonthByCat.set(catId, (lastMonthByCat.get(catId) ?? 0) + exp.amountPaise);
  }

  const categorySlices: CategorySpendSlice[] = Array.from(thisMonthByCat.entries())
    .map(([categoryId, amountPaise]) => ({
      categoryId,
      color: colorById.get(categoryId) ?? '#A8A8A8',
      amountPaise,
    }))
    .sort((a, b) => b.amountPaise - a.amountPaise);

  // Rolling 7 days including today
  const weekStartIso = format(subDays(parseISO(todayIso), 6), 'yyyy-MM-dd');
  const weekByCat = new Map<string, number>();
  for (const exp of expenses) {
    if (exp.deletedAt) continue;
    if (exp.date >= weekStartIso && exp.date <= todayIso) {
      const catId = exp.categoryId ?? 'uncategorized';
      weekByCat.set(catId, (weekByCat.get(catId) ?? 0) + exp.amountPaise);
    }
  }

  let biggestThisWeek: { categoryId: string; amountPaise: number } | null = null;
  for (const [categoryId, amountPaise] of weekByCat.entries()) {
    if (!biggestThisWeek || amountPaise > biggestThisWeek.amountPaise) {
      biggestThisWeek = { categoryId, amountPaise };
    }
  }

  // Largest absolute category change vs last month (only when last month had data)
  let biggestCategoryChange: CategoryDeltaHighlight | null = null;
  if (lastMonthTotalPaise > 0) {
    const allCatIds = new Set([...thisMonthByCat.keys(), ...lastMonthByCat.keys()]);
    for (const categoryId of allCatIds) {
      const deltaPaise =
        (thisMonthByCat.get(categoryId) ?? 0) - (lastMonthByCat.get(categoryId) ?? 0);
      if (deltaPaise === 0) continue;
      if (
        !biggestCategoryChange ||
        Math.abs(deltaPaise) > Math.abs(biggestCategoryChange.deltaPaise)
      ) {
        biggestCategoryChange = { categoryId, deltaPaise };
      }
    }
  }

  return {
    thisMonthTotalPaise,
    lastMonthTotalPaise,
    monthChangePercent,
    categorySlices,
    biggestThisWeek,
    biggestCategoryChange,
  };
}
