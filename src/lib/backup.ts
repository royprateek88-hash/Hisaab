import { differenceInDays, parseISO } from 'date-fns';
import {
  db,
  type CashMovementRecord,
  type CategoryRecord,
  type ExpenseRecord,
  type HisaabDB,
  type ProcessedMessageRecord,
  type RecurringRecord,
  type SettingRecord,
  type UdhaarRecord,
} from '../db/schema';

export interface SerializedPhotoRecord {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface HisaabBackupV1 {
  version: 1;
  exportedAt: string;
  data: {
    expenses: ExpenseRecord[];
    categories: CategoryRecord[];
    recurring: RecurringRecord[];
    cashMovements: CashMovementRecord[];
    udhaar: UdhaarRecord[];
    photos: SerializedPhotoRecord[];
    processedMessages: ProcessedMessageRecord[];
    settings: SettingRecord[];
  };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to serialize photo blob'));
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+);base64/);
  const mime = mimeMatch?.[1] ?? 'image/jpeg';
  const binary = atob(base64 ?? '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function buildBackupPayload(database: HisaabDB = db): Promise<HisaabBackupV1> {
  const [
    expenses,
    categories,
    recurring,
    cashMovements,
    udhaar,
    photos,
    processedMessages,
    settings,
  ] = await Promise.all([
    database.expenses.toArray(),
    database.categories.toArray(),
    database.recurring.toArray(),
    database.cashMovements.toArray(),
    database.udhaar.toArray(),
    database.photos.toArray(),
    database.processedMessages.toArray(),
    database.settings.toArray(),
  ]);

  const serializedPhotos: SerializedPhotoRecord[] = await Promise.all(
    photos.map(async (p) => ({
      id: p.id,
      dataUrl: await blobToDataUrl(p.blob),
      width: p.width,
      height: p.height,
      createdAt: p.createdAt,
    })),
  );

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      expenses,
      categories,
      recurring,
      cashMovements,
      udhaar,
      photos: serializedPhotos,
      processedMessages,
      settings,
    },
  };
}

export function validateBackupPayload(raw: unknown): HisaabBackupV1 {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup file');
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    throw new Error('Unsupported backup version');
  }
  const data = obj.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== 'object') {
    throw new Error('Missing backup data');
  }

  const requiredArrays = [
    'expenses',
    'categories',
    'recurring',
    'cashMovements',
    'udhaar',
    'processedMessages',
    'settings',
  ] as const;

  for (const key of requiredArrays) {
    if (!Array.isArray(data[key])) {
      throw new Error(`Invalid backup field: ${key}`);
    }
  }

  if (data.photos !== undefined && !Array.isArray(data.photos)) {
    throw new Error('Invalid backup field: photos');
  }

  return raw as HisaabBackupV1;
}

export async function restoreBackupPayload(
  payload: HisaabBackupV1,
  database: HisaabDB = db,
): Promise<void> {
  const photos = (payload.data.photos ?? []).map((p) => ({
    id: p.id,
    blob: dataUrlToBlob(p.dataUrl),
    width: p.width,
    height: p.height,
    createdAt: p.createdAt,
  }));

  await database.transaction(
    'rw',
    [
      database.expenses,
      database.categories,
      database.recurring,
      database.cashMovements,
      database.udhaar,
      database.photos,
      database.processedMessages,
      database.settings,
    ],
    async () => {
      await Promise.all([
        database.expenses.clear(),
        database.categories.clear(),
        database.recurring.clear(),
        database.cashMovements.clear(),
        database.udhaar.clear(),
        database.photos.clear(),
        database.processedMessages.clear(),
        database.settings.clear(),
      ]);

      await Promise.all([
        database.expenses.bulkAdd(payload.data.expenses),
        database.categories.bulkAdd(payload.data.categories),
        database.recurring.bulkAdd(payload.data.recurring),
        database.cashMovements.bulkAdd(payload.data.cashMovements),
        database.udhaar.bulkAdd(payload.data.udhaar),
        database.photos.bulkAdd(photos),
        database.processedMessages.bulkAdd(payload.data.processedMessages),
        database.settings.bulkAdd(payload.data.settings),
      ]);
    },
  );
}

export async function wipeDatabase(database: HisaabDB = db): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.expenses,
      database.categories,
      database.recurring,
      database.cashMovements,
      database.udhaar,
      database.photos,
      database.processedMessages,
      database.settings,
    ],
    async () => {
      await Promise.all([
        database.expenses.clear(),
        database.categories.clear(),
        database.recurring.clear(),
        database.cashMovements.clear(),
        database.udhaar.clear(),
        database.photos.clear(),
        database.processedMessages.clear(),
        database.settings.clear(),
      ]);
    },
  );
}

/**
 * Returns true if the user has ≥5 expenses and has not backed up in the last 30 days.
 */
export function isBackupDue(
  lastBackupAt: string | null,
  todayIso: string,
  expenseCount: number,
): boolean {
  if (expenseCount < 5) return false;
  if (!lastBackupAt) return true;
  const lastDate = parseISO(lastBackupAt.slice(0, 10));
  const today = parseISO(todayIso);
  return differenceInDays(today, lastDate) >= 30;
}
