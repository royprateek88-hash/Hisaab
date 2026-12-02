import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { RoundIconButton } from '../../components/RoundIconButton';
import { Sheet } from '../../components/Sheet';
import { useUdhaarRecords } from '../../db/hooks';
import {
  createUdhaarRecord,
  deleteUdhaarRecord,
  recordUdhaarSettlement,
} from '../../db/repositories';
import type { UdhaarDirection, UdhaarRecord } from '../../db/schema';
import { toLocalISODate } from '../../lib/dates';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../lib/money';
import { navigateBackOrFallback } from '../../lib/navigation';
import { computeUdhaarTotals, getUdhaarRemainingPaise } from '../../lib/udhaar';

type UdhaarTab = 'active' | 'history';

export function UdhaarPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showSnackbar } = useAppFeedback();
  const records = useUdhaarRecords();

  const [tab, setTab] = useState<UdhaarTab>('active');
  const [addOpen, setAddOpen] = useState(false);
  const [person, setPerson] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [direction, setDirection] = useState<UdhaarDirection>('lent');
  const [date, setDate] = useState(() => toLocalISODate());
  const [remindOn, setRemindOn] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<'person' | 'amount' | null>(null);

  const [settling, setSettling] = useState<UdhaarRecord | null>(null);
  const [settleInput, setSettleInput] = useState('');
  const [settleError, setSettleError] = useState(false);

  const todayIso = toLocalISODate();
  const totals = useMemo(() => computeUdhaarTotals(records), [records]);
  const activeRecords = useMemo(() => records.filter((r) => !r.settledAt), [records]);
  const settledRecords = useMemo(() => records.filter((r) => Boolean(r.settledAt)), [records]);

  function openAdd() {
    setPerson('');
    setAmountInput('');
    setDirection('lent');
    setDate(todayIso);
    setRemindOn('');
    setNote('');
    setFormError(null);
    setAddOpen(true);
  }

  async function handleSaveNew() {
    if (!person.trim()) {
      setFormError('person');
      return;
    }
    const parsed = Number(amountInput.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFormError('amount');
      return;
    }

    await createUdhaarRecord({
      person,
      amountPaise: rupeesToPaise(parsed),
      direction,
      date,
      remindOn: remindOn || undefined,
      note,
    });
    setAddOpen(false);
    showSnackbar({ message: t('udhaar.saved') });
  }

  function openSettle(rec: UdhaarRecord) {
    const remaining = getUdhaarRemainingPaise(rec);
    setSettling(rec);
    setSettleInput(String(paiseToRupees(remaining)));
    setSettleError(false);
  }

  async function handlePartialSettle() {
    if (!settling) return;
    const parsed = Number(settleInput.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setSettleError(true);
      return;
    }
    const paise = rupeesToPaise(parsed);
    await recordUdhaarSettlement(settling.id, paise, todayIso);
    setSettling(null);
    showSnackbar({ message: t('udhaar.settledMsg', { amount: formatINR(paise) }) });
  }

  async function handleFullSettle(rec: UdhaarRecord) {
    const remaining = getUdhaarRemainingPaise(rec);
    await recordUdhaarSettlement(rec.id, remaining, todayIso);
    showSnackbar({ message: t('udhaar.settledMsg', { amount: formatINR(remaining) }) });
  }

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
        <h1 className="text-title font-semibold text-ink">{t('udhaar.title')}</h1>
      </header>

      <section className="rounded-card bg-green p-5 text-on-accent">
        <p className="text-body font-semibold">
          {t('udhaar.summary', {
            lent: formatINR(totals.othersOweYouPaise),
            borrowed: formatINR(totals.youOwePaise),
          })}
        </p>
      </section>

      <Button variant="lime" onClick={openAdd}>
        {t('udhaar.addEntry')}
      </Button>

      <div className="grid grid-cols-2 rounded-pill bg-surface p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'active'}
          onClick={() => setTab('active')}
          className={`min-h-[44px] rounded-pill px-4 text-label font-medium ${
            tab === 'active' ? 'bg-ink-fill text-white' : 'text-ink'
          }`}
        >
          {t('udhaar.activeTab')} ({activeRecords.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          onClick={() => setTab('history')}
          className={`min-h-[44px] rounded-pill px-4 text-label font-medium ${
            tab === 'history' ? 'bg-ink-fill text-white' : 'text-ink'
          }`}
        >
          {t('udhaar.historyTab')} ({settledRecords.length})
        </button>
      </div>

      {tab === 'active' ? (
        activeRecords.length === 0 ? (
          <p className="rounded-card bg-surface p-5 text-body text-muted">
            {t('udhaar.emptyActive')}
          </p>
        ) : (
          <ul className="space-y-3">
            {activeRecords.map((rec) => {
              const remaining = getUdhaarRemainingPaise(rec);
              const isLent = rec.direction === 'lent';
              return (
                <li key={rec.id} className="space-y-3 rounded-card bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-heading font-semibold text-ink">{rec.person}</span>
                        <span
                          className={`rounded-pill px-2.5 py-0.5 text-caption font-medium ${
                            isLent ? 'bg-green text-on-accent' : 'bg-ink-fill text-white'
                          }`}
                        >
                          {isLent ? t('udhaar.lentShort') : t('udhaar.borrowedShort')}
                        </span>
                      </div>
                      <div className="text-caption text-muted">
                        {rec.date}
                        {rec.note ? ` · ${rec.note}` : ''}
                      </div>
                      {rec.remindOn && (
                        <div className="text-caption font-medium text-ink">
                          {t('udhaar.remindOnTag', { date: rec.remindOn })}
                        </div>
                      )}
                      {rec.settlements.length > 0 && (
                        <div className="text-caption text-muted">
                          {t('udhaar.originalAmount', { amount: formatINR(rec.amountPaise) })}
                        </div>
                      )}
                    </div>

                    <AmountText paise={remaining} size="title" className="shrink-0 text-ink" />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openSettle(rec)}
                      className="pressable min-h-[48px] flex-1 rounded-pill bg-canvas px-4 text-caption font-medium text-ink"
                    >
                      {t('udhaar.partialSettle')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleFullSettle(rec)}
                      className="pressable inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-pill bg-ink-fill px-4 text-caption font-medium text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t('udhaar.markSettled')}</span>
                    </button>
                    <RoundIconButton
                      tone="surface"
                      icon={<Trash2 className="h-4 w-4 text-danger" />}
                      label={t('actions.delete')}
                      onClick={async () => {
                        await deleteUdhaarRecord(rec.id);
                        showSnackbar({ message: t('udhaar.deleted') });
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : settledRecords.length === 0 ? (
        <p className="rounded-card bg-surface p-5 text-body text-muted">
          {t('udhaar.emptyHistory')}
        </p>
      ) : (
        <ul className="space-y-3">
          {settledRecords.map((rec) => (
            <li
              key={rec.id}
              className="flex items-center justify-between gap-3 rounded-card bg-surface p-4"
            >
              <div className="min-w-0">
                <div className="text-body font-semibold text-ink">{rec.person}</div>
                <div className="text-caption text-muted">
                  {rec.direction === 'lent' ? t('udhaar.lentShort') : t('udhaar.borrowedShort')} ·{' '}
                  {t('udhaar.settledOn', { date: rec.settledAt?.slice(0, 10) ?? rec.date })}
                </div>
              </div>
              <AmountText paise={rec.amountPaise} size="body" className="shrink-0 text-success-text" />
            </li>
          ))}
        </ul>
      )}

      <Sheet open={addOpen} title={t('udhaar.addEntry')} onClose={() => setAddOpen(false)}>
        <div className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="udhaar-person" className="block text-caption font-medium text-muted">
              {t('udhaar.personLabel')}
            </label>
            <input
              id="udhaar-person"
              type="text"
              value={person}
              onChange={(e) => {
                setFormError(null);
                setPerson(e.target.value);
              }}
              placeholder={t('udhaar.personPlaceholder')}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
            {formError === 'person' && (
              <p className="text-caption font-medium text-danger" role="alert">
                {t('udhaar.personRequired')}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="udhaar-amount" className="block text-caption font-medium text-muted">
              {t('cash.amountLabel')}
            </label>
            <input
              id="udhaar-amount"
              type="number"
              inputMode="decimal"
              min="1"
              step="0.01"
              value={amountInput}
              onChange={(e) => {
                setFormError(null);
                setAmountInput(e.target.value);
              }}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
            {formError === 'amount' && (
              <p className="text-caption font-medium text-danger" role="alert">
                {t('add.enterAmountError')}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <span className="block text-caption font-medium text-muted">
              {t('udhaar.directionLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['lent', 'borrowed'] as const).map((dir) => {
                const active = direction === dir;
                return (
                  <button
                    key={dir}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDirection(dir)}
                    className={`pressable min-h-[48px] rounded-pill border-2 px-3 py-2 text-caption font-medium ${
                      active ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-surface text-ink'
                    }`}
                  >
                    {t(`udhaar.${dir}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="udhaar-date" className="block text-caption font-medium text-muted">
                {t('add.date')}
              </label>
              <input
                id="udhaar-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-3 text-body text-ink"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="udhaar-remind" className="block text-caption font-medium text-muted">
                {t('udhaar.remindOnLabel')}
              </label>
              <input
                id="udhaar-remind"
                type="date"
                value={remindOn}
                onChange={(e) => setRemindOn(e.target.value)}
                className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-3 text-body text-ink"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="udhaar-note" className="block text-caption font-medium text-muted">
              {t('add.note')}
            </label>
            <input
              id="udhaar-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
          </div>

          <Button variant="lime" onClick={() => void handleSaveNew()}>
            {t('actions.save')}
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={Boolean(settling)}
        title={settling ? t('udhaar.settleTitle', { person: settling.person }) : ''}
        onClose={() => setSettling(null)}
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="settle-amount" className="block text-caption font-medium text-muted">
              {t('udhaar.settleAmountLabel')}
            </label>
            <input
              id="settle-amount"
              type="number"
              inputMode="decimal"
              min="1"
              step="0.01"
              value={settleInput}
              onChange={(e) => {
                setSettleError(false);
                setSettleInput(e.target.value);
              }}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
            {settleError && (
              <p className="text-caption font-medium text-danger" role="alert">
                {t('add.enterAmountError')}
              </p>
            )}
          </div>
          <Button variant="lime" onClick={() => void handlePartialSettle()}>
            {t('actions.save')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
