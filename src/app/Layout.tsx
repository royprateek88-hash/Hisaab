import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Mic, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Snackbar } from '../components/Snackbar';
import type { ExpenseRecord } from '../db/schema';
import { ExpenseSheet } from '../features/add-expense/ExpenseSheet';
import { BankMessageSheet } from '../features/upi-capture/BankMessageSheet';
import {
  UpiConfirmSheet,
  type UpiCaptureCandidate,
} from '../features/upi-capture/UpiConfirmSheet';
import { computeMessageFingerprint } from '../lib/fingerprint';
import { extractTextFromScreenshot } from '../lib/ocr';
import { consumePendingSharedImage } from '../lib/shareStorage';
import { parseBankMessage } from '../lib/sms-parser';
import { isSpeechRecognitionSupported } from '../lib/speech';
import {
  AppFeedbackContext,
  type ExpensePrefill,
  type OpenAddExpenseOptions,
  type SnackbarPayload,
} from './appFeedbackContext';
import { BottomNav } from './BottomNav';

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [snackbar, setSnackbar] = useState<SnackbarPayload | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | undefined>(undefined);
  const [prefill, setPrefill] = useState<ExpensePrefill | undefined>(undefined);
  const [autoStartVoice, setAutoStartVoice] = useState(false);

  const [bankSheetOpen, setBankSheetOpen] = useState(false);
  const [upiCandidate, setUpiCandidate] = useState<UpiCaptureCandidate | null>(null);
  const [readingScreenshot, setReadingScreenshot] = useState(false);

  const showSnackbar = useCallback((payload: SnackbarPayload) => {
    setSnackbar(payload);
  }, []);

  const openAddExpense = useCallback(
    (date?: string, nextPrefill?: ExpensePrefill, options?: OpenAddExpenseOptions) => {
      setEditingExpense(null);
      setDefaultDate(date);
      setPrefill(nextPrefill);
      setAutoStartVoice(Boolean(options?.startVoice));
      setSheetOpen(true);
    },
    [],
  );

  const openEditExpense = useCallback((expense: ExpenseRecord) => {
    setEditingExpense(expense);
    setDefaultDate(undefined);
    setPrefill(undefined);
    setAutoStartVoice(false);
    setSheetOpen(true);
  }, []);

  const openBankMessage = useCallback(() => {
    setBankSheetOpen(true);
  }, []);

  const openUpiConfirm = useCallback((candidate: UpiCaptureCandidate) => {
    setUpiCandidate(candidate);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sharedText = [params.get('title'), params.get('text'), params.get('url')]
      .filter(Boolean)
      .join(' ')
      .trim();
    const sharedImageFlag = params.get('shared') === 'image';

    if (!sharedText && !sharedImageFlag) return;

    navigate(location.pathname, { replace: true });

    if (sharedText) {
      const parsed = parseBankMessage(sharedText);
      if (parsed && parsed.direction !== 'credit') {
        setUpiCandidate({
          parsed,
          fingerprint: computeMessageFingerprint(parsed, sharedText),
          source: 'share',
        });
      } else if (parsed?.direction === 'credit') {
        showSnackbar({ message: t('upi.creditNotice') });
      } else {
        showSnackbar({ message: t('upi.notRecognized') });
      }
      return;
    }

    if (sharedImageFlag) {
      setReadingScreenshot(true);
      void consumePendingSharedImage()
        .then(async (blob) => {
          if (!blob) return;
          const ocrText = await extractTextFromScreenshot(blob);
          const parsed = parseBankMessage(ocrText);
          if (parsed && parsed.direction !== 'credit') {
            setUpiCandidate({
              parsed,
              fingerprint: computeMessageFingerprint(parsed, ocrText),
              source: 'ocr',
            });
          } else {
            showSnackbar({ message: t('upi.ocrFailed') });
          }
        })
        .catch(() => {
          showSnackbar({ message: t('upi.ocrFailed') });
        })
        .finally(() => {
          setReadingScreenshot(false);
        });
    }
  }, [location.pathname, location.search, navigate, showSnackbar, t]);

  return (
    <AppFeedbackContext.Provider
      value={{
        showSnackbar,
        openAddExpense,
        openEditExpense,
        openBankMessage,
        openUpiConfirm,
      }}
    >
      <div
        className="mx-auto min-h-dvh w-full max-w-[480px] bg-canvas px-5 pt-5 text-ink"
        style={{
          paddingBottom:
            location.pathname === '/'
              ? 'calc(10.5rem + env(safe-area-inset-bottom))'
              : 'calc(7rem + env(safe-area-inset-bottom))',
        }}
      >
        {readingScreenshot && (
          <div
            role="status"
            className="mb-4 rounded-card bg-lime px-4 py-3 text-body font-medium text-on-accent"
          >
            {t('home.readingScreenshot')}
          </div>
        )}
        <main>{children}</main>
        {location.pathname === '/' && !sheetOpen && !bankSheetOpen && !upiCandidate && (
          <div
            className="pointer-events-none fixed inset-x-0 z-30 mx-auto flex max-w-[480px] items-center justify-end gap-2.5 px-5 print:hidden"
            style={{ bottom: 'calc(84px + env(safe-area-inset-bottom))' }}
          >
            <button
              type="button"
              onClick={() => openAddExpense()}
              className="pressable pointer-events-auto inline-flex min-h-[52px] items-center gap-2 rounded-pill bg-lime px-5 text-label font-semibold text-on-accent shadow-float"
            >
              <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t('actions.addExpense').replace(/^\+\s*/, '')}</span>
            </button>
            <button
              type="button"
              aria-label={t('add.voiceSpeak')}
              onClick={() => {
                if (!isSpeechRecognitionSupported()) {
                  showSnackbar({ message: t('add.voiceUnsupported') });
                  return;
                }
                openAddExpense(undefined, undefined, { startVoice: true });
              }}
              className="pressable pointer-events-auto flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-pill border border-line bg-white text-on-accent shadow-float"
            >
              <Mic className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
        <BottomNav />
        <ExpenseSheet
          open={sheetOpen}
          editingExpense={editingExpense}
          defaultDate={defaultDate}
          prefill={prefill}
          autoStartVoice={autoStartVoice}
          onClose={() => {
            setSheetOpen(false);
            setAutoStartVoice(false);
          }}
          onOpenBankMessage={() => {
            setSheetOpen(false);
            setBankSheetOpen(true);
          }}
          onFeedback={(message, onUndo) => showSnackbar({ message, onUndo })}
        />
        <BankMessageSheet
          open={bankSheetOpen}
          onClose={() => setBankSheetOpen(false)}
          onParsed={(candidate) => setUpiCandidate(candidate)}
        />
        <UpiConfirmSheet
          candidate={upiCandidate}
          onClose={() => setUpiCandidate(null)}
          onSaved={(message) => showSnackbar({ message })}
          onEditDetails={(nextPrefill) =>
            openAddExpense(nextPrefill.date, { ...nextPrefill, paymentMode: 'upi' })
          }
          onOpenExisting={(expense) => openEditExpense(expense)}
        />
        <Snackbar
          open={Boolean(snackbar)}
          message={snackbar?.message ?? ''}
          onUndo={snackbar?.onUndo}
          onClose={() => setSnackbar(null)}
        />
      </div>
    </AppFeedbackContext.Provider>
  );
}
