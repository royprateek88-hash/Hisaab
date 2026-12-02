import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  getBackupNudgeDismissedDate,
  getLastBackupAt,
  getOnboardingDone,
  getPhoto,
  getTotalMonthlyBudgetPaise,
  getUpiSetupDismissed,
  getYesterdayNudgeDismissedDate,
  listActiveExpenses,
  listAllCategories,
  listCashMovements,
  listRecurringRules,
  listUdhaarRecords,
  listVisibleCategories,
} from './repositories';
import type {
  CashMovementRecord,
  CategoryRecord,
  ExpenseRecord,
  RecurringRecord,
  UdhaarRecord,
} from './schema';

export function useActiveExpenses(): ExpenseRecord[] {
  return useLiveQuery(() => listActiveExpenses(), [], []);
}

export function useVisibleCategories(): CategoryRecord[] {
  return useLiveQuery(() => listVisibleCategories(), [], []);
}

export function useAllCategories(): CategoryRecord[] {
  return useLiveQuery(() => listAllCategories(), [], []);
}

export function useCashMovements(): CashMovementRecord[] {
  return useLiveQuery(() => listCashMovements(), [], []);
}

export function useRecurringRules(): RecurringRecord[] {
  return useLiveQuery(() => listRecurringRules(), [], []);
}

export function useTotalMonthlyBudget(): number | null {
  return useLiveQuery(() => getTotalMonthlyBudgetPaise(), [], null);
}

export function useYesterdayNudgeDismissedDate(): string | null {
  return useLiveQuery(() => getYesterdayNudgeDismissedDate(), [], null);
}

export function useUdhaarRecords(): UdhaarRecord[] {
  return useLiveQuery(() => listUdhaarRecords(), [], []);
}

export function useUpiSetupDismissed(): boolean {
  return useLiveQuery(() => getUpiSetupDismissed(), [], true);
}

export function useLastBackupAt(): string | null {
  return useLiveQuery(() => getLastBackupAt(), [], null);
}

export function useBackupNudgeDismissedDate(): string | null {
  return useLiveQuery(() => getBackupNudgeDismissedDate(), [], null);
}

export function useOnboardingDone(): boolean | undefined {
  return useLiveQuery(() => getOnboardingDone(), [], undefined);
}

export function usePhotoUrl(photoId?: string): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!photoId) {
      setUrl(null);
      return;
    }

    let revoked = false;
    let objectUrl: string | null = null;

    void getPhoto(photoId).then((record) => {
      if (revoked || !record) return;
      objectUrl = URL.createObjectURL(record.blob);
      setUrl(objectUrl);
    });

    return () => {
      revoked = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);

  return url;
}
