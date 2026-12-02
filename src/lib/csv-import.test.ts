import { describe, expect, it } from 'vitest';
import type { ExpenseRecord } from '../db/schema';
import {
  autoDetectColumns,
  findUnmatchedStatementDebits,
  parseCsvText,
} from './csv-import';

function makeExpense(date: string, amountPaise: number): ExpenseRecord {
  return {
    id: `${date}-${amountPaise}`,
    date,
    amountPaise,
    paymentMode: 'upi',
    source: 'manual',
    needsCategory: false,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
  };
}

describe('statement CSV import', () => {
  it('parses CSV, detects columns, and returns only unmatched debits', () => {
    const csv = [
      'Date,Narration,Debit,Credit',
      '01-12-2026,"UPI/SHARMA KIRANA","450.00",',
      '02-12-2026,"SALARY CREDIT",,50000.00',
      '02-12-2026,"UPI/METRO RAIL","80.00",',
    ].join('\n');

    const rows = parseCsvText(csv);
    expect(rows).toHaveLength(4);

    const mapping = autoDetectColumns(rows[0]!);
    expect(mapping).toEqual({ dateCol: 0, descriptionCol: 1, debitCol: 2 });

    const existing = [makeExpense('2026-12-01', 45000)];
    const unmatched = findUnmatchedStatementDebits(rows.slice(1), mapping, existing);

    expect(unmatched).toHaveLength(1);
    expect(unmatched[0]).toMatchObject({
      date: '2026-12-02',
      description: 'UPI/METRO RAIL',
      amountPaise: 8000,
    });
  });
});
