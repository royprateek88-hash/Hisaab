import {
  db,
  type CashMovementRecord,
  type CashMovementType,
  type CategoryRecord,
  type ExpenseRecord,
  type ExpenseSource,
  type HisaabDB,
  type PaymentMode,
  type PhotoRecord,
  type ProcessedMessageRecord,
  type RecurringFrequency,
  type RecurringRecord,
  type TextSizeScale,
  type ThemePreference,
  type UdhaarDirection,
  type UdhaarRecord,
} from './schema';
import type { AppLanguage } from '../lib/i18n';
import { getDueDatesForRule } from '../lib/recurring';
import { applySettlement } from '../lib/udhaar';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function getSetting<T>(
  key: string,
  fallback: T,
  database: HisaabDB = db,
): Promise<T> {
  const row = await database.settings.get(key);
  if (!row) return fallback;
  return row.value as T;
}

export async function setSetting<T>(
  key: string,
  value: T,
  database: HisaabDB = db,
): Promise<void> {
  await database.settings.put({ key, value });
}

export async function getLanguageSetting(database: HisaabDB = db): Promise<AppLanguage> {
  return getSetting<AppLanguage>('language', 'en', database);
}

export async function setLanguageSetting(
  language: AppLanguage,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('language', language, database);
}

export async function getTextSizeSetting(database: HisaabDB = db): Promise<TextSizeScale> {
  return getSetting<TextSizeScale>('textSize', '100', database);
}

export async function setTextSizeSetting(
  scale: TextSizeScale,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('textSize', scale, database);
}

export async function getThemeSetting(database: HisaabDB = db): Promise<ThemePreference> {
  return getSetting<ThemePreference>('theme', 'light', database);
}

export async function setThemeSetting(
  theme: ThemePreference,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('theme', theme, database);
}

export async function getLastPaymentMode(database: HisaabDB = db): Promise<PaymentMode> {
  return getSetting<PaymentMode>('lastPaymentMode', 'upi', database);
}

export async function setLastPaymentMode(
  mode: PaymentMode,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('lastPaymentMode', mode, database);
}

export async function listAllCategories(database: HisaabDB = db): Promise<CategoryRecord[]> {
  return database.categories.orderBy('order').toArray();
}

export async function listVisibleCategories(
  database: HisaabDB = db,
): Promise<CategoryRecord[]> {
  const all = await listAllCategories(database);
  return all.filter((cat) => !cat.hidden);
}

export interface CreateCategoryInput {
  customName: string;
  icon: string;
  color: string;
}

export async function createCategory(
  input: CreateCategoryInput,
  database: HisaabDB = db,
): Promise<CategoryRecord> {
  const name = input.customName.trim();
  if (!name) {
    throw new Error('Category name is required');
  }
  const existing = await listAllCategories(database);
  const maxOrder = existing.reduce((max, item) => Math.max(max, item.order), 0);

  const record: CategoryRecord = {
    id: `cat-${generateId()}`,
    customName: name,
    icon: input.icon,
    color: input.color,
    order: maxOrder + 1,
    hidden: false,
  };
  await database.categories.add(record);
  return record;
}

export interface UpdateCategoryPatch {
  customName?: string;
  icon?: string;
  color?: string;
  hidden?: boolean;
}

export async function updateCategory(
  id: string,
  patch: UpdateCategoryPatch,
  database: HisaabDB = db,
): Promise<CategoryRecord | undefined> {
  const existing = await database.categories.get(id);
  if (!existing) return undefined;

  const updated: CategoryRecord = {
    ...existing,
    customName:
      patch.customName !== undefined ? patch.customName.trim() || existing.customName : existing.customName,
    icon: patch.icon ?? existing.icon,
    color: patch.color ?? existing.color,
    hidden: patch.hidden ?? existing.hidden,
  };
  await database.categories.put(updated);
  return updated;
}

export async function swapCategoryOrder(
  firstId: string,
  secondId: string,
  database: HisaabDB = db,
): Promise<void> {
  await database.transaction('rw', database.categories, async () => {
    const first = await database.categories.get(firstId);
    const second = await database.categories.get(secondId);
    if (!first || !second) return;
    await database.categories.update(first.id, { order: second.order });
    await database.categories.update(second.id, { order: first.order });
  });
}

export async function listCashMovements(
  database: HisaabDB = db,
): Promise<CashMovementRecord[]> {
  const all = await database.cashMovements.toArray();
  return all.sort((a, b) => b.date.localeCompare(a.date));
}

export async function addCashMovement(
  input: {
    type: CashMovementType;
    amountPaise: number;
    date: string;
    note?: string;
  },
  database: HisaabDB = db,
): Promise<CashMovementRecord> {
  if (!Number.isInteger(input.amountPaise)) {
    throw new Error('Cash movement amount must be an integer in paise');
  }
  const record: CashMovementRecord = {
    id: generateId(),
    type: input.type,
    amountPaise: input.amountPaise,
    date: input.date,
    note: input.note?.trim() || undefined,
  };
  await database.cashMovements.add(record);
  return record;
}

export async function setOpeningCashBalance(
  amountPaise: number,
  date: string,
  database: HisaabDB = db,
): Promise<CashMovementRecord> {
  if (!Number.isInteger(amountPaise) || amountPaise < 0) {
    throw new Error('Opening balance must be a non-negative integer in paise');
  }
  return database.transaction('rw', database.cashMovements, async () => {
    const existing = await database.cashMovements.where('type').equals('opening').toArray();
    for (const row of existing) {
      await database.cashMovements.delete(row.id);
    }
    const record: CashMovementRecord = {
      id: generateId(),
      type: 'opening',
      amountPaise,
      date,
    };
    await database.cashMovements.add(record);
    return record;
  });
}

export async function adjustCashBalance(
  actualPaise: number,
  currentBalancePaise: number,
  date: string,
  note?: string,
  database: HisaabDB = db,
): Promise<CashMovementRecord | null> {
  const deltaPaise = actualPaise - currentBalancePaise;
  if (deltaPaise === 0) return null;
  return addCashMovement(
    {
      type: 'adjustment',
      amountPaise: deltaPaise,
      date,
      note,
    },
    database,
  );
}

export async function savePhoto(
  blob: Blob,
  width: number,
  height: number,
  database: HisaabDB = db,
): Promise<PhotoRecord> {
  const record: PhotoRecord = {
    id: generateId(),
    blob,
    width,
    height,
    createdAt: new Date().toISOString(),
  };
  await database.photos.add(record);
  return record;
}

export async function getPhoto(
  id: string,
  database: HisaabDB = db,
): Promise<PhotoRecord | undefined> {
  return database.photos.get(id);
}

export async function deletePhoto(
  id: string,
  database: HisaabDB = db,
): Promise<void> {
  await database.photos.delete(id);
}

export interface CreateExpenseInput {
  amountPaise: number;
  categoryId?: string;
  date: string;
  note?: string;
  paymentMode: PaymentMode;
  photoId?: string;
  fingerprint?: string;
  source?: ExpenseSource;
  needsCategory?: boolean;
}

export async function createExpense(
  input: CreateExpenseInput,
  database: HisaabDB = db,
): Promise<ExpenseRecord> {
  if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) {
    throw new Error('Expense amount must be a positive integer in paise');
  }
  const now = new Date().toISOString();
  const hasCategory = Boolean(input.categoryId);
  const record: ExpenseRecord = {
    id: generateId(),
    amountPaise: input.amountPaise,
    categoryId: input.categoryId,
    date: input.date,
    note: input.note?.trim() || undefined,
    paymentMode: input.paymentMode,
    photoId: input.photoId,
    fingerprint: input.fingerprint,
    source: input.source ?? 'manual',
    needsCategory: input.needsCategory ?? !hasCategory,
    createdAt: now,
    updatedAt: now,
  };

  await database.expenses.add(record);
  await setLastPaymentMode(input.paymentMode, database);
  return record;
}

export interface UpdateExpensePatch {
  amountPaise?: number;
  categoryId?: string;
  date?: string;
  note?: string;
  paymentMode?: PaymentMode;
  photoId?: string | null;
  needsCategory?: boolean;
}

export async function updateExpense(
  id: string,
  patch: UpdateExpensePatch,
  database: HisaabDB = db,
): Promise<ExpenseRecord | undefined> {
  const existing = await database.expenses.get(id);
  if (!existing) return undefined;

  if (
    patch.amountPaise !== undefined &&
    (!Number.isInteger(patch.amountPaise) || patch.amountPaise <= 0)
  ) {
    throw new Error('Expense amount must be a positive integer in paise');
  }

  const nextCategoryId = patch.categoryId !== undefined ? patch.categoryId : existing.categoryId;
  const nextNeedsCategory =
    patch.needsCategory !== undefined
      ? patch.needsCategory
      : patch.categoryId !== undefined
        ? !patch.categoryId
        : existing.needsCategory;

  const nextPhotoId =
    patch.photoId === null
      ? undefined
      : patch.photoId !== undefined
        ? patch.photoId
        : existing.photoId;

  const updated: ExpenseRecord = {
    ...existing,
    amountPaise: patch.amountPaise ?? existing.amountPaise,
    categoryId: nextCategoryId || undefined,
    date: patch.date ?? existing.date,
    note: patch.note !== undefined ? patch.note.trim() || undefined : existing.note,
    paymentMode: patch.paymentMode ?? existing.paymentMode,
    photoId: nextPhotoId,
    needsCategory: nextNeedsCategory,
    updatedAt: new Date().toISOString(),
  };

  await database.expenses.put(updated);
  if (patch.paymentMode) {
    await setLastPaymentMode(patch.paymentMode, database);
  }
  return updated;
}

export async function softDeleteExpense(
  id: string,
  database: HisaabDB = db,
): Promise<void> {
  await database.expenses.update(id, {
    deletedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

export async function restoreExpense(
  id: string,
  database: HisaabDB = db,
): Promise<void> {
  await database.expenses.update(id, {
    deletedAt: undefined,
    updatedAt: new Date().toISOString(),
  });
}

export async function listActiveExpenses(
  database: HisaabDB = db,
): Promise<ExpenseRecord[]> {
  const all = await database.expenses.toArray();
  return all.filter((item) => !item.deletedAt);
}

export async function getTotalMonthlyBudgetPaise(
  database: HisaabDB = db,
): Promise<number | null> {
  return getSetting<number | null>('monthlyBudgetPaise', null, database);
}

export async function setTotalMonthlyBudgetPaise(
  paise: number | null,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('monthlyBudgetPaise', paise, database);
}

export async function setCategoryBudget(
  categoryId: string,
  monthlyBudgetPaise: number | null,
  database: HisaabDB = db,
): Promise<void> {
  await database.categories.update(categoryId, {
    monthlyBudgetPaise: monthlyBudgetPaise ?? undefined,
  });
}

export async function getYesterdayNudgeDismissedDate(
  database: HisaabDB = db,
): Promise<string | null> {
  return getSetting<string | null>('yesterdayNudgeDismissedDate', null, database);
}

export async function dismissYesterdayNudge(
  todayIso: string,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('yesterdayNudgeDismissedDate', todayIso, database);
}

export async function listRecurringRules(
  database: HisaabDB = db,
): Promise<RecurringRecord[]> {
  return database.recurring.toArray();
}

export interface CreateRecurringInput {
  amountPaise: number;
  categoryId: string;
  paymentMode: PaymentMode;
  note?: string;
  frequency: RecurringFrequency;
  weekday?: number;
  dayOfMonth?: number;
  startDate: string;
  endDate?: string;
}

export async function createRecurringRule(
  input: CreateRecurringInput,
  todayIso: string,
  database: HisaabDB = db,
): Promise<RecurringRecord> {
  if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) {
    throw new Error('Recurring amount must be a positive integer in paise');
  }
  const record: RecurringRecord = {
    id: generateId(),
    amountPaise: input.amountPaise,
    categoryId: input.categoryId,
    paymentMode: input.paymentMode,
    note: input.note?.trim() || undefined,
    frequency: input.frequency,
    weekday: input.weekday,
    dayOfMonth: input.dayOfMonth,
    startDate: input.startDate,
    endDate: input.endDate,
    active: true,
  };
  await database.recurring.add(record);
  await runRecurringCatchup(todayIso, database);
  return record;
}

export async function updateRecurringRule(
  id: string,
  patch: Partial<Omit<RecurringRecord, 'id'>>,
  todayIso: string,
  database: HisaabDB = db,
): Promise<void> {
  await database.recurring.update(id, patch);
  await runRecurringCatchup(todayIso, database);
}

export async function deleteRecurringRule(
  id: string,
  database: HisaabDB = db,
): Promise<void> {
  await database.recurring.delete(id);
}

/**
 * Generates any missed recurring expense entries up to `todayIso` atomically.
 */
export async function runRecurringCatchup(
  todayIso: string,
  database: HisaabDB = db,
): Promise<number> {
  return database.transaction('rw', database.recurring, database.expenses, async () => {
    const rules = await database.recurring.toArray();
    let createdCount = 0;
    const now = new Date().toISOString();

    for (const rule of rules) {
      if (!rule.active) continue;
      const dueDates = getDueDatesForRule(rule, todayIso);
      if (dueDates.length === 0) continue;

      const records: ExpenseRecord[] = dueDates.map((date) => ({
        id: generateId(),
        amountPaise: rule.amountPaise,
        categoryId: rule.categoryId,
        date,
        note: rule.note,
        paymentMode: rule.paymentMode,
        source: 'recurring',
        recurringId: rule.id,
        needsCategory: false,
        createdAt: now,
        updatedAt: now,
      }));

      await database.expenses.bulkAdd(records);
      await database.recurring.update(rule.id, {
        lastGeneratedDate: dueDates[dueDates.length - 1],
      });
      createdCount += records.length;
    }

    return createdCount;
  });
}

export async function listUdhaarRecords(
  database: HisaabDB = db,
): Promise<UdhaarRecord[]> {
  const all = await database.udhaar.toArray();
  return all.sort((a, b) => b.date.localeCompare(a.date));
}

export interface CreateUdhaarInput {
  person: string;
  amountPaise: number;
  direction: UdhaarDirection;
  date: string;
  remindOn?: string;
  note?: string;
}

export async function createUdhaarRecord(
  input: CreateUdhaarInput,
  database: HisaabDB = db,
): Promise<UdhaarRecord> {
  const person = input.person.trim();
  if (!person) {
    throw new Error('Person name is required');
  }
  if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) {
    throw new Error('Udhaar amount must be a positive integer in paise');
  }
  const record: UdhaarRecord = {
    id: generateId(),
    person,
    amountPaise: input.amountPaise,
    direction: input.direction,
    date: input.date,
    remindOn: input.remindOn || undefined,
    settlements: [],
    note: input.note?.trim() || undefined,
  };
  await database.udhaar.add(record);
  return record;
}

export async function recordUdhaarSettlement(
  id: string,
  amountPaise: number,
  dateIso: string,
  database: HisaabDB = db,
): Promise<UdhaarRecord | undefined> {
  const existing = await database.udhaar.get(id);
  if (!existing) return undefined;
  const updated = applySettlement(existing, amountPaise, dateIso);
  await database.udhaar.put(updated);
  return updated;
}

export async function snoozeUdhaarReminder(
  id: string,
  nextRemindOn?: string,
  database: HisaabDB = db,
): Promise<void> {
  await database.udhaar.update(id, { remindOn: nextRemindOn || undefined });
}

export async function deleteUdhaarRecord(
  id: string,
  database: HisaabDB = db,
): Promise<void> {
  await database.udhaar.delete(id);
}

export async function getProcessedMessage(
  fingerprint: string,
  database: HisaabDB = db,
): Promise<ProcessedMessageRecord | undefined> {
  return database.processedMessages.get(fingerprint);
}

export async function markMessageProcessed(
  fingerprint: string,
  options: { expenseId?: string; ignored?: boolean },
  database: HisaabDB = db,
): Promise<ProcessedMessageRecord> {
  const record: ProcessedMessageRecord = {
    fingerprint,
    expenseId: options.expenseId,
    ignored: options.ignored ?? false,
    at: new Date().toISOString(),
  };
  await database.processedMessages.put(record);
  return record;
}

export async function getUpiSetupDismissed(database: HisaabDB = db): Promise<boolean> {
  return getSetting<boolean>('upiSetupDismissed', false, database);
}

export async function setUpiSetupDismissed(
  dismissed: boolean,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('upiSetupDismissed', dismissed, database);
}

export async function getLastBackupAt(database: HisaabDB = db): Promise<string | null> {
  return getSetting<string | null>('lastBackupAt', null, database);
}

export async function setLastBackupAt(
  isoTimestamp: string,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('lastBackupAt', isoTimestamp, database);
}

export async function getBackupNudgeDismissedDate(
  database: HisaabDB = db,
): Promise<string | null> {
  return getSetting<string | null>('backupNudgeDismissedDate', null, database);
}

export async function dismissBackupNudge(
  todayIso: string,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('backupNudgeDismissedDate', todayIso, database);
}

export async function getOnboardingDone(database: HisaabDB = db): Promise<boolean> {
  return getSetting<boolean>('onboardingDone', false, database);
}

export async function setOnboardingDone(
  done: boolean,
  database: HisaabDB = db,
): Promise<void> {
  await setSetting('onboardingDone', done, database);
}
