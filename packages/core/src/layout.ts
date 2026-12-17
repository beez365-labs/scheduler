import { isSameDay, startOfDay } from './dates.js';
import { DateRange } from './month-grid.js';
import { parseTime } from './timeline.js';

/** Minutes since midnight of a date, in local time. */
export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function slotBounds(day: Date, slotStartMinutes: number, slotMinutes: number): { start: Date; end: Date } {
  const start = startOfDay(day);
  start.setMinutes(slotStartMinutes);
  const end = new Date(start);
  end.setMinutes(end.getMinutes() + slotMinutes);
  return { start, end };
}

/** The items that overlap a time slot of a day. */
export function itemsInSlot<T extends DateRange>(items: readonly T[], day: Date, slotStartMinutes: number, slotMinutes: number): T[] {
  const { start, end } = slotBounds(day, slotStartMinutes, slotMinutes);
  return items.filter(item => new Date(item.start) < end && new Date(item.end) > start);
}

/** The items that start in a time slot of a day: the timeline draws each item once, in its first slot. */
export function itemsStartingInSlot<T extends DateRange>(items: readonly T[], day: Date, slotStartMinutes: number, slotMinutes: number): T[] {
  const { start, end } = slotBounds(day, slotStartMinutes, slotMinutes);
  return items.filter(item => {
    const itemStart = new Date(item.start);
    return itemStart >= start && itemStart < end && isSameDay(itemStart, day);
  });
}

export interface EventBoxOptions {
  /** Height of one slot in pixels. */
  slotHeight?: number;
  /** The smallest height an event is drawn with, in pixels. */
  minHeight?: number;
  /** Space left below an event, in pixels. */
  gap?: number;
}

/**
 * Where to draw an item in the slot it starts in: `top` is the offset from the
 * top of that slot and `height` covers its whole duration, in pixels.
 */
export function eventBox(
  item: DateRange,
  slotStartMinutes: number,
  slotMinutes: number,
  options: EventBoxOptions = {}
): { top: number; height: number } {
  const slotHeight = options.slotHeight ?? 60;
  const pixelsPerMinute = slotHeight / slotMinutes;
  const start = new Date(item.start);
  const durationMinutes = (new Date(item.end).getTime() - start.getTime()) / 60000;
  return {
    top: Math.max(0, (minutesOfDay(start) - slotStartMinutes) * pixelsPerMinute),
    height: Math.max(options.minHeight ?? 20, durationMinutes * pixelsPerMinute - (options.gap ?? 4)),
  };
}

export interface BusinessHours {
  /** `HH:mm` */
  start: string;
  /** `HH:mm` */
  end: string;
  /** Days of the week that have business hours: 0 is Sunday. Defaults to Monday to Friday. */
  days?: readonly number[];
}

/** True when a slot starts within business hours on a business day. */
export function isBusinessSlot(day: Date, slotStartMinutes: number, hours: BusinessHours): boolean {
  const days = hours.days ?? [1, 2, 3, 4, 5];
  if (!days.includes(day.getDay())) {
    return false;
  }
  const start = parseTime(hours.start);
  const end = parseTime(hours.end);
  return slotStartMinutes >= start.hours * 60 + start.minutes && slotStartMinutes < end.hours * 60 + end.minutes;
}

/** True when `now` falls in the slot. */
export function isCurrentSlot(day: Date, slotStartMinutes: number, slotMinutes: number, now: Date = new Date()): boolean {
  if (!isSameDay(day, now)) {
    return false;
  }
  const minutes = minutesOfDay(now);
  return minutes >= slotStartMinutes && minutes < slotStartMinutes + slotMinutes;
}

/** Rounds to the nearest step of minutes (30 by default): 14:14 to 14:00, 14:15 to 14:30, 14:45 to 15:00. */
export function roundToNearestMinutes(date: Date, step = 30): Date {
  const result = new Date(date);
  result.setSeconds(0, 0);
  const minutes = result.getMinutes();
  result.setMinutes(Math.round(minutes / step) * step);
  return result;
}

/** Where an item sits among the items it overlaps: column `column` of `columns`, counted from 0. */
export interface OverlapPlacement<T> {
  item: T;
  column: number;
  columns: number;
}

/**
 * Places items that overlap in time side by side, as calendars do. Items that
 * overlap, directly or through others, form a group; each item takes the first
 * column that is free at its start, and the whole group shares the width
 * equally. Items that touch end to start do not overlap. Pass one day's items.
 */
export function layoutOverlaps<T extends DateRange>(items: readonly T[]): OverlapPlacement<T>[] {
  const sorted = items
    .map(item => ({ item, start: new Date(item.start).getTime(), end: new Date(item.end).getTime() }))
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const placements: OverlapPlacement<T>[] = [];
  let group: OverlapPlacement<T>[] = [];
  let columnEnds: number[] = [];
  let groupEnd = -Infinity;

  const closeGroup = () => {
    for (const placement of group) {
      placement.columns = columnEnds.length;
    }
    placements.push(...group);
    group = [];
    columnEnds = [];
  };

  for (const { item, start, end } of sorted) {
    if (start >= groupEnd) {
      closeGroup();
    }
    let column = columnEnds.findIndex(columnEnd => columnEnd <= start);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(end);
    } else {
      columnEnds[column] = end;
    }
    group.push({ item, column, columns: 0 });
    groupEnd = Math.max(groupEnd, end);
  }
  closeGroup();
  return placements;
}
