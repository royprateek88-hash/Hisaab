import Dexie, { type Table } from 'dexie';

export type PaymentMode = 'cash' | 'upi' | 'card' | 'other';
export type ExpenseSource = 'manual' | 'voice' | 'paste' | 'share' | 'ocr' | 'recurring' | 'import';
export type RecurringFrequency = 'daily' | 'weekly' | 'monthly';
export type CashMovementType = 'opening' | 'added' | 'adjustment';
export type UdhaarDirection = 'lent' | 'borrowed';
export type TextSizeScale = '100' | '125' | '150';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface ExpenseRecord {
  id: string;
  amountPaise: number;
  categoryId?: string;
  date: string; // YYYY-MM-DD
  note?: string;
  paymentMode: PaymentMode;
  photoId?: string;
  source: ExpenseSource;
  fingerprint?: string;
  recurringId?: string;
  needsCategory: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface CategoryRecord {
  id: string;
  nameKey?: string;
  customName?: string;
  icon: string;
  color: string;
  order: number;
  hidden: boolean;
  monthlyBudgetPaise?: number;
}

export interface RecurringRecord {
  id: string;
  amountPaise: number;
  categoryId: string;
  paymentMode: PaymentMode;
  note?: string;
  frequency: RecurringFrequency;
  weekday?: number;
  dayOfMonth?: number;
  startDate: string;
  endDate?: string;
  lastGeneratedDate?: string;
  active: boolean;
}

export interface CashMovementRecord {
  id: string;
  amountPaise: number;
  type: CashMovementType;
  date: string;
  note?: string;
}

export interface UdhaarSettlement {
  amountPaise: number;
  date: string;
}

export interface UdhaarRecord {
  id: string;
  person: string;
  amountPaise: number;
  direction: UdhaarDirection;
  date: string;
  remindOn?: string;
  settlements: UdhaarSettlement[];
  settledAt?: string;
  note?: string;
}

export interface PhotoRecord {
  id: string;
  blob: Blob;
  width: number;
  height: number;
  createdAt: string;
}

export interface ProcessedMessageRecord {
  fingerprint: string;
  expenseId?: string;
  ignored: boolean;
  at: string;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export class HisaabDB extends Dexie {
  expenses!: Table<ExpenseRecord, string>;
  categories!: Table<CategoryRecord, string>;
  recurring!: Table<RecurringRecord, string>;
  cashMovements!: Table<CashMovementRecord, string>;
  udhaar!: Table<UdhaarRecord, string>;
  photos!: Table<PhotoRecord, string>;
  processedMessages!: Table<ProcessedMessageRecord, string>;
  settings!: Table<SettingRecord, string>;

  constructor(name = 'hisaab-db') {
    super(name);
    this.version(1).stores({
      expenses: 'id, date, categoryId, paymentMode, source, needsCategory, deletedAt, createdAt',
      categories: 'id, order, hidden',
      recurring: 'id, active, frequency',
      cashMovements: 'id, date, type',
      udhaar: 'id, person, direction, settledAt, remindOn',
      photos: 'id, createdAt',
      processedMessages: 'fingerprint, expenseId, at',
      settings: 'key',
    });
  }
}

export const db = new HisaabDB();
