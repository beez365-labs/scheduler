import { addDays, daysInMonth, isSameDay, isSameMonth, startOfDay, startOfWeek, WeekStart } from './dates.js';

/** One day cell of the month view. */
export interface MonthGridDay {
  date: Date;
  /** False for the days of the previous and next month that fill the first and last week. */
  isCurrentMonth: boolean;
  isToday: boolean;
}

export interface MonthGridOptions {
  weekStart?: WeekStart;
  /** Used to mark today. Defaults to now; pass a date to make results repeatable. */
  today?: Date;
}

/**
 * The weeks shown for the month that contains `date`: from the start of the week
 * that holds the 1st to the end of the week that holds the last day.
 * Four to six weeks of seven days.
 */
export function buildMonthGrid(date: Date, options: MonthGridOptions = {}): MonthGridDay[][] {
  const weekStart = options.weekStart ?? 0;
  const today = options.today ?? new Date();
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const last = new Date(date.getFullYear(), date.getMonth(), daysInMonth(date));

  const weeks: MonthGridDay[][] = [];
  for (let weekStartDate = startOfWeek(first, weekStart); weekStartDate <= last; weekStartDate = addDays(weekStartDate, 7)) {
    const week: MonthGridDay[] = [];
    for (let i = 0; i < 7; i++) {
      const day = addDays(weekStartDate, i);
      week.push({ date: day, isCurrentMonth: isSameMonth(day, first), isToday: isSameDay(day, today) });
    }
    weeks.push(week);
  }
  return weeks;
}

/** Anything with a start and an end, such as a scheduler event. */
export interface DateRange {
  start: Date | string | number;
  end: Date | string | number;
}

/** The items that overlap the day, including items that start before it or end after it. */
export function itemsOnDay<T extends DateRange>(items: readonly T[], day: Date): T[] {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  return items.filter(item => {
    const start = new Date(item.start);
    const end = new Date(item.end);
    return start < dayEnd && end >= dayStart;
  });
}

/** The items of a period, by start time: what the list view shows. `end` is the moment after the period. */
export function itemsInPeriod<T extends DateRange>(items: readonly T[], period: { start: Date; end: Date }): T[] {
  return items
    .filter(item => new Date(item.start) < period.end && new Date(item.end) >= period.start)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}
