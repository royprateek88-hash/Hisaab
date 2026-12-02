import { createContext, useContext } from 'react';
import type { ExpenseRecord, PaymentMode } from '../db/schema';
import type { UpiCaptureCandidate } from '../features/upi-capture/UpiConfirmSheet';

export interface SnackbarPayload {
  message: string;
  onUndo?: () => void;
}

export interface ExpensePrefill {
  amountPaise?: number;
  note?: string;
  date?: string;
  categoryId?: string;
  paymentMode?: PaymentMode;
}

export interface AppFeedbackContextValue {
  showSnackbar: (payload: SnackbarPayload) => void;
  openAddExpense: (defaultDate?: string, prefill?: ExpensePrefill) => void;
  openEditExpense: (expense: ExpenseRecord) => void;
  openBankMessage: () => void;
  openUpiConfirm: (candidate: UpiCaptureCandidate) => void;
}

export const AppFeedbackContext = createContext<AppFeedbackContextValue | null>(null);

export function useAppFeedback(): AppFeedbackContextValue {
  const ctx = useContext(AppFeedbackContext);
  if (!ctx) {
    throw new Error('useAppFeedback must be used inside Layout');
  }
  return ctx;
}
