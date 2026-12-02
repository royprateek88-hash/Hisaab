import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  parseISO,
  startOfMonth,
  subDays,
} from 'date-fns';
import { enIN, hi } from 'date-fns/locale';

/**
 * Returns local YYYY-MM-DD string for a Date (defaults to now).
 */
export function toLocalISODate(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

/**
 * Returns YYYY-MM prefix for a given Date or YYYY-MM-DD string.
 */
export function toMonthKey(dateOrIso: Date | string): string {
  if (typeof dateOrIso === 'string') {
    return dateOrIso.slice(0, 7);
  }
  return format(dateOrIso, 'yyyy-MM');
}

/**
 * Shifts a YYYY-MM month key by `delta` months (+1 or -1).
 */
export function shiftMonthKey(monthKey: string, delta: number): string {
  const base = parseISO(`${monthKey}-01`);
  return format(addMonths(base, delta), 'yyyy-MM');
}

/**
 * Formats YYYY-MM as "December 2026" (or localized Hindi month + year).
 */
export function formatMonthYear(monthKey: string, lang: 'en' | 'hi'): string {
  const date = parseISO(`${monthKey}-01`);
  return format(date, 'MMMM yyyy', { locale: lang === 'hi' ? hi : enIN });
}

/**
 * Formats YYYY-MM-DD as Today / Yesterday / "12 Aug" (localized).
 */
export function formatRelativeDay(
  isoDate: string,
  todayIso: string,
  lang: 'en' | 'hi',
  labels: { today: string; yesterday: string },
): string {
  if (isoDate === todayIso) return labels.today;
  const yesterdayIso = toLocalISODate(subDays(parseISO(todayIso), 1));
  if (isoDate === yesterdayIso) return labels.yesterday;
  return format(parseISO(isoDate), 'd MMM', { locale: lang === 'hi' ? hi : enIN });
}

/**
 * Formats YYYY-MM-DD as full readable day heading (e.g., "12 August 2026").
 */
export function formatDayHeading(isoDate: string, lang: 'en' | 'hi'): string {
  return format(parseISO(isoDate), 'd MMMM yyyy', { locale: lang === 'hi' ? hi : enIN });
}

export interface CalendarCell {
  isoDate: string | null;
  dayNumber: number | null;
}

/**
 * Builds a Sunday-first 7-column calendar grid for the given YYYY-MM month.
 */
export function buildCalendarGrid(monthKey: string): CalendarCell[] {
  const start = startOfMonth(parseISO(`${monthKey}-01`));
  const end = endOfMonth(start);
  const leadingBlanks = getDay(start); // 0 = Sunday
  const cells: CalendarCell[] = Array.from({ length: leadingBlanks }, () => ({
    isoDate: null,
    dayNumber: null,
  }));

  for (const day of eachDayOfInterval({ start, end })) {
    cells.push({
      isoDate: format(day, 'yyyy-MM-dd'),
      dayNumber: day.getDate(),
    });
  }

  return cells;
}
