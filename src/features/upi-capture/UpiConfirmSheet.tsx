import { useEffect, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { CategoryTile } from '../../components/CategoryTile';
import { Sheet } from '../../components/Sheet';
import { useVisibleCategories } from '../../db/hooks';
import {
  createExpense,
  getProcessedMessage,
  markMessageProcessed,
} from '../../db/repositories';
import { db, type ExpenseRecord, type ExpenseSource, type ProcessedMessageRecord } from '../../db/schema';
import { toLocalISODate } from '../../lib/dates';
import { formatINR } from '../../lib/money';
import type { ParsedBankMessage } from '../../lib/sms-parser';

export interface UpiCaptureCandidate {
  parsed: ParsedBankMessage;
  fingerprint: string;
  source: Extract<ExpenseSource, 'paste' | 'share' | 'ocr'>;
}

export interface UpiConfirmSheetProps {
  candidate: UpiCaptureCandidate | null;
  onClose: () => void;
  onSaved: (message: string) => void;
  onEditDetails: (prefill: {
    amountPaise: number;
    note?: string;
    date: string;
    categoryId?: string;
  }) => void;
  onOpenExisting: (expense: ExpenseRecord) => void;
}

export function UpiConfirmSheet({
  candidate,
  onClose,
  onSaved,
  onEditDetails,
  onOpenExisting,
}: UpiConfirmSheetProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const categories = useVisibleCategories();

  const [categoryId, setCategoryId] = useState<string>('cat-other');
  const [duplicateRecord, setDuplicateRecord] = useState<ProcessedMessageRecord | null>(null);
  const [existingExpense, setExistingExpense] = useState<ExpenseRecord | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!candidate) return;
    setCategoryId(categories[0]?.id ?? 'cat-other');
    setDuplicateRecord(null);
    setExistingExpense(null);
    setSaving(false);

    let active = true;
    void getProcessedMessage(candidate.fingerprint).then(async (found) => {
      if (!active || !found) return;
      setDuplicateRecord(found);
      if (found.expenseId) {
        const exp = await db.expenses.get(found.expenseId);
        if (active && exp && !exp.deletedAt) {
          setExistingExpense(exp);
        }
      }
    });
    return () => {
      active = false;
    };
  }, [candidate, categories]);

  if (!candidate) return null;

  const { parsed, fingerprint, source } = candidate;
  const effectiveDate = parsed.date ?? toLocalISODate();
  const noteText = parsed.payee ?? parsed.bank ?? '';

  function getCategoryName(id: string): string {
    const found = categories.find((c) => c.id === id);
    if (!found) return '';
    return found.customName ?? (found.nameKey ? t(found.nameKey) : '');
  }

  async function handleSave() {
    setSaving(true);
    try {
      const expense = await createExpense({
        amountPaise: parsed.amountPaise,
        categoryId,
        date: effectiveDate,
        note: noteText,
        paymentMode: 'upi',
        fingerprint,
        source,
        needsCategory: false,
      });
      await markMessageProcessed(fingerprint, { expenseId: expense.id, ignored: false });
      onSaved(
        t('add.savedWithCategory', {
          amount: formatINR(parsed.amountPaise),
          category: getCategoryName(categoryId),
        }),
      );
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleNotAnExpense() {
    setSaving(true);
    try {
      await markMessageProcessed(fingerprint, { ignored: true });
      onSaved(t('upi.ignoredSaved'));
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={Boolean(candidate)} title={t('upi.confirmTitle')} onClose={onClose}>
      <div className="space-y-5">
        {duplicateRecord && (
          <div className="space-y-2 rounded-card bg-surface p-4">
            <p className="text-body font-semibold text-ink">
              {duplicateRecord.ignored ? t('upi.duplicateIgnored') : t('upi.duplicateTitle')}
            </p>
            {existingExpense && (
              <Button
                variant="ink"
                onClick={() => {
                  onClose();
                  onOpenExisting(existingExpense);
                }}
              >
                {t('upi.viewEntry')}
              </Button>
            )}
          </div>
        )}

        <div className="rounded-card bg-lime p-5 text-on-accent">
          <AmountText paise={parsed.amountPaise} size="hero" />
          <div className="mt-1 text-body font-medium">
            {noteText || t('paymentModes.upi')}
          </div>
          <div className="text-caption text-on-accent opacity-80">
            {effectiveDate} · {t('paymentModes.upi')}
            {parsed.bank ? ` · ${parsed.bank}` : ''}
          </div>
        </div>

        <section className="space-y-2">
          <h3 className="text-label font-medium text-ink">{t('add.pickCategory')}</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {categories.map((cat) => {
              const label = cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '');
              return (
                <CategoryTile
                  key={cat.id}
                  name={label}
                  icon={cat.icon}
                  selected={categoryId === cat.id}
                  onClick={() => setCategoryId(cat.id)}
                />
              );
            })}
          </div>
        </section>

        <div className="space-y-2.5">
          <Button variant="lime" disabled={saving} onClick={() => void handleSave()}>
            {t('actions.save')}
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="surface" disabled={saving} onClick={() => void handleNotAnExpense()}>
              {t('upi.notAnExpense')}
            </Button>
            <Button
              variant="surface"
              disabled={saving}
              onClick={() => {
                onClose();
                onEditDetails({
                  amountPaise: parsed.amountPaise,
                  note: noteText,
                  date: effectiveDate,
                  categoryId,
                });
              }}
            >
              {t('upi.editDetails')}
            </Button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            navigate('/guide/upi');
          }}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 text-caption font-medium text-muted underline underline-offset-4"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          <span>{t('upi.howDoesThisWork')}</span>
        </button>
      </div>
    </Sheet>
  );
}
