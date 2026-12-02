import { format, isValid, parse } from 'date-fns';
import type { ExpenseRecord } from '../db/schema';
import { rupeesToPaise } from './money';

export interface CsvColumnMapping {
  dateCol: number;
  descriptionCol: number;
  debitCol: number;
}

export interface UnmatchedStatementDebit {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amountPaise: number;
}

/**
 * Parses CSV text into a 2D array of trimmed cell strings (handles quoted commas).
 */
export function parseCsvText(csvText: string): string[][] {
  const rows: string[][] = [];
  const lines = csvText.replace(/^\uFEFF/, '').split(/\r?\n/);

  for (const line of lines) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!;
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    rows.push(cells);
  }

  return rows;
}

export function autoDetectColumns(headers: readonly string[]): CsvColumnMapping {
  const lower = headers.map((h) => h.toLowerCase());
  const dateCol = Math.max(
    0,
    lower.findIndex((h) => h.includes('date') || h.includes('txn')),
  );
  const descriptionCol = Math.max(
    0,
    lower.findIndex(
      (h) =>
        h.includes('narration') ||
        h.includes('description') ||
        h.includes('particular') ||
        h.includes('remark'),
    ),
  );
  const debitCol = Math.max(
    0,
    lower.findIndex(
      (h) => h.includes('debit') || h.includes('withdrawal') || h.includes('dr') || h.includes('amount'),
    ),
  );

  return { dateCol, descriptionCol, debitCol };
}

function normalizeStatementDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(trimmed)) return trimmed;

  for (const fmt of ['dd-MM-yyyy', 'dd/MM/yyyy', 'dd-MM-yy', 'dd/MM/yy', 'dd-MMM-yyyy', 'dd MMM yyyy']) {
    const parsed = parse(trimmed, fmt, new Date());
    if (isValid(parsed)) {
      return format(parsed, 'yyyy-MM-dd');
    }
  }
  return null;
}

function parseStatementAmountPaise(raw: string): number {
  const cleaned = raw.replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '');
  if (!cleaned || cleaned === '-' || cleaned === '0' || cleaned === '0.00') return 0;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return rupeesToPaise(num);
}

/**
 * Matches bank statement debit rows against existing active expenses by (date, amountPaise)
 * and returns only unmatched debits so each can be added with one tap.
 */
export function findUnmatchedStatementDebits(
  dataRows: readonly string[][],
  mapping: CsvColumnMapping,
  existingExpenses: readonly ExpenseRecord[],
): UnmatchedStatementDebit[] {
  const existingCounts = new Map<string, number>();
  for (const exp of existingExpenses) {
    if (exp.deletedAt) continue;
    const key = `${exp.date}|${exp.amountPaise}`;
    existingCounts.set(key, (existingCounts.get(key) ?? 0) + 1);
  }

  const unmatched: UnmatchedStatementDebit[] = [];

  dataRows.forEach((row, index) => {
    const rawDate = row[mapping.dateCol] ?? '';
    const rawDesc = row[mapping.descriptionCol] ?? '';
    const rawDebit = row[mapping.debitCol] ?? '';

    const date = normalizeStatementDate(rawDate);
    const amountPaise = parseStatementAmountPaise(rawDebit);
    if (!date || amountPaise <= 0) return;

    const key = `${date}|${amountPaise}`;
    const remainingMatch = existingCounts.get(key) ?? 0;
    if (remainingMatch > 0) {
      existingCounts.set(key, remainingMatch - 1);
      return;
    }

    unmatched.push({
      id: `stmt-${index}-${date}-${amountPaise}`,
      date,
      description: rawDesc || 'Bank debit',
      amountPaise,
    });
  });

  return unmatched;
}
