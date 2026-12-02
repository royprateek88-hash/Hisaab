import {
  addDays,
  addMonths,
  format,
  getDay,
  getDaysInMonth,
  parseISO,
  startOfMonth,
} from 'date-fns';
import type { RecurringRecord } from '../db/schema';

/**
 * Returns all due YYYY-MM-DD dates for `rule` up to `todayIso` that have not yet
 * been generated (strictly after `lastGeneratedDate`, on or after `startDate`,
 * and on or before `endDate` if present).
 */
export function getDueDatesForRule(rule: RecurringRecord, todayIso: string): string[] {
  if (!rule.active) return [];

  const effectiveEnd =
    rule.endDate && rule.endDate < todayIso ? rule.endDate : todayIso;
  if (effectiveEnd < rule.startDate) return [];

  const startFloor = rule.lastGeneratedDate
    ? format(addDays(parseISO(rule.lastGeneratedDate), 1), 'yyyy-MM-dd')
    : rule.startDate;
  const effectiveStart = startFloor > rule.startDate ? startFloor : rule.startDate;
  if (effectiveStart > effectiveEnd) return [];

  if (rule.frequency === 'daily') {
    const due: string[] = [];
    let cursor = parseISO(effectiveStart);
    const endDate = parseISO(effectiveEnd);
    while (cursor <= endDate) {
      due.push(format(cursor, 'yyyy-MM-dd'));
      cursor = addDays(cursor, 1);
    }
    return due;
  }

  if (rule.frequency === 'weekly') {
    const targetWeekday = rule.weekday ?? getDay(parseISO(rule.startDate));
    const due: string[] = [];
    let cursor = parseISO(effectiveStart);
    const endDate = parseISO(effectiveEnd);
    while (cursor <= endDate) {
      if (getDay(cursor) === targetWeekday) {
        due.push(format(cursor, 'yyyy-MM-dd'));
      }
      cursor = addDays(cursor, 1);
    }
    return due;
  }

  // Monthly: clamp dayOfMonth to the last day of each month (handles 28/29/30/31)
  const desiredDay = rule.dayOfMonth ?? parseISO(rule.startDate).getDate();
  const due: string[] = [];
  let monthCursor = startOfMonth(parseISO(effectiveStart));
  const endMonth = startOfMonth(parseISO(effectiveEnd));

  while (monthCursor <= endMonth) {
    const daysInMonth = getDaysInMonth(monthCursor);
    const clampedDay = Math.min(desiredDay, daysInMonth);
    const candidateIso = format(
      new Date(monthCursor.getFullYear(), monthCursor.getMonth(), clampedDay),
      'yyyy-MM-dd',
    );
    if (candidateIso >= effectiveStart && candidateIso <= effectiveEnd) {
      due.push(candidateIso);
    }
    monthCursor = addMonths(monthCursor, 1);
  }

  return due;
}
