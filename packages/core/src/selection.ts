/**
 * What the user chose by clicking a day or a time slot, or with Space. The same
 * range goes to the app from every framework (`dateSelect`, `onDateSelect`).
 */
import { addDays, startOfDay } from './dates.js';

export interface DateSelection {
  start: Date;
  end: Date;
}

/** A whole day: from midnight to the next midnight. */
export function daySelection(date: Date): DateSelection {
  const start = startOfDay(date);
  return { start, end: addDays(start, 1) };
}

/** A time: from the start of the slot, for `durationMinutes` (the default length of a new event). */
export function slotSelection(day: Date, slotStartMinutes: number, durationMinutes: number): DateSelection {
  const at = (minutes: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
  return { start: at(slotStartMinutes), end: at(slotStartMinutes + durationMinutes) };
}
