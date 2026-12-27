/**
 * Events that take long, in the week and day views. A whole-day event, or one of
 * 24 hours or more, is a bar in a row above the hours, over all its days. A shorter
 * event stays between the hours, with a part on each day when it goes past midnight.
 */
import { addDays, isSameDay, startOfDay } from './dates.js';
import { DateRange } from './month-grid.js';
import type { NavigationKey } from './navigation.js';
import { nextListFocus } from './navigation.js';

export interface EventRange extends DateRange {
  allDay?: boolean;
}

const DAY = 24 * 60 * 60 * 1000;

/** True for an event that is shown above the hours: a whole day, or 24 hours or more. */
export function isLongEvent(event: EventRange): boolean {
  return !!event.allDay || new Date(event.end).getTime() - new Date(event.start).getTime() >= DAY;
}

/** The first and last day an event covers. One that ends at midnight does not cover the next day. */
export function eventDays(event: EventRange): { first: Date; last: Date } {
  const start = new Date(event.start);
  const end = new Date(event.end);
  return { first: startOfDay(start), last: startOfDay(end > start ? new Date(end.getTime() - 1) : start) };
}

/** A long event as a bar over the days shown. */
export interface LongEventBar<T> {
  item: T;
  /** The first day shown that it covers: 0 is the first column. */
  column: number;
  /** How many of the days shown it covers. */
  span: number;
  /** 0 is the top row. */
  row: number;
  /** It started before the days shown. */
  continuesBefore: boolean;
  /** It ends after the days shown. */
  continuesAfter: boolean;
}

/**
 * The long events of the days shown, as bars, in reading order. Each takes the first
 * row that is free on all its days; of those that start together, the longest is on top.
 */
export function layoutLongEvents<T extends EventRange>(items: readonly T[], days: readonly Date[]): LongEventBar<T>[] {
  if (!days.length) {
    return [];
  }
  const firstShown = startOfDay(days[0]);
  const lastShown = startOfDay(days[days.length - 1]);
  const bars = items
    .filter(isLongEvent)
    .map(item => ({ item, ...eventDays(item) }))
    .filter(({ first, last }) => first <= lastShown && last >= firstShown)
    .map(({ item, first, last }) => {
      const continuesBefore = first < firstShown;
      const continuesAfter = last > lastShown;
      const column = continuesBefore ? 0 : days.findIndex(day => isSameDay(day, first));
      const lastColumn = continuesAfter ? days.length - 1 : days.findIndex(day => isSameDay(day, last));
      return { item, column, span: lastColumn - column + 1, row: 0, continuesBefore, continuesAfter };
    })
    .sort((a, b) => a.column - b.column || b.span - a.span || new Date(a.item.start).getTime() - new Date(b.item.start).getTime());

  /** For each row, the first column that is free again. */
  const freeFrom: number[] = [];
  for (const bar of bars) {
    const row = freeFrom.findIndex(column => column <= bar.column);
    bar.row = row === -1 ? freeFrom.length : row;
    freeFrom[bar.row] = bar.column + bar.span;
  }
  return bars;
}

/** The part of an event that is on one day. */
export interface DaySegment<T> {
  item: T;
  start: Date;
  end: Date;
}

/** The events between the hours of a day, each cut to that day. Long events are not among them. */
export function daySegments<T extends EventRange>(items: readonly T[], day: Date): DaySegment<T>[] {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  return items
    .filter(item => !isLongEvent(item))
    .map(item => ({ item, start: new Date(item.start), end: new Date(item.end) }))
    .filter(({ start, end }) => start < dayEnd && (end > dayStart || start >= dayStart))
    .map(({ item, start, end }) => ({ item, start: start < dayStart ? dayStart : start, end: end > dayEnd ? dayEnd : end }));
}

/**
 * Where focus goes in the row of long events: Left and Up to the previous one, Right and
 * Down to the next, Home and End to the first and last. Returns `null` for any other key.
 */
export function nextBarFocus(index: number, count: number, key: NavigationKey): number | null {
  const same: Record<string, string> = { ArrowLeft: 'ArrowUp', ArrowRight: 'ArrowDown' };
  return nextListFocus(index, count, { ...key, key: same[key.key] ?? key.key });
}
