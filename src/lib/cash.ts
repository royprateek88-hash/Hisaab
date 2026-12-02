import type { CashMovementRecord, ExpenseRecord } from '../db/schema';

/**
 * Calculates live cash in hand in integer paise:
 * opening + added + adjustments - active cash expenses.
 */
export function calculateCashInHandPaise(
  movements: readonly CashMovementRecord[],
  expenses: readonly ExpenseRecord[],
): number {
  const totalIn = movements.reduce((sum, item) => sum + item.amountPaise, 0);
  const cashOut = expenses.reduce((sum, item) => {
    if (item.deletedAt || item.paymentMode !== 'cash') return sum;
    return sum + item.amountPaise;
  }, 0);
  return totalIn - cashOut;
}
