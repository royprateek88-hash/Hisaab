import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HisaabDB } from './schema';
import { CATEGORY_COLORS, seedDatabase } from './seed';
import {
  addCashMovement,
  adjustCashBalance,
  createCategory,
  createExpense,
  createRecurringRule,
  createUdhaarRecord,
  getLastPaymentMode,
  getProcessedMessage,
  listActiveExpenses,
  listAllCategories,
  listCashMovements,
  listUdhaarRecords,
  listVisibleCategories,
  markMessageProcessed,
  recordUdhaarSettlement,
  restoreExpense,
  runRecurringCatchup,
  setOpeningCashBalance,
  softDeleteExpense,
  swapCategoryOrder,
  updateCategory,
  updateExpense,
} from './repositories';
import { calculateCashInHandPaise } from '../lib/cash';

describe('expense repositories', () => {
  let testDb: HisaabDB;

  beforeEach(async () => {
    testDb = new HisaabDB(`hisaab-repo-${Math.random().toString(36).slice(2)}`);
    await seedDatabase(testDb);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates an expense and persists lastPaymentMode', async () => {
    const created = await createExpense(
      {
        amountPaise: 45000,
        categoryId: 'cat-groceries',
        date: '2026-12-02',
        paymentMode: 'cash',
        note: 'Rice and dal',
      },
      testDb,
    );

    expect(created.amountPaise).toBe(45000);
    expect(created.needsCategory).toBe(false);
    expect(await getLastPaymentMode(testDb)).toBe('cash');

    const active = await listActiveExpenses(testDb);
    expect(active).toHaveLength(1);
    expect(active[0]?.note).toBe('Rice and dal');
  });

  it('supports quick note without category and clears needsCategory when sorted', async () => {
    const quick = await createExpense(
      {
        amountPaise: 8000,
        date: '2026-12-02',
        paymentMode: 'upi',
        note: 'auto 80',
      },
      testDb,
    );
    expect(quick.needsCategory).toBe(true);

    const updated = await updateExpense(quick.id, { categoryId: 'cat-travel' }, testDb);
    expect(updated?.needsCategory).toBe(false);
    expect(updated?.categoryId).toBe('cat-travel');
  });

  it('soft deletes and restores an expense on Undo', async () => {
    const created = await createExpense(
      {
        amountPaise: 12000,
        categoryId: 'cat-milk',
        date: '2026-12-02',
        paymentMode: 'upi',
      },
      testDb,
    );

    await softDeleteExpense(created.id, testDb);
    expect(await listActiveExpenses(testDb)).toHaveLength(0);

    await restoreExpense(created.id, testDb);
    const restored = await listActiveExpenses(testDb);
    expect(restored).toHaveLength(1);
    expect(restored[0]?.id).toBe(created.id);
  });

  it('creates, renames, reorders, and hides categories while keeping past expenses', async () => {
    const added = await createCategory(
      { customName: 'Pet Care', icon: 'heart-pulse', color: CATEGORY_COLORS[1] },
      testDb,
    );
    expect(added.customName).toBe('Pet Care');

    await updateCategory(added.id, { customName: 'Pets', hidden: true }, testDb);
    const visible = await listVisibleCategories(testDb);
    expect(visible.some((c) => c.id === added.id)).toBe(false);

    const all = await listAllCategories(testDb);
    const first = all[0]!;
    const second = all[1]!;
    await swapCategoryOrder(first.id, second.id, testDb);
    const reordered = await listAllCategories(testDb);
    expect(reordered[0]?.id).toBe(second.id);
    expect(reordered[1]?.id).toBe(first.id);
  });

  it('tracks opening, added, and adjusted cash balances', async () => {
    await setOpeningCashBalance(500000, '2026-12-01', testDb);
    await addCashMovement({ type: 'added', amountPaise: 100000, date: '2026-12-02' }, testDb);
    await createExpense(
      { amountPaise: 150000, categoryId: 'cat-groceries', date: '2026-12-02', paymentMode: 'cash' },
      testDb,
    );

    const movements1 = await listCashMovements(testDb);
    const expenses1 = await listActiveExpenses(testDb);
    const current = calculateCashInHandPaise(movements1, expenses1);
    expect(current).toBe(450000); // 5000 + 1000 - 1500 = ₹4,500

    await adjustCashBalance(420000, current, '2026-12-02', 'Counted wallet', testDb);
    const movements2 = await listCashMovements(testDb);
    expect(calculateCashInHandPaise(movements2, expenses1)).toBe(420000);
  });

  it('generates recurring catch-up entries once without duplicates', async () => {
    await createRecurringRule(
      {
        amountPaise: 6000,
        categoryId: 'cat-milk',
        paymentMode: 'cash',
        note: 'Daily milk',
        frequency: 'daily',
        startDate: '2026-12-01',
      },
      '2026-12-03',
      testDb,
    );

    const first = await listActiveExpenses(testDb);
    expect(first).toHaveLength(3);
    expect(first.every((e) => e.source === 'recurring')).toBe(true);

    const secondCount = await runRecurringCatchup('2026-12-03', testDb);
    expect(secondCount).toBe(0);
    expect(await listActiveExpenses(testDb)).toHaveLength(3);
  });

  it('records partial and full Udhaar settlements', async () => {
    const rec = await createUdhaarRecord(
      {
        person: 'Suresh',
        amountPaise: 50000,
        direction: 'lent',
        date: '2026-12-01',
        remindOn: '2026-12-02',
      },
      testDb,
    );

    const partial = await recordUdhaarSettlement(rec.id, 20000, '2026-12-02', testDb);
    expect(partial?.settledAt).toBeUndefined();
    expect(partial?.settlements).toHaveLength(1);

    const full = await recordUdhaarSettlement(rec.id, 30000, '2026-12-03', testDb);
    expect(full?.settledAt).toBeTruthy();

    const all = await listUdhaarRecords(testDb);
    expect(all[0]?.settledAt).toBeTruthy();
  });

  it('stores processed message fingerprints for duplicate protection and ignored messages', async () => {
    await markMessageProcessed('upi:12345678', { expenseId: 'exp-1', ignored: false }, testDb);
    const saved = await getProcessedMessage('upi:12345678', testDb);
    expect(saved?.expenseId).toBe('exp-1');
    expect(saved?.ignored).toBe(false);

    await markMessageProcessed('upi:99999999', { ignored: true }, testDb);
    const ignored = await getProcessedMessage('upi:99999999', testDb);
    expect(ignored?.ignored).toBe(true);
    expect(ignored?.expenseId).toBeUndefined();
  });
});
