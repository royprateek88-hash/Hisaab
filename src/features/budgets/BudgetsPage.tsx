import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { Button } from '../../components/Button';
import { CategoryIcon } from '../../components/CategoryIcon';
import { useTotalMonthlyBudget, useVisibleCategories } from '../../db/hooks';
import { setCategoryBudget, setTotalMonthlyBudgetPaise } from '../../db/repositories';
import { paiseToRupees, rupeesToPaise } from '../../lib/money';

export function BudgetsPage() {
  const { t } = useTranslation();
  const { showSnackbar } = useAppFeedback();
  const categories = useVisibleCategories();
  const savedTotal = useTotalMonthlyBudget();

  const [totalInput, setTotalInput] = useState('');
  const [catInputs, setCatInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    setTotalInput(savedTotal && savedTotal > 0 ? String(paiseToRupees(savedTotal)) : '');
  }, [savedTotal]);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const cat of categories) {
      next[cat.id] =
        cat.monthlyBudgetPaise && cat.monthlyBudgetPaise > 0
          ? String(paiseToRupees(cat.monthlyBudgetPaise))
          : '';
    }
    setCatInputs(next);
  }, [categories]);

  async function handleSaveAll() {
    const trimmedTotal = totalInput.trim();
    const totalNum = trimmedTotal ? Number(trimmedTotal) : 0;
    await setTotalMonthlyBudgetPaise(
      Number.isFinite(totalNum) && totalNum > 0 ? rupeesToPaise(totalNum) : null,
    );

    for (const cat of categories) {
      const raw = (catInputs[cat.id] ?? '').trim();
      const num = raw ? Number(raw) : 0;
      await setCategoryBudget(
        cat.id,
        Number.isFinite(num) && num > 0 ? rupeesToPaise(num) : null,
      );
    }

    showSnackbar({ message: t('budgets.saved') });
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
        <h1 className="text-title font-semibold text-ink">{t('budgets.title')}</h1>
      </header>

      <section className="space-y-2 rounded-card bg-lime p-5 text-on-accent">
        <label htmlFor="total-budget" className="block text-label font-semibold">
          {t('budgets.totalLabel')}
        </label>
        <input
          id="total-budget"
          type="number"
          inputMode="decimal"
          min="0"
          step="1"
          value={totalInput}
          onChange={(e) => setTotalInput(e.target.value)}
          placeholder={t('budgets.limitPlaceholder')}
          className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
        />
        <p className="text-caption text-on-accent opacity-80">{t('budgets.totalHint')}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-heading font-semibold text-ink">{t('budgets.categoryHeading')}</h2>
        <ul className="space-y-2.5">
          {categories.map((cat) => {
            const label = cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '');
            return (
              <li
                key={cat.id}
                className="flex items-center justify-between gap-3 rounded-tile bg-surface p-3.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill text-on-accent"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  >
                    <CategoryIcon name={cat.icon} className="h-5 w-5" />
                  </span>
                  <label htmlFor={`budget-${cat.id}`} className="truncate text-body font-medium text-ink">
                    {label}
                  </label>
                </div>
                <input
                  id={`budget-${cat.id}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="1"
                  value={catInputs[cat.id] ?? ''}
                  onChange={(e) =>
                    setCatInputs((prev) => ({ ...prev, [cat.id]: e.target.value }))
                  }
                  placeholder={t('budgets.limitPlaceholder')}
                  className="min-h-[48px] w-32 shrink-0 rounded-input border border-line bg-canvas px-3 text-right text-body text-ink"
                />
              </li>
            );
          })}
        </ul>
      </section>

      <Button variant="lime" onClick={() => void handleSaveAll()}>
        {t('actions.save')}
      </Button>
    </div>
  );
}
