import { describe, expect, it } from 'vitest';
import {
  buildCalendarGrid,
  formatMonthYear,
  formatRelativeDay,
  shiftMonthKey,
  toLocalISODate,
  toMonthKey,
} from './dates';

describe('date helpers', () => {
  it('formats local ISO dates and month keys', () => {
    const sample = new Date(2026, 11, 2, 17, 30); // 2026-12-02
    expect(toLocalISODate(sample)).toBe('2026-12-02');
    expect(toMonthKey(sample)).toBe('2026-12');
    expect(toMonthKey('2026-12-02')).toBe('2026-12');
  });

  it('shifts month keys across year boundaries', () => {
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
  });

  it('formats month-year in en and hi', () => {
    expect(formatMonthYear('2026-12', 'en')).toBe('December 2026');
    expect(formatMonthYear('2026-12', 'hi')).toContain('2026');
  });

  it('formats relative day labels', () => {
    const labels = { today: 'Today', yesterday: 'Yesterday' };
    expect(formatRelativeDay('2026-12-02', '2026-12-02', 'en', labels)).toBe('Today');
    expect(formatRelativeDay('2026-12-01', '2026-12-02', 'en', labels)).toBe('Yesterday');
    expect(formatRelativeDay('2026-11-15', '2026-12-02', 'en', labels)).toBe('15 Nov');
  });

  it('builds a Sunday-first calendar grid for December 2026', () => {
    // 2026-12-01 is Tuesday (getDay === 2) -> 2 leading blanks + 31 days = 33 cells
    const grid = buildCalendarGrid('2026-12');
    expect(grid).toHaveLength(33);
    expect(grid[0]).toEqual({ isoDate: null, dayNumber: null });
    expect(grid[1]).toEqual({ isoDate: null, dayNumber: null });
    expect(grid[2]).toEqual({ isoDate: '2026-12-01', dayNumber: 1 });
    expect(grid[32]).toEqual({ isoDate: '2026-12-31', dayNumber: 31 });
  });
});
