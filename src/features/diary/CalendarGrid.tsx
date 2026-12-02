import { useTranslation } from 'react-i18next';
import { buildCalendarGrid } from '../../lib/dates';

export interface CalendarGridProps {
  monthKey: string;
  todayIso: string;
  selectedDate: string;
  datesWithEntries: Set<string>;
  onSelectDate: (isoDate: string) => void;
}

export function CalendarGrid({
  monthKey,
  todayIso,
  selectedDate,
  datesWithEntries,
  onSelectDate,
}: CalendarGridProps) {
  const { t } = useTranslation();
  const weekdays = t('diary.weekdays', { returnObjects: true }) as string[];
  const cells = buildCalendarGrid(monthKey);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {weekdays.map((day) => (
          <div key={day} className="py-1 text-caption font-medium text-muted">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, index) => {
          if (!cell.isoDate || cell.dayNumber === null) {
            return <div key={`blank-${index}`} className="min-h-[44px]" aria-hidden="true" />;
          }

          const isoDate = cell.isoDate;
          const isSelected = isoDate === selectedDate;
          const isToday = isoDate === todayIso;
          const hasEntries = datesWithEntries.has(isoDate);

          const toneClass = isSelected
            ? 'bg-ink-fill text-white font-semibold'
            : hasEntries
              ? 'bg-lime text-on-accent font-semibold'
              : 'bg-surface text-ink';

          const ringClass = isToday && !isSelected ? 'ring-2 ring-ink ring-offset-1 ring-offset-canvas' : '';

          return (
            <button
              key={isoDate}
              type="button"
              onClick={() => onSelectDate(isoDate)}
              aria-label={isoDate}
              aria-pressed={isSelected}
              className={`pressable flex min-h-[44px] w-full items-center justify-center rounded-pill text-label ${toneClass} ${ringClass}`}
            >
              {cell.dayNumber}
            </button>
          );
        })}
      </div>
    </div>
  );
}
