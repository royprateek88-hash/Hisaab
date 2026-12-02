import type { CategoryRecord, ExpenseRecord } from '../db/schema';
import { formatINR, paiseToRupees } from './money';

export interface ExportExpenseRow {
  Date: string;
  Category: string;
  Note: string;
  PaymentMode: string;
  AmountINR: string;
  AmountNumber: number;
}

export function filterExpensesByDateRange(
  expenses: readonly ExpenseRecord[],
  fromIso: string,
  toIso: string,
): ExpenseRecord[] {
  return expenses
    .filter((e) => !e.deletedAt && e.date >= fromIso && e.date <= toIso)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function buildExportRows(
  expenses: readonly ExpenseRecord[],
  categories: readonly CategoryRecord[],
  categoryLabelFn: (cat: CategoryRecord | undefined) => string,
): ExportExpenseRow[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  return expenses.map((e) => ({
    Date: e.date,
    Category: categoryLabelFn(e.categoryId ? catMap.get(e.categoryId) : undefined),
    Note: e.note ?? '',
    PaymentMode: e.paymentMode.toUpperCase(),
    AmountINR: formatINR(e.amountPaise),
    AmountNumber: paiseToRupees(e.amountPaise),
  }));
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Builds a UTF-8 BOM CSV string so Excel & Google Sheets display ₹ amounts cleanly.
 */
export function buildExpensesCsv(rows: readonly ExportExpenseRow[]): string {
  const header = ['Date', 'Category', 'Note', 'Payment Mode', 'Amount (₹)', 'Amount'];
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        escapeCsvCell(r.Date),
        escapeCsvCell(r.Category),
        escapeCsvCell(r.Note),
        escapeCsvCell(r.PaymentMode),
        escapeCsvCell(r.AmountINR),
        String(r.AmountNumber),
      ].join(','),
    ),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * Lazy-loads SheetJS (`xlsx`) only when exporting an Excel workbook.
 */
export async function exportExpensesExcel(
  rows: readonly ExportExpenseRow[],
  filename: string,
): Promise<void> {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.json_to_sheet(
    rows.map((r) => ({
      Date: r.Date,
      Category: r.Category,
      Note: r.Note,
      'Payment Mode': r.PaymentMode,
      'Amount (₹)': r.AmountINR,
      Amount: r.AmountNumber,
    })),
  );
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Expenses');
  XLSX.writeFile(workbook, filename);
}
