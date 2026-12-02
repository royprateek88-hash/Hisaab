import { describe, expect, it } from 'vitest';
import type { UdhaarRecord } from '../db/schema';
import {
  applySettlement,
  computeUdhaarTotals,
  getDueUdhaarReminders,
  getUdhaarRemainingPaise,
} from './udhaar';

function makeUdhaar(overrides: Partial<UdhaarRecord>): UdhaarRecord {
  return {
    id: overrides.id ?? 'u1',
    person: overrides.person ?? 'Ramesh',
    amountPaise: overrides.amountPaise ?? 100000,
    direction: overrides.direction ?? 'lent',
    date: overrides.date ?? '2026-12-01',
    remindOn: overrides.remindOn,
    settlements: overrides.settlements ?? [],
    settledAt: overrides.settledAt,
    note: overrides.note,
  };
}

describe('udhaar helpers', () => {
  it('reduces remaining balance on partial settlement and marks settled when 0', () => {
    const initial = makeUdhaar({ amountPaise: 100000, direction: 'lent' });
    expect(getUdhaarRemainingPaise(initial)).toBe(100000);

    const afterPartial = applySettlement(initial, 30000, '2026-12-02');
    expect(getUdhaarRemainingPaise(afterPartial)).toBe(70000);
    expect(afterPartial.settledAt).toBeUndefined();

    const afterFull = applySettlement(afterPartial, 70000, '2026-12-03');
    expect(getUdhaarRemainingPaise(afterFull)).toBe(0);
    expect(afterFull.settledAt).toBeTruthy();
  });

  it('computes summary totals for lent and borrowed', () => {
    const list: UdhaarRecord[] = [
      makeUdhaar({
        id: '1',
        direction: 'lent',
        amountPaise: 100000,
        settlements: [{ amountPaise: 25000, date: '2026-12-02' }],
      }),
      makeUdhaar({
        id: '2',
        direction: 'borrowed',
        amountPaise: 40000,
      }),
      makeUdhaar({
        id: '3',
        direction: 'lent',
        amountPaise: 50000,
        settledAt: '2026-12-02T10:00:00.000Z',
      }),
    ];

    expect(computeUdhaarTotals(list)).toEqual({
      othersOweYouPaise: 75000,
      youOwePaise: 40000,
    });
  });

  it('surfaces due reminders on or before todayIso and ignores settled items', () => {
    const list: UdhaarRecord[] = [
      makeUdhaar({ id: 'due', remindOn: '2026-12-02' }),
      makeUdhaar({ id: 'overdue', remindOn: '2026-11-30' }),
      makeUdhaar({ id: 'future', remindOn: '2026-12-10' }),
      makeUdhaar({ id: 'settled', remindOn: '2026-12-01', settledAt: '2026-12-01T12:00:00.000Z' }),
    ];
    expect(getDueUdhaarReminders(list, '2026-12-02').map((u) => u.id)).toEqual(['due', 'overdue']);
  });
});
