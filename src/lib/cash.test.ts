import { describe, expect, it } from 'vitest';
import type { CashMovementRecord, ExpenseRecord } from '../db/schema';
import { calculateCashInHandPaise } from './cash';

function makeMovement(
  id: string,
  type: CashMovementRecord['type'],
  amountPaise: number,
): CashMovementRecord {
  return { id, type, amountPaise, date: '2026-12-02' };
}

function makeExpense(
  id: string,
  paymentMode: ExpenseRecord['paymentMode'],
  amountPaise: number,
  deletedAt?: string,
): ExpenseRecord {
  return {
    id,
    amountPaise,
    date: '2026-12-02',
    paymentMode,
    source: 'manual',
    needsCategory: false,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
    deletedAt,
  };
}

describe('cash in hand calculation', () => {
  it('matches hand-calculated balance across 20 mixed entries', () => {
    // Movements: opening ₹5,000 (500000) + ATM ₹2,000 (200000) + adjustment -₹150 (-15000) + received ₹500 (50000)
    // Total cash in = 500000 + 200000 - 15000 + 50000 = 735000 paise (₹7,350)
    const movements: CashMovementRecord[] = [
      makeMovement('m1', 'opening', 500000),
      makeMovement('m2', 'added', 200000),
      makeMovement('m3', 'adjustment', -15000),
      makeMovement('m4', 'added', 50000),
    ];

    // 16 expenses (total 20 mixed entries including the 4 movements):
    // Cash active: 12000 + 45050 + 8000 + 3500 + 15000 + 6000 + 25000 + 9950 + 4500 = 129000 paise (₹1,290)
    // UPI/Card/Other/Deleted should NOT affect cash in hand
    const expenses: ExpenseRecord[] = [
      makeExpense('e1', 'cash', 12000),
      makeExpense('e2', 'upi', 50000),
      makeExpense('e3', 'cash', 45050),
      makeExpense('e4', 'card', 120000),
      makeExpense('e5', 'cash', 8000),
      makeExpense('e6', 'cash', 3500),
      makeExpense('e7', 'upi', 22000),
      makeExpense('e8', 'cash', 15000),
      makeExpense('e9', 'other', 30000),
      makeExpense('e10', 'cash', 6000),
      makeExpense('e11', 'cash', 90000, '2026-12-02T12:00:00.000Z'), // soft-deleted cash
      makeExpense('e12', 'cash', 25000),
      makeExpense('e13', 'upi', 18000),
      makeExpense('e14', 'cash', 9950),
      makeExpense('e15', 'card', 45000),
      makeExpense('e16', 'cash', 4500),
    ];

    expect(movements.length + expenses.length).toBe(20);
    // 735000 - 129000 = 606000 paise (₹6,060)
    expect(calculateCashInHandPaise(movements, expenses)).toBe(606000);
  });

  it('returns negative balance if cash expenses exceed recorded cash', () => {
    const expenses = [makeExpense('e1', 'cash', 25000)];
    expect(calculateCashInHandPaise([], expenses)).toBe(-25000);
  });
});
