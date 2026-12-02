import type { UdhaarRecord } from '../db/schema';

export interface UdhaarTotals {
  othersOweYouPaise: number;
  youOwePaise: number;
}

/**
 * Computes remaining unsettled balance for a single Udhaar record.
 */
export function getUdhaarRemainingPaise(record: UdhaarRecord): number {
  if (record.settledAt) return 0;
  const paid = record.settlements.reduce((sum, s) => sum + s.amountPaise, 0);
  return Math.max(0, record.amountPaise - paid);
}

/**
 * Computes summary totals across all active Udhaar entries.
 */
export function computeUdhaarTotals(records: readonly UdhaarRecord[]): UdhaarTotals {
  let othersOweYouPaise = 0;
  let youOwePaise = 0;

  for (const rec of records) {
    const remaining = getUdhaarRemainingPaise(rec);
    if (remaining <= 0) continue;
    if (rec.direction === 'lent') {
      othersOweYouPaise += remaining;
    } else {
      youOwePaise += remaining;
    }
  }

  return { othersOweYouPaise, youOwePaise };
}

/**
 * Returns unsettled Udhaar records whose `remindOn` date is on or before `todayIso`.
 */
export function getDueUdhaarReminders(
  records: readonly UdhaarRecord[],
  todayIso: string,
): UdhaarRecord[] {
  return records.filter(
    (rec) => !rec.settledAt && Boolean(rec.remindOn) && rec.remindOn! <= todayIso,
  );
}

/**
 * Applies a partial or full settlement to an Udhaar record, returning the updated record.
 */
export function applySettlement(
  record: UdhaarRecord,
  amountPaise: number,
  dateIso: string,
): UdhaarRecord {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new Error('Settlement amount must be a positive integer in paise');
  }
  const remaining = getUdhaarRemainingPaise(record);
  const applied = Math.min(amountPaise, remaining);
  if (applied <= 0) {
    return record;
  }

  const nextSettlements = [...record.settlements, { amountPaise: applied, date: dateIso }];
  const nextRemaining = remaining - applied;

  return {
    ...record,
    settlements: nextSettlements,
    settledAt: nextRemaining === 0 ? new Date().toISOString() : undefined,
  };
}
