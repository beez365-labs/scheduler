import { addDays, isSameDay, startOfDay, startOfWeek, WeekStart } from './dates.js';

/** The timeline views: one day, or a week of seven days. */
export type TimelineView = 'day' | 'week';

/** The days a timeline view shows for `date`. */
export function timelineDays(date: Date, view: TimelineView, weekStart: WeekStart = 0): Date[] {
  if (view === 'day') {
    return [startOfDay(date)];
  }
  const first = startOfWeek(date, weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

/** One row of the timeline. */
export interface TimeSlot {
  /** `HH:mm`, 24-hour. */
  time: string;
  /** Minutes since midnight. */
  minutes: number;
  /** True for the slot that starts on the hour. */
  isHour: boolean;
}

/** The slots of a whole day, from midnight, `slotMinutes` long each (it must divide 60 or be a multiple of it). */
export function timeSlots(slotMinutes = 30): TimeSlot[] {
  if (!Number.isInteger(slotMinutes) || slotMinutes <= 0 || (60 % slotMinutes !== 0 && slotMinutes % 60 !== 0)) {
    throw new Error(`Slot length must divide an hour or be whole hours: ${slotMinutes}`);
  }
  const slots: TimeSlot[] = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += slotMinutes) {
    const hours = Math.floor(minutes / 60);
    const time = `${String(hours).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    slots.push({ time, minutes, isHour: minutes % 60 === 0 });
  }
  return slots;
}

/** The index of the slot that contains the time, kept within the day's slots. */
export function slotIndexAt(hours: number, minutes: number, slotMinutes = 30): number {
  const last = Math.ceil((24 * 60) / slotMinutes) - 1;
  return Math.max(0, Math.min(Math.floor((hours * 60 + minutes) / slotMinutes), last));
}

/** Reads `HH:mm` into hours and minutes. */
export function parseTime(time: string): { hours: number; minutes: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) {
    throw new Error(`Not an HH:mm time: ${time}`);
  }
  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

/** True when the day is one of the days shown. */
export function isDayShown(days: readonly Date[], date: Date): boolean {
  return days.some(day => isSameDay(day, date));
}
