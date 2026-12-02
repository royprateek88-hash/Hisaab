import { BarChart3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AmountText } from '../../components/AmountText';
import { ChangeBadge } from '../../components/ChangeBadge';
import { HalfGauge } from '../../components/HalfGauge';
import { ProgressBar } from '../../components/ProgressBar';
import { useActiveExpenses, useAllCategories, useVisibleCategories } from '../../db/hooks';
import { evaluateBudget } from '../../lib/budgets';
import { toLocalISODate } from '../../lib/dates';
import { computeInsightsSummary } from '../../lib/insights';
import { formatINR } from '../../lib/money';

export function InsightsPage() {
  const { t } = useTranslation();
  const expenses = useActiveExpenses();
  const allCategories = useAllCategories();
  const visibleCategories = useVisibleCategories();
  const todayIso = toLocalISODate();

  const summary = computeInsightsSummary(expenses, allCategories, todayIso);

  function getCategoryLabel(categoryId: string): string {
    if (categoryId === 'uncategorized') return t('home.uncategorized');
    const found = allCategories.find((c) => c.id === categoryId);
    if (!found) return t('categories.other');
    return found.customName ?? (found.nameKey ? t(found.nameKey) : t('categories.other'));
  }

  const budgetedCategories = visibleCategories.filter(
    (c) => c.monthlyBudgetPaise && c.monthlyBudgetPaise > 0,
  );

  const sliceAmountMap = new Map(summary.categorySlices.map((s) => [s.categoryId, s.amountPaise]));

  if (summary.thisMonthTotalPaise === 0 && summary.lastMonthTotalPaise === 0) {
    return (
      <div className="animate-page-enter space-y-5">
        <h1 className="text-title font-semibold text-ink">{t('insights.title')}</h1>
        <div className="flex flex-col items-center justify-center gap-3 rounded-card bg-surface px-6 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-pill bg-lime text-on-accent">
            <BarChart3 className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="text-heading font-semibold text-ink">{t('insights.emptyTitle')}</h2>
          <p className="text-body text-muted">{t('insights.emptyBody')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-page-enter space-y-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-title font-semibold text-ink">{t('insights.title')}</h1>
        {summary.monthChangePercent !== null && (
          <ChangeBadge
            tone={summary.monthChangePercent <= 0 ? 'green' : 'ink'}
            label={t('insights.changeVsLastMonth', {
              sign: summary.monthChangePercent > 0 ? '+' : '',
              percent: summary.monthChangePercent,
            })}
          />
        )}
      </header>

      <section className="space-y-5 rounded-card bg-surface p-5">
        <HalfGauge
          totalPaise={summary.thisMonthTotalPaise}
          label={t('insights.totalSpent')}
          slices={summary.categorySlices.map((s) => ({
            id: s.categoryId,
            color: s.color,
            amountPaise: s.amountPaise,
          }))}
        />

        <div className="space-y-2 pt-2">
          <h2 className="text-heading font-semibold text-ink">{t('insights.categoryBreakdown')}</h2>
          <ul className="space-y-2">
            {summary.categorySlices.map((slice) => (
              <li
                key={slice.categoryId}
                className="flex items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-3 w-3 shrink-0 rounded-pill"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-body text-ink">
                    {getCategoryLabel(slice.categoryId)}
                  </span>
                </div>
                <AmountText paise={slice.amountPaise} size="body" className="shrink-0 text-ink" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {(summary.biggestCategoryChange || summary.biggestThisWeek) && (
        <section className="space-y-2 rounded-card bg-lime p-5 text-on-accent">
          {summary.biggestCategoryChange && (
            <p className="text-body font-medium">
              {t(
                summary.biggestCategoryChange.deltaPaise > 0
                  ? 'insights.spentMore'
                  : 'insights.spentLess',
                {
                  amount: formatINR(Math.abs(summary.biggestCategoryChange.deltaPaise)),
                  category: getCategoryLabel(summary.biggestCategoryChange.categoryId),
                },
              )}
            </p>
          )}
          {summary.biggestThisWeek && (
            <p className="text-body">
              {t('insights.biggestWeek', {
                category: getCategoryLabel(summary.biggestThisWeek.categoryId),
                amount: formatINR(summary.biggestThisWeek.amountPaise),
              })}
            </p>
          )}
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-heading font-semibold text-ink">{t('insights.budgetsHeading')}</h2>
          <Link
            to="/budgets"
            className="text-label font-medium text-ink underline underline-offset-4"
          >
            {t('insights.setBudgetsCta')}
          </Link>
        </div>

        {budgetedCategories.length === 0 ? (
          <Link
            to="/budgets"
            className="pressable flex min-h-[56px] items-center justify-center rounded-pill bg-ink-fill px-5 py-3 text-label font-medium text-white"
          >
            {t('insights.setBudgetsCta')}
          </Link>
        ) : (
          <ul className="space-y-3">
            {budgetedCategories.map((cat) => {
              const limit = cat.monthlyBudgetPaise!;
              const spent = sliceAmountMap.get(cat.id) ?? 0;
              const evaluation = evaluateBudget(spent, limit);
              const tone =
                evaluation.status === 'over'
                  ? 'danger'
                  : evaluation.status === 'near'
                    ? 'warning'
                    : 'green';
              const label = cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '');

              return (
                <li key={cat.id} className="space-y-2 rounded-card bg-surface p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-heading font-semibold text-ink">{label}</span>
                    <span className="text-caption text-muted">
                      {t('insights.ofLimit', { limit: formatINR(limit) })}
                    </span>
                  </div>
                  <ProgressBar value={evaluation.percent} tone={tone} label={label} />
                  <div className="flex items-center justify-between gap-2 text-caption">
                    <span className="font-medium text-ink">
                      {formatINR(spent)} ({evaluation.percent}%)
                    </span>
                    {evaluation.status === 'near' && (
                      <span className="font-semibold text-warning">{t('insights.nearLimit')}</span>
                    )}
                    {evaluation.status === 'over' && (
                      <span className="font-semibold text-danger">
                        {t('insights.overBy', { amount: formatINR(evaluation.overByPaise) })}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
