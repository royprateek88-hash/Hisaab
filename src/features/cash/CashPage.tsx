import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { useAppSettings } from '../../app/appSettingsContext';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { InkCard } from '../../components/InkCard';
import { Sheet } from '../../components/Sheet';
import { useActiveExpenses, useCashMovements } from '../../db/hooks';
import {
  addCashMovement,
  adjustCashBalance,
  setOpeningCashBalance,
} from '../../db/repositories';
import { calculateCashInHandPaise } from '../../lib/cash';
import { formatRelativeDay, toLocalISODate } from '../../lib/dates';
import { rupeesToPaise } from '../../lib/money';
import { navigateBackOrFallback } from '../../lib/navigation';

type CashModalMode = 'opening' | 'added' | 'adjust' | null;

export function CashPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { language } = useAppSettings();
  const { showSnackbar } = useAppFeedback();
  const movements = useCashMovements();
  const expenses = useActiveExpenses();

  const [modalMode, setModalMode] = useState<CashModalMode>(null);
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [errorText, setErrorText] = useState(false);

  const todayIso = toLocalISODate();
  const liveBalancePaise = useMemo(
    () => calculateCashInHandPaise(movements, expenses),
    [movements, expenses],
  );

  const combinedHistory = useMemo(() => {
    const movItems = movements.map((m) => ({
      id: `m-${m.id}`,
      date: m.date,
      amountPaise: m.amountPaise,
      label:
        m.type === 'opening'
          ? t('cash.typeOpening')
          : m.type === 'added'
            ? t('cash.typeAdded')
            : t('cash.typeAdjustment'),
      note: m.note,
      isOutflow: m.amountPaise < 0,
    }));

    const cashExpItems = expenses
      .filter((e) => !e.deletedAt && e.paymentMode === 'cash')
      .map((e) => ({
        id: `e-${e.id}`,
        date: e.date,
        amountPaise: -e.amountPaise,
        label: t('cash.typeExpense'),
        note: e.note,
        isOutflow: true,
      }));

    return [...movItems, ...cashExpItems].sort((a, b) => b.date.localeCompare(a.date));
  }, [movements, expenses, t]);

  function openModal(mode: CashModalMode) {
    setModalMode(mode);
    setAmountInput('');
    setNoteInput('');
    setErrorText(false);
  }

  async function handleSubmit() {
    const parsed = Number(amountInput.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed < 0 || (modalMode === 'added' && parsed <= 0)) {
      setErrorText(true);
      return;
    }

    const paise = rupeesToPaise(parsed);
    if (modalMode === 'opening') {
      await setOpeningCashBalance(paise, todayIso);
      showSnackbar({ message: t('cash.savedOpening') });
    } else if (modalMode === 'added') {
      await addCashMovement({ type: 'added', amountPaise: paise, date: todayIso, note: noteInput });
      showSnackbar({ message: t('cash.savedAdded') });
    } else if (modalMode === 'adjust') {
      await adjustCashBalance(paise, liveBalancePaise, todayIso, noteInput);
      showSnackbar({ message: t('cash.savedAdjusted') });
    }
    setModalMode(null);
  }

  const modalTitle =
    modalMode === 'opening'
      ? t('cash.setOpening')
      : modalMode === 'added'
        ? t('cash.addCash')
        : t('cash.adjustBalance');

  return (
    <div className="animate-page-enter space-y-5">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigateBackOrFallback(navigate, '/')}
          className="pressable inline-flex min-h-[48px] items-center gap-2 rounded-pill bg-surface px-4 text-label font-medium text-ink"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{t('actions.back')}</span>
        </button>
        <h1 className="text-title font-semibold text-ink">{t('cash.title')}</h1>
      </header>

      <InkCard className="space-y-1">
        <p className="text-caption text-muted-dark">{t('cash.liveBalance')}</p>
        <AmountText paise={liveBalancePaise} size="hero" className="text-white" />
      </InkCard>

      <div className="space-y-2.5">
        <Button variant="lime" onClick={() => openModal('added')}>
          {t('cash.addCash')}
        </Button>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="surface" onClick={() => openModal('opening')}>
            {t('cash.setOpening')}
          </Button>
          <Button variant="surface" onClick={() => openModal('adjust')}>
            {t('cash.adjustBalance')}
          </Button>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-heading font-semibold text-ink">{t('cash.historyTitle')}</h2>
        {combinedHistory.length === 0 ? (
          <p className="rounded-card bg-surface p-5 text-body text-muted">{t('cash.emptyHistory')}</p>
        ) : (
          <ul className="space-y-2">
            {combinedHistory.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-tile bg-surface px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-body font-medium text-ink">{item.label}</div>
                  <div className="text-caption text-muted">
                    {formatRelativeDay(item.date, todayIso, language, {
                      today: t('dates.today'),
                      yesterday: t('dates.yesterday'),
                    })}
                    {item.note ? ` · ${item.note}` : ''}
                  </div>
                </div>
                <AmountText
                  paise={item.amountPaise}
                  size="body"
                  className={item.isOutflow ? 'shrink-0 text-danger' : 'shrink-0 text-success-text'}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Sheet open={modalMode !== null} title={modalTitle} onClose={() => setModalMode(null)}>
        <div className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="cash-amount" className="block text-caption font-medium text-muted">
              {modalMode === 'adjust' ? t('cash.actualBalanceLabel') : t('cash.amountLabel')}
            </label>
            <input
              id="cash-amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={amountInput}
              onChange={(event) => {
                setErrorText(false);
                setAmountInput(event.target.value);
              }}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
            {errorText && (
              <p className="text-caption font-medium text-danger" role="alert">
                {t('add.enterAmountError')}
              </p>
            )}
          </div>

          {modalMode !== 'opening' && (
            <div className="space-y-1">
              <label htmlFor="cash-note" className="block text-caption font-medium text-muted">
                {t('cash.noteLabel')}
              </label>
              <input
                id="cash-note"
                type="text"
                value={noteInput}
                onChange={(event) => setNoteInput(event.target.value)}
                placeholder={t('cash.notePlaceholder')}
                className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
              />
            </div>
          )}

          <Button variant="lime" onClick={() => void handleSubmit()}>
            {t('actions.save')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
