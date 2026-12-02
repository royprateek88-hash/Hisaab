import { useState } from 'react';
import { ArrowLeft, Pause, Pencil, Play, Trash2 } from 'lucide-react';
import { parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { CategoryIcon } from '../../components/CategoryIcon';
import { RoundIconButton } from '../../components/RoundIconButton';
import { Sheet } from '../../components/Sheet';
import { useAllCategories, useRecurringRules, useVisibleCategories } from '../../db/hooks';
import {
  createRecurringRule,
  deleteRecurringRule,
  updateRecurringRule,
} from '../../db/repositories';
import type { PaymentMode, RecurringFrequency, RecurringRecord } from '../../db/schema';
import { toLocalISODate } from '../../lib/dates';
import { paiseToRupees, rupeesToPaise } from '../../lib/money';

const FREQUENCIES: RecurringFrequency[] = ['daily', 'weekly', 'monthly'];
const MODES: PaymentMode[] = ['upi', 'cash', 'card', 'other'];

export function RecurringPage() {
  const { t } = useTranslation();
  const { showSnackbar } = useAppFeedback();
  const rules = useRecurringRules();
  const allCategories = useAllCategories();
  const visibleCategories = useVisibleCategories();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringRecord | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [categoryId, setCategoryId] = useState('cat-milk');
  const [frequency, setFrequency] = useState<RecurringFrequency>('daily');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash');
  const [note, setNote] = useState('');
  const [startDate, setStartDate] = useState(() => toLocalISODate());
  const [amountError, setAmountError] = useState(false);

  const todayIso = toLocalISODate();

  function getCategoryInfo(id: string) {
    const cat = allCategories.find((c) => c.id === id);
    return {
      label: cat ? (cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '')) : t('categories.other'),
      icon: cat?.icon ?? 'tag',
      color: cat?.color ?? '#CEF62E',
    };
  }

  function openNew() {
    setEditing(null);
    setAmountInput('');
    setCategoryId(visibleCategories[0]?.id ?? 'cat-milk');
    setFrequency('daily');
    setPaymentMode('cash');
    setNote('');
    setStartDate(todayIso);
    setAmountError(false);
    setSheetOpen(true);
  }

  function openEdit(rule: RecurringRecord) {
    setEditing(rule);
    setAmountInput(String(paiseToRupees(rule.amountPaise)));
    setCategoryId(rule.categoryId);
    setFrequency(rule.frequency);
    setPaymentMode(rule.paymentMode);
    setNote(rule.note ?? '');
    setStartDate(rule.startDate);
    setAmountError(false);
    setSheetOpen(true);
  }

  async function handleSave() {
    const parsed = Number(amountInput.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setAmountError(true);
      return;
    }

    const amountPaise = rupeesToPaise(parsed);
    const startParsed = parseISO(startDate);
    const weekday = startParsed.getDay();
    const dayOfMonth = startParsed.getDate();

    if (editing) {
      await updateRecurringRule(
        editing.id,
        { amountPaise, categoryId, frequency, paymentMode, note, startDate, weekday, dayOfMonth },
        todayIso,
      );
    } else {
      await createRecurringRule(
        { amountPaise, categoryId, frequency, paymentMode, note, startDate, weekday, dayOfMonth },
        todayIso,
      );
    }
    setSheetOpen(false);
    showSnackbar({ message: t('recurring.saved') });
  }

  return (
    <div className="animate-page-enter space-y-5">
      <header className="flex items-center gap-3">
        <Link
          to="/more"
          className="pressable inline-flex min-h-[48px] items-center gap-2 rounded-pill bg-surface px-4 text-label font-medium text-ink"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{t('actions.back')}</span>
        </Link>
        <h1 className="text-title font-semibold text-ink">{t('recurring.title')}</h1>
      </header>

      <Button variant="lime" onClick={openNew}>
        {t('recurring.addRule')}
      </Button>

      {rules.length === 0 ? (
        <p className="rounded-card bg-surface p-5 text-body text-muted">{t('recurring.empty')}</p>
      ) : (
        <ul className="space-y-3">
          {rules.map((rule) => {
            const cat = getCategoryInfo(rule.categoryId);
            return (
              <li
                key={rule.id}
                className={`space-y-3 rounded-card bg-surface p-4 ${!rule.active ? 'opacity-65' : ''}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-on-accent"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    >
                      <CategoryIcon name={cat.icon} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-body font-medium text-ink">
                        {rule.note || cat.label}
                      </div>
                      <div className="text-caption text-muted">
                        {t(`recurring.${rule.frequency}`)} · {t(`paymentModes.${rule.paymentMode}`)} ·{' '}
                        {rule.active ? t('recurring.active') : t('recurring.paused')}
                      </div>
                    </div>
                  </div>
                  <AmountText paise={rule.amountPaise} size="title" className="shrink-0 text-ink" />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <RoundIconButton
                    tone="surface"
                    icon={rule.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    label={rule.active ? t('recurring.pause') : t('recurring.resume')}
                    onClick={() =>
                      void updateRecurringRule(rule.id, { active: !rule.active }, todayIso)
                    }
                    className="w-full"
                  />
                  <RoundIconButton
                    tone="surface"
                    icon={<Pencil className="h-4 w-4" />}
                    label={t('actions.edit')}
                    onClick={() => openEdit(rule)}
                    className="w-full"
                  />
                  <RoundIconButton
                    tone="surface"
                    icon={<Trash2 className="h-4 w-4 text-danger" />}
                    label={t('actions.delete')}
                    onClick={async () => {
                      await deleteRecurringRule(rule.id);
                      showSnackbar({ message: t('recurring.deleted') });
                    }}
                    className="w-full"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet
        open={sheetOpen}
        title={editing ? t('recurring.editRule') : t('recurring.addRule')}
        onClose={() => setSheetOpen(false)}
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="rec-amount" className="block text-caption font-medium text-muted">
              {t('cash.amountLabel')}
            </label>
            <input
              id="rec-amount"
              type="number"
              inputMode="decimal"
              min="1"
              step="0.01"
              value={amountInput}
              onChange={(e) => {
                setAmountError(false);
                setAmountInput(e.target.value);
              }}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
            {amountError && (
              <p className="text-caption font-medium text-danger" role="alert">
                {t('add.enterAmountError')}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="rec-category" className="block text-caption font-medium text-muted">
              {t('add.pickCategory')}
            </label>
            <select
              id="rec-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-3 text-body text-ink"
            >
              {visibleCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '')}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <span className="block text-caption font-medium text-muted">
              {t('recurring.frequency')}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {FREQUENCIES.map((freq) => {
                const active = frequency === freq;
                return (
                  <button
                    key={freq}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFrequency(freq)}
                    className={`pressable min-h-[48px] rounded-pill border-2 px-2 text-caption font-medium ${
                      active ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-surface text-ink'
                    }`}
                  >
                    {t(`recurring.${freq}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <span className="block text-caption font-medium text-muted">
              {t('add.paymentMode')}
            </span>
            <div className="grid grid-cols-4 gap-2">
              {MODES.map((mode) => {
                const active = paymentMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPaymentMode(mode)}
                    className={`pressable min-h-[48px] rounded-pill border-2 px-2 text-caption font-medium ${
                      active ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-surface text-ink'
                    }`}
                  >
                    {t(`paymentModes.${mode}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="rec-note" className="block text-caption font-medium text-muted">
              {t('add.note')}
            </label>
            <input
              id="rec-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('add.notePlaceholder')}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="rec-start" className="block text-caption font-medium text-muted">
              {t('recurring.startDate')}
            </label>
            <input
              id="rec-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
          </div>

          <Button variant="lime" onClick={() => void handleSave()}>
            {t('actions.save')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
