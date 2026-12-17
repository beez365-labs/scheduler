import { describe, expect, it } from 'vitest';
import {
  addDays, addMonths, dateKey, daysInMonth, isSameDay, isSameMonth, parseDateKey,
  startOfDay, startOfWeek, weekdayColumn, weekdayNames,
} from './dates.js';

const d = parseDateKey;

describe('dates', () => {
  it('compares days and months by value', () => {
    expect(isSameDay(new Date(2026, 1, 10, 9), new Date(2026, 1, 10, 23, 59))).toBe(true);
    expect(isSameDay(new Date(2026, 1, 10), new Date(2026, 1, 11))).toBe(false);
    expect(isSameMonth(d('2026-02-01'), d('2026-02-28'))).toBe(true);
    expect(isSameMonth(d('2026-02-01'), d('2025-02-01'))).toBe(false);
  });

  it('starts the day at midnight without changing the input', () => {
    const input = new Date(2026, 1, 10, 15, 30);
    expect(startOfDay(input)).toEqual(new Date(2026, 1, 10));
    expect(input.getHours()).toBe(15);
  });

  it('counts the days in a month, including leap years', () => {
    expect(daysInMonth(d('2026-02-10'))).toBe(28);
    expect(daysInMonth(d('2024-02-10'))).toBe(29);
    expect(daysInMonth(d('2026-12-01'))).toBe(31);
  });

  it('adds days across months, years and daylight-saving changes', () => {
    expect(dateKey(addDays(d('2026-02-28'), 1))).toBe('2026-03-01');
    expect(dateKey(addDays(d('2026-01-01'), -1))).toBe('2025-12-31');
    // 5 April 2026 is the end of daylight saving in Melbourne and Sydney; 8 March in the US.
    expect(addDays(new Date(2026, 3, 4, 10), 1)).toEqual(new Date(2026, 3, 5, 10));
    expect(addDays(new Date(2026, 2, 7, 10), 1)).toEqual(new Date(2026, 2, 8, 10));
  });

  it('adds months, using the last day of a shorter month', () => {
    expect(dateKey(addMonths(d('2026-01-31'), 1))).toBe('2026-02-28');
    expect(dateKey(addMonths(d('2024-01-31'), 1))).toBe('2024-02-29');
    expect(dateKey(addMonths(d('2026-03-31'), -1))).toBe('2026-02-28');
    expect(dateKey(addMonths(d('2026-12-15'), 1))).toBe('2027-01-15');
    expect(dateKey(addMonths(d('2024-02-29'), 12))).toBe('2025-02-28');
  });

  it('finds the column and the start of the week for any first day of the week', () => {
    const wednesday = d('2026-02-11');
    expect(weekdayColumn(wednesday, 0)).toBe(3);
    expect(weekdayColumn(wednesday, 1)).toBe(2);
    expect(weekdayColumn(d('2026-02-15'), 1)).toBe(6); // Sunday is last when Monday is first
    expect(dateKey(startOfWeek(wednesday, 0))).toBe('2026-02-08');
    expect(dateKey(startOfWeek(wednesday, 1))).toBe('2026-02-09');
    expect(dateKey(startOfWeek(wednesday, 6))).toBe('2026-02-07');
  });

  it('round-trips date keys', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(parseDateKey('2026-01-05')).toEqual(new Date(2026, 0, 5));
    expect(() => parseDateKey('5 Jan 2026')).toThrow();
  });

  it('lists weekday names in column order and in the locale asked for', () => {
    expect(weekdayNames(0)).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(weekdayNames(1)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(weekdayNames(1, 'en-US', 'long')[0]).toBe('Monday');
    expect(weekdayNames(1, 'de-DE')[0]).toBe('Mo');
  });
});
