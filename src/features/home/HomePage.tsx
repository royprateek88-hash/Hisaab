import { useEffect, useState } from 'react';
import { ClipboardPaste, HandCoins, Pencil, SkipForward, Sparkles, Wallet } from 'lucide-react';
import { subDays } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { useAppSettings } from '../../app/appSettingsContext';
import { AmountText } from '../../components/AmountText';
import { BillPhotoButton } from '../../components/BillPhotoButton';
import { Button } from '../../components/Button';
import { HeroCard } from '../../components/HeroCard';
import { InkCard } from '../../components/InkCard';
import { InstallHelperCard } from '../../components/InstallHelperCard';
import { PhotoViewerModal } from '../../components/PhotoViewerModal';
import { ProgressBar } from '../../components/ProgressBar';
import { QuickTile } from '../../components/QuickTile';
import { RoundIconButton } from '../../components/RoundIconButton';
import {
  useActiveExpenses,
  useAllCategories,
  useBackupNudgeDismissedDate,
  useCashMovements,
  useLastBackupAt,
  useTotalMonthlyBudget,
  useUdhaarRecords,
  useUpiSetupDismissed,
  useYesterdayNudgeDismissedDate,
} from '../../db/hooks';
import {
  dismissBackupNudge,
  dismissYesterdayNudge,
  restoreExpense,
  setUpiSetupDismissed,
  snoozeUdhaarReminder,
  softDeleteExpense,
} from '../../db/repositories';
import { isBackupDue } from '../../lib/backup';
import { evaluateBudget } from '../../lib/budgets';
import { calculateCashInHandPaise } from '../../lib/cash';
import { formatRelativeDay, toLocalISODate, toMonthKey } from '../../lib/dates';
import {
  filterExpenses,
  getNeedsCategoryExpenses,
  sortExpensesNewestFirst,
  sumExpensesPaise,
} from '../../lib/expenses';
import { formatINR } from '../../lib/money';
import { detectPlatform } from '../../lib/platform';
import {
  computeUdhaarTotals,
  getDueUdhaarReminders,
  getUdhaarRemainingPaise,
} from '../../lib/udhaar';

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { language } = useAppSettings();
  const { openAddExpense, openBankMessage, openEditExpense, showSnackbar } = useAppFeedback();
  const expenses = useActiveExpenses();
  const categories = useAllCategories();
  const cashMovements = useCashMovements();
  const totalBudgetPaise = useTotalMonthlyBudget();
  const udhaarRecords = useUdhaarRecords();
  const upiSetupDismissed = useUpiSetupDismissed();
  const lastBackupAt = useLastBackupAt();
  const backupNudgeDismissedDate = useBackupNudgeDismissedDate();
  const nudgeDismissedDate = useYesterdayNudgeDismissedDate();
  const [viewingPhotoId, setViewingPhotoId] = useState<string | null>(null);
  const [highlightPaste, setHighlightPaste] = useState(() => detectPlatform() === 'ios');

  useEffect(() => {
    if (!highlightPaste) return;
    const timer = window.setTimeout(() => setHighlightPaste(false), 3000);
    return () => window.clearTimeout(timer);
  }, [highlightPaste]);

  const todayIso = toLocalISODate();
  const yesterdayIso = toLocalISODate(subDays(new Date(), 1));
  const currentMonth = toMonthKey(todayIso);

  const monthTotalPaise = sumExpensesPaise(
    filterExpenses(expenses, { monthKey: currentMonth }),
  );
  const todayTotalPaise = sumExpensesPaise(
    filterExpenses(expenses, { date: todayIso }),
  );
  const yesterdayEntries = filterExpenses(expenses, { date: yesterdayIso });
  const showYesterdayNudge =
    yesterdayEntries.length === 0 && nudgeDismissedDate !== todayIso;
  const showBackupNudge =
    isBackupDue(lastBackupAt, todayIso, expenses.length) &&
    backupNudgeDismissedDate !== todayIso;

  const cashBalancePaise = calculateCashInHandPaise(cashMovements, expenses);
  const udhaarTotals = computeUdhaarTotals(udhaarRecords);
  const dueUdhaarReminders = getDueUdhaarReminders(udhaarRecords, todayIso);
  const needsCategory = getNeedsCategoryExpenses(expenses);
  const recentFive = sortExpensesNewestFirst(expenses).slice(0, 5);

  const budgetEval =
    totalBudgetPaise && totalBudgetPaise > 0
      ? evaluateBudget(monthTotalPaise, totalBudgetPaise)
      : null;

  function getCategoryInfo(categoryId?: string): { label: string; color: string } {
    const found = categories.find((cat) => cat.id === categoryId);
    if (!found) {
      return { label: t('home.uncategorized'), color: '#A8A8A8' };
    }
    return {
      label: found.customName ?? (found.nameKey ? t(found.nameKey) : t('home.uncategorized')),
      color: found.color,
    };
  }

  async function handleSkipRecurring(id: string, amountPaise: number) {
    await softDeleteExpense(id);
    showSnackbar({
      message: t('home.skipped', { amount: formatINR(amountPaise) }),
      onUndo: () => {
        void restoreExpense(id);
      },
    });
  }

  return (
    <div className="animate-page-enter space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-title font-semibold text-ink">{t('appName')}</h1>
      </header>

      <HeroCard className="space-y-3">
        <AmountText paise={todayTotalPaise} size="hero" />
        <p className="text-body font-medium text-on-accent">{t('home.todaySpentLabel')}</p>

        {budgetEval && totalBudgetPaise ? (
          <div className="space-y-2 border-t border-on-accent/15 pt-3">
            <div className="flex items-baseline justify-between gap-2 text-caption text-on-accent">
              <span className="font-medium">
                {t('home.monthLabel')}: <AmountText paise={monthTotalPaise} size="body" />
              </span>
              <span className="font-semibold">
                {budgetEval.percent}% · {t('home.budgetUsedLabel')}
              </span>
            </div>
            <ProgressBar
              value={budgetEval.percent}
              tone={
                budgetEval.status === 'over'
                  ? 'danger'
                  : budgetEval.status === 'near'
                    ? 'warning'
                    : 'ink'
              }
              label={t('home.budgetUsedLabel')}
            />
            <p className="text-caption text-on-accent opacity-80">
              {t('home.budgetSpentOf', {
                spent: formatINR(monthTotalPaise),
                limit: formatINR(totalBudgetPaise),
              })}
            </p>
          </div>
        ) : (
          <p className="text-caption text-on-accent opacity-80">
            {t('home.monthLabel')}: <AmountText paise={monthTotalPaise} size="body" />
          </p>
        )}
      </HeroCard>

      <Button
        variant="surface"
        onClick={openBankMessage}
        className={highlightPaste ? 'ring-2 ring-ink ring-offset-2' : ''}
      >
        <ClipboardPaste className="h-5 w-5" aria-hidden="true" />
        <span>{t('home.addFromBankMsg')}</span>
      </Button>

      {!upiSetupDismissed && (
        <section className="space-y-3 rounded-card bg-surface p-4">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <p className="text-body font-medium text-ink">{t('home.upiSetupTitle')}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                void setUpiSetupDismissed(true);
                navigate('/guide/upi');
              }}
              className="pressable min-h-[48px] rounded-pill bg-ink-fill px-3 py-2 text-caption font-medium text-white"
            >
              {t('home.upiSetupNow')}
            </button>
            <button
              type="button"
              onClick={() => void setUpiSetupDismissed(true)}
              className="pressable min-h-[48px] rounded-pill bg-canvas px-3 py-2 text-caption font-medium text-ink"
            >
              {t('home.upiSetupLater')}
            </button>
          </div>
        </section>
      )}

      <InstallHelperCard />

      {showBackupNudge && (
        <section className="space-y-3 rounded-card bg-surface p-4">
          <div className="space-y-1">
            <p className="text-body font-semibold text-ink">{t('home.backupNudgeTitle')}</p>
            <p className="text-caption text-muted">{t('home.backupNudgeBody')}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => navigate('/backup')}
              className="pressable min-h-[48px] rounded-pill bg-ink-fill px-3 py-2 text-caption font-medium text-white"
            >
              {t('home.backupNudgeNow')}
            </button>
            <button
              type="button"
              onClick={() => void dismissBackupNudge(todayIso)}
              className="pressable min-h-[48px] rounded-pill bg-canvas px-3 py-2 text-caption font-medium text-ink"
            >
              {t('home.backupNudgeLater')}
            </button>
          </div>
        </section>
      )}

      {showYesterdayNudge && (
        <section className="space-y-3 rounded-card bg-surface p-4">
          <p className="text-body font-medium text-ink">{t('home.yesterdayNudgeTitle')}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => openAddExpense(yesterdayIso)}
              className="pressable min-h-[48px] rounded-pill bg-ink-fill px-3 py-2 text-caption font-medium text-white"
            >
              {t('home.yesterdayNudgeAdd')}
            </button>
            <button
              type="button"
              onClick={() => void dismissYesterdayNudge(todayIso)}
              className="pressable min-h-[48px] rounded-pill bg-canvas px-3 py-2 text-caption font-medium text-ink"
            >
              {t('home.yesterdayNudgeDismiss')}
            </button>
          </div>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3">
        <QuickTile
          tone="green"
          icon={<HandCoins className="h-6 w-6" />}
          title={t('udhaar.title')}
          subtitle={t('udhaar.tileOthersOwe', {
            amount: formatINR(udhaarTotals.othersOweYouPaise),
          })}
          onClick={() => navigate('/udhaar')}
        />
        <QuickTile
          tone="ink"
          icon={<Wallet className="h-6 w-6" />}
          title={t('cash.title')}
          subtitle={`${t('cash.liveBalance')}: ${formatINR(cashBalancePaise)}`}
          onClick={() => navigate('/cash')}
        />
      </div>

      {dueUdhaarReminders.map((rem) => {
        const remaining = getUdhaarRemainingPaise(rem);
        return (
          <section key={rem.id} className="space-y-3 rounded-card bg-green p-4 text-on-accent">
            <div>
              <p className="text-caption font-semibold uppercase tracking-wide">
                {t('home.udhaarDueTitle')}
              </p>
              <p className="text-body font-medium">
                {t(
                  rem.direction === 'lent' ? 'home.udhaarDueLent' : 'home.udhaarDueBorrowed',
                  { person: rem.person, amount: formatINR(remaining) },
                )}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigate('/udhaar')}
                className="pressable min-h-[48px] rounded-pill bg-ink-fill px-3 py-2 text-caption font-medium text-white"
              >
                {t('home.udhaarDueOpen')}
              </button>
              <button
                type="button"
                onClick={() => void snoozeUdhaarReminder(rem.id)}
                className="pressable min-h-[48px] rounded-pill bg-canvas px-3 py-2 text-caption font-medium text-ink"
              >
                {t('home.udhaarDueDismiss')}
              </button>
            </div>
          </section>
        );
      })}

      {needsCategory.length > 0 && (
        <section className="space-y-3 rounded-card bg-surface p-5">
          <h2 className="text-heading font-semibold text-ink">
            {t('home.needsCategoryTitle')} ({needsCategory.length})
          </h2>
          <ul className="space-y-2">
            {needsCategory.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => openEditExpense(item)}
                  className="pressable flex min-h-[56px] w-full items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-left"
                >
                  <div className="min-w-0">
                    <div className="truncate text-body font-medium text-ink">
                      {item.note ?? t('home.uncategorized')}
                    </div>
                    <div className="text-caption text-muted">{t('home.needsCategoryTap')}</div>
                  </div>
                  <AmountText paise={item.amountPaise} size="body" className="shrink-0 text-ink" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {recentFive.length === 0 ? (
        <InkCard className="space-y-2">
          <h2 className="text-heading font-semibold text-white">{t('home.emptyTitle')}</h2>
          <p className="text-body text-muted-dark">{t('home.emptyBody')}</p>
        </InkCard>
      ) : (
        <InkCard className="space-y-4">
          <h2 className="text-heading font-semibold text-white">{t('home.recentTitle')}</h2>
          <ul className="divide-y divide-white/10">
            {recentFive.map((item, idx) => {
              const cat = getCategoryInfo(item.categoryId);
              const relativeDate = formatRelativeDay(item.date, todayIso, language, {
                today: t('dates.today'),
                yesterday: t('dates.yesterday'),
              });

              return (
                <li
                  key={item.id}
                  style={{ '--stagger-index': idx } as React.CSSProperties}
                  className="animate-stagger-item flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <AmountText paise={item.amountPaise} size="amount" className="text-white" />
                      {item.source === 'recurring' && (
                        <span className="rounded-pill bg-lime px-2.5 py-0.5 text-caption font-medium text-on-accent">
                          {t('home.autoAdded')}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-caption text-muted-dark">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-pill"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{cat.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t(`paymentModes.${item.paymentMode}`)}</span>
                      {item.note && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{item.note}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{relativeDate}</span>
                    </div>
                    <BillPhotoButton
                      photoId={item.photoId}
                      tone="dark"
                      onView={setViewingPhotoId}
                    />
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {item.source === 'recurring' && (
                      <RoundIconButton
                        tone="on-dark"
                        icon={<SkipForward className="h-5 w-5" />}
                        label={t('actions.skip')}
                        onClick={() => void handleSkipRecurring(item.id, item.amountPaise)}
                      />
                    )}
                    <RoundIconButton
                      tone="on-dark"
                      icon={<Pencil className="h-5 w-5" />}
                      label={t('actions.edit')}
                      onClick={() => openEditExpense(item)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </InkCard>
      )}

      <PhotoViewerModal photoId={viewingPhotoId} onClose={() => setViewingPhotoId(null)} />
    </div>
  );
}
