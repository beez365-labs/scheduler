/**
 * Date helpers. All work in the local time zone and compare dates by value,
 * never by object identity. None of them change the dates passed in.
 */

/** Day of the week a week starts on: 0 is Sunday, 1 is Monday, and so on. */
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Midnight at the start of the same day. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** The number of days in the date's month. */
export function daysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** Adds whole days (negative to go back), keeping the time of day across daylight-saving changes. */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Adds whole months, keeping the day of the month where it exists and otherwise
 * using the last day: 31 January plus one month is 28 (or 29) February.
 * Returns the start of that day.
 */
export function addMonths(date: Date, months: number): Date {
  const first = new Date(date.getFullYear(), date.getMonth() + months, 1);
  return new Date(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), daysInMonth(first)));
}

/** The date's column in a week that starts on `weekStart`: 0 for the first day, 6 for the last. */
export function weekdayColumn(date: Date, weekStart: WeekStart = 0): number {
  return (date.getDay() - weekStart + 7) % 7;
}

/** The start of the week that contains the date. */
export function startOfWeek(date: Date, weekStart: WeekStart = 0): Date {
  return addDays(startOfDay(date), -weekdayColumn(date, weekStart));
}

/** A stable key for a day, `yyyy-mm-dd` in local time, for lookups and `data-` attributes. */
export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Reads a `yyyy-mm-dd` key back into a local date. */
export function parseDateKey(key: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) {
    throw new Error(`Not a yyyy-mm-dd date key: ${key}`);
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/**
 * Short or long weekday names, in column order for a week that starts on `weekStart`.
 * For example `['Sun', 'Mon', …]` or, with Monday first, `['Mon', 'Tue', …, 'Sun']`.
 */
export function weekdayNames(
  weekStart: WeekStart = 0,
  locale = 'en-US',
  width: 'short' | 'long' | 'narrow' = 'short'
): string[] {
  const format = new Intl.DateTimeFormat(locale, { weekday: width });
  // 1 January 2023 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => format.format(new Date(2023, 0, 1 + ((weekStart + i) % 7))));
}
