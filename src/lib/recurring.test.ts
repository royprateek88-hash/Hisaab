import { describe, expect, it } from 'vitest';
import type { RecurringRecord } from '../db/schema';
import { getDueDatesForRule } from './recurring';

function makeRule(overrides: Partial<RecurringRecord>): RecurringRecord {
  return {
    id: overrides.id ?? 'r1',
    amountPaise: overrides.amountPaise ?? 6000,
    categoryId: overrides.categoryId ?? 'cat-milk',
    paymentMode: overrides.paymentMode ?? 'cash',
    frequency: overrides.frequency ?? 'daily',
    startDate: overrides.startDate ?? '2026-12-01',
    endDate: overrides.endDate,
    weekday: overrides.weekday,
    dayOfMonth: overrides.dayOfMonth,
    lastGeneratedDate: overrides.lastGeneratedDate,
    active: overrides.active ?? true,
  };
}

describe('recurring generation', () => {
  it('catches up daily expenses when app is closed for 10 days without duplicates', () => {
    const rule = makeRule({ frequency: 'daily', startDate: '2026-12-01' });
    const firstRun = getDueDatesForRule(rule, '2026-12-10');
    expect(firstRun).toHaveLength(10);
    expect(firstRun[0]).toBe('2026-12-01');
    expect(firstRun[9]).toBe('2026-12-10');

    // Re-running on the same day after updating lastGeneratedDate produces 0 duplicates
    const afterUpdate = { ...rule, lastGeneratedDate: '2026-12-10' };
    expect(getDueDatesForRule(afterUpdate, '2026-12-10')).toEqual([]);
  });

  it('handles monthly day 31 across month ends and leap-year February', () => {
    const rule = makeRule({
      frequency: 'monthly',
      dayOfMonth: 31,
      startDate: '2024-01-31',
    });

    // 2024 is a leap year (Feb has 29 days), Apr has 30 days
    const due2024 = getDueDatesForRule(rule, '2024-05-05');
    expect(due2024).toEqual(['2024-01-31', '2024-02-29', '2024-03-31', '2024-04-30']);

    // 2025 is a non-leap year (Feb has 28 days)
    const rule2025 = makeRule({
      frequency: 'monthly',
      dayOfMonth: 31,
      startDate: '2025-01-31',
    });
    expect(getDueDatesForRule(rule2025, '2025-03-01')).toEqual(['2025-01-31', '2025-02-28']);
  });

  it('generates weekly rules on the configured weekday and respects active/endDate', () => {
    // 2026-12-02 is Wednesday (weekday 3)
    const rule = makeRule({
      frequency: 'weekly',
      weekday: 3,
      startDate: '2026-12-01',
      endDate: '2026-12-16',
    });
    expect(getDueDatesForRule(rule, '2026-12-25')).toEqual([
      '2026-12-02',
      '2026-12-09',
      '2026-12-16',
    ]);

    expect(getDueDatesForRule({ ...rule, active: false }, '2026-12-25')).toEqual([]);
  });
});
