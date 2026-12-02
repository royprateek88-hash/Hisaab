import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HisaabDB } from '../db/schema';
import { seedDatabase } from '../db/seed';
import {
  createExpense,
  createUdhaarRecord,
  listActiveExpenses,
  listUdhaarRecords,
} from '../db/repositories';
import {
  buildBackupPayload,
  isBackupDue,
  restoreBackupPayload,
  validateBackupPayload,
  wipeDatabase,
} from './backup';

describe('backup & restore', () => {
  let testDb: HisaabDB;

  beforeEach(async () => {
    testDb = new HisaabDB(`hisaab-backup-${Math.random().toString(36).slice(2)}`);
    await seedDatabase(testDb);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('backup -> wipe -> restore gives identical data', async () => {
    await createExpense(
      {
        amountPaise: 45050,
        categoryId: 'cat-groceries',
        date: '2026-12-02',
        paymentMode: 'upi',
        note: 'Weekly groceries',
      },
      testDb,
    );
    await createUdhaarRecord(
      {
        person: 'Ramesh',
        amountPaise: 100000,
        direction: 'lent',
        date: '2026-12-01',
      },
      testDb,
    );

    const payload = await buildBackupPayload(testDb);
    const jsonString = JSON.stringify(payload);
    const parsed = validateBackupPayload(JSON.parse(jsonString));

    await wipeDatabase(testDb);
    expect(await listActiveExpenses(testDb)).toHaveLength(0);
    expect(await listUdhaarRecords(testDb)).toHaveLength(0);

    await restoreBackupPayload(parsed, testDb);
    const restoredExpenses = await listActiveExpenses(testDb);
    const restoredUdhaar = await listUdhaarRecords(testDb);
    expect(restoredExpenses).toHaveLength(1);
    expect(restoredExpenses[0]?.amountPaise).toBe(45050);
    expect(restoredExpenses[0]?.note).toBe('Weekly groceries');
    expect(restoredUdhaar).toHaveLength(1);
    expect(restoredUdhaar[0]?.person).toBe('Ramesh');
  });

  it('rejects invalid or wrong-version backup payloads', () => {
    expect(() => validateBackupPayload(null)).toThrow();
    expect(() => validateBackupPayload({ version: 99, data: {} })).toThrow();
    expect(() => validateBackupPayload({ version: 1, data: { expenses: 'bad' } })).toThrow();
  });

  it('evaluates monthly backup due nudge', () => {
    expect(isBackupDue(null, '2026-12-02', 3)).toBe(false);
    expect(isBackupDue(null, '2026-12-02', 5)).toBe(true);
    expect(isBackupDue('2026-11-20T10:00:00.000Z', '2026-12-02', 10)).toBe(false);
    expect(isBackupDue('2026-11-01T10:00:00.000Z', '2026-12-02', 10)).toBe(true);
  });
});
