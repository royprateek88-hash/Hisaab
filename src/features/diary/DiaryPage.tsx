import { useMemo, useState } from 'react';
import { BookOpenText, ChevronLeft, ChevronRight, Pencil, Search, SkipForward } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { useAppSettings } from '../../app/appSettingsContext';
import { AmountText } from '../../components/AmountText';
import { BillPhotoButton } from '../../components/BillPhotoButton';
import { PhotoViewerModal } from '../../components/PhotoViewerModal';
import { RoundIconButton } from '../../components/RoundIconButton';
import { useActiveExpenses, useAllCategories } from '../../db/hooks';
import { restoreExpense, softDeleteExpense } from '../../db/repositories';
import type { ExpenseRecord, PaymentMode } from '../../db/schema';
import {
  formatDayHeading,
  formatMonthYear,
  shiftMonthKey,
  toLocalISODate,
  toMonthKey,
} from '../../lib/dates';
import { filterExpenses, groupExpensesByDay, sumExpensesPaise } from '../../lib/expenses';
import { formatINR } from '../../lib/money';
import { CalendarGrid } from './CalendarGrid';

type DiaryViewMode = 'calendar' | 'list';

export function DiaryPage() {
  const { t } = useTranslation();
  const { language } = useAppSettings();
  const { openEditExpense, showSnackbar } = useAppFeedback();
  const expenses = useActiveExpenses();
  const categories = useAllCategories();
  const [viewingPhotoId, setViewingPhotoId] = useState<string | null>(null);

  const todayIso = toLocalISODate();
  const [monthKey, setMonthKey] = useState(() => toMonthKey(todayIso));
  const [selectedDate, setSelectedDate] = useState(() => todayIso);
  const [viewMode, setViewMode] = useState<DiaryViewMode>('calendar');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState<PaymentMode | 'all'>('all');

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

  const monthFiltered = useMemo(
    () =>
      filterExpenses(expenses, {
        monthKey,
        search,
        categoryId: categoryFilter,
        paymentMode: modeFilter,
        categoryNameLookup: (id) => getCategoryInfo(id).label,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expenses, monthKey, search, categoryFilter, modeFilter, categories, language],
  );

  const monthTotalPaise = sumExpensesPaise(monthFiltered);

  const datesWithEntries = useMemo(
    () => new Set(monthFiltered.map((item) => item.date)),
    [monthFiltered],
  );

  const selectedDayEntries = useMemo(
    () => monthFiltered.filter((item) => item.date === selectedDate),
    [monthFiltered, selectedDate],
  );
  const selectedDayTotalPaise = sumExpensesPaise(selectedDayEntries);

  const dayGroups = useMemo(() => groupExpensesByDay(monthFiltered), [monthFiltered]);

  function handleMonthChange(delta: number) {
    const nextMonth = shiftMonthKey(monthKey, delta);
    setMonthKey(nextMonth);
    setSelectedDate(nextMonth === toMonthKey(todayIso) ? todayIso : `${nextMonth}-01`);
  }

  function renderEntryRow(item: ExpenseRecord) {
    const cat = getCategoryInfo(item.categoryId);
    return (
      <li
        key={item.id}
        className="flex items-center justify-between gap-3 rounded-tile bg-surface px-4 py-3"
      >
        <button
          type="button"
          onClick={() => openEditExpense(item)}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <AmountText paise={item.amountPaise} size="title" className="text-ink" />
              {item.source === 'recurring' && (
                <span className="rounded-pill bg-lime px-2.5 py-0.5 text-caption font-medium text-ink">
                  {t('home.autoAdded')}
                </span>
              )}
            </div>
            <span className="text-caption font-medium text-muted">
              {t(`paymentModes.${item.paymentMode}`)}
            </span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-caption text-muted">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-pill"
              style={{ backgroundColor: cat.color }}
              aria-hidden="true"
            />
            <span>{cat.label}</span>
            {item.note && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{item.note}</span>
              </>
            )}
          </div>
          <BillPhotoButton photoId={item.photoId} tone="light" onView={setViewingPhotoId} />
        </button>
        <div className="flex shrink-0 items-center gap-1">
          {item.source === 'recurring' && (
            <RoundIconButton
              tone="surface"
              icon={<SkipForward className="h-5 w-5" />}
              label={t('actions.skip')}
              onClick={async () => {
                await softDeleteExpense(item.id);
                showSnackbar({
                  message: t('home.skipped', { amount: formatINR(item.amountPaise) }),
                  onUndo: () => {
                    void restoreExpense(item.id);
                  },
                });
              }}
            />
          )}
          <RoundIconButton
            tone="surface"
            icon={<Pencil className="h-5 w-5" />}
            label={t('actions.edit')}
            onClick={() => openEditExpense(item)}
          />
        </div>
      </li>
    );
  }

  return (
    <div className="animate-page-enter space-y-5">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-title font-semibold text-ink">{t('diary.title')}</h1>

        <div className="inline-flex rounded-pill bg-surface p-1" role="group" aria-label="Diary view">
          <button
            type="button"
            aria-pressed={viewMode === 'calendar'}
            onClick={() => setViewMode('calendar')}
            className={`min-h-[40px] rounded-pill px-4 text-caption font-medium ${
              viewMode === 'calendar' ? 'bg-ink-fill text-white' : 'text-ink'
            }`}
          >
            {t('diary.calendarView')}
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={`min-h-[40px] rounded-pill px-4 text-caption font-medium ${
              viewMode === 'list' ? 'bg-ink-fill text-white' : 'text-ink'
            }`}
          >
            {t('diary.listView')}
          </button>
        </div>
      </header>

      <section className="flex items-center justify-between gap-2 rounded-card bg-surface px-4 py-3">
        <RoundIconButton
          tone="surface"
          icon={<ChevronLeft className="h-5 w-5" />}
          label={t('dates.prevShort')}
          aria-label={t('dates.prevMonth')}
          onClick={() => handleMonthChange(-1)}
        />
        <div className="text-center">
          <div className="text-heading font-semibold text-ink">
            {formatMonthYear(monthKey, language)}
          </div>
          <div className="text-caption text-muted">
            {t('diary.monthTotal')}: <AmountText paise={monthTotalPaise} size="body" />
          </div>
        </div>
        <RoundIconButton
          tone="surface"
          icon={<ChevronRight className="h-5 w-5" />}
          label={t('dates.nextShort')}
          aria-label={t('dates.nextMonth')}
          onClick={() => handleMonthChange(1)}
        />
      </section>

      <section className="space-y-2.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('diary.searchPlaceholder')}
            aria-label={t('diary.searchPlaceholder')}
            className="min-h-[48px] w-full rounded-input bg-surface pl-11 pr-4 text-body text-ink placeholder:text-muted"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label={t('diary.allCategories')}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="min-h-[48px] w-full rounded-input bg-surface px-3 text-caption font-medium text-ink"
          >
            <option value="all">{t('diary.allCategories')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '')}
              </option>
            ))}
          </select>

          <select
            aria-label={t('diary.allModes')}
            value={modeFilter}
            onChange={(event) => setModeFilter(event.target.value as PaymentMode | 'all')}
            className="min-h-[48px] w-full rounded-input bg-surface px-3 text-caption font-medium text-ink"
          >
            <option value="all">{t('diary.allModes')}</option>
            <option value="upi">{t('paymentModes.upi')}</option>
            <option value="cash">{t('paymentModes.cash')}</option>
            <option value="card">{t('paymentModes.card')}</option>
            <option value="other">{t('paymentModes.other')}</option>
          </select>
        </div>
      </section>

      {viewMode === 'calendar' ? (
        <div className="space-y-5">
          <CalendarGrid
            monthKey={monthKey}
            todayIso={todayIso}
            selectedDate={selectedDate}
            datesWithEntries={datesWithEntries}
            onSelectDate={setSelectedDate}
          />

          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2">
              <h2 className="text-heading font-semibold text-ink">
                {formatDayHeading(selectedDate, language)}
              </h2>
              <div className="text-caption text-muted">
                {t('diary.dayTotal')}: <AmountText paise={selectedDayTotalPaise} size="body" />
              </div>
            </div>

            {selectedDayEntries.length === 0 ? (
              <p className="py-4 text-center text-body text-muted">{t('diary.noDayEntries')}</p>
            ) : (
              <ul className="space-y-2">{selectedDayEntries.map(renderEntryRow)}</ul>
            )}
          </section>
        </div>
      ) : dayGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-card bg-surface px-6 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-pill bg-lime text-on-accent">
            <BookOpenText className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="text-heading font-semibold text-ink">
            {expenses.length === 0 ? t('diary.emptyTitle') : t('diary.noMatches')}
          </h2>
          {expenses.length === 0 && (
            <p className="text-body text-muted">{t('diary.emptyBody')}</p>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {dayGroups.map((group) => (
            <section key={group.date} className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2 border-b border-line pb-1.5">
                <h2 className="text-heading font-semibold text-ink">
                  {formatDayHeading(group.date, language)}
                </h2>
                <AmountText paise={group.totalPaise} size="body" className="text-ink" />
              </div>
              <ul className="space-y-2">{group.entries.map(renderEntryRow)}</ul>
            </section>
          ))}
        </div>
      )}

      <PhotoViewerModal photoId={viewingPhotoId} onClose={() => setViewingPhotoId(null)} />
    </div>
  );
}
