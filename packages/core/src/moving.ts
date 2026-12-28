/**
 * Moving an event, making it longer or shorter, and choosing days or times for a new one.
 * The mouse asks for a place ("this time on that day"), the keyboard for steps. Both get the
 * new start and end here. None of these functions change the event, or ask if it may change.
 */
import { addDays, startOfDay } from './dates.js';
import { minutesOfDay } from './layout.js';
import { eventDays, EventRange, isLongEvent } from './long-events.js';

/** A new start and end. */
export interface Period {
  start: Date;
  end: Date;
}

/** The step for moving, in minutes, when the app chooses none. */
export const DEFAULT_DRAG_STEP = 15;

const MINUTE = 60_000;
const DAY_MINUTES = 24 * 60;

/** A time on a day, by the clock: minutes since midnight. May be before or after that day. */
function timeOn(day: Date, minutes: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
}

function lengthOf(event: EventRange): number {
  return new Date(event.end).getTime() - new Date(event.start).getTime();
}

function usableStep(step: number): number {
  return step > 0 ? step : DEFAULT_DRAG_STEP;
}

/** The time that is `steps` steps away. One between two steps goes to the next step first: 10:10 to 10:15. */
function stepFrom(minutes: number, steps: number, step: number): number {
  return ((steps > 0 ? Math.floor(minutes / step) : Math.ceil(minutes / step)) + steps) * step;
}

export function isSamePeriod(a: EventRange, b: EventRange): boolean {
  return new Date(a.start).getTime() === new Date(b.start).getTime() && new Date(a.end).getTime() === new Date(b.end).getTime();
}

/**
 * Moves an event by whole days. It starts at the same time of day, also when the clocks
 * change in between, and keeps its length. A whole-day event still ends at the end of a day.
 */
export function moveByDays(event: EventRange, days: number): Period {
  const start = addDays(new Date(event.start), days);
  return { start, end: event.allDay ? addDays(new Date(event.end), days) : new Date(start.getTime() + lengthOf(event)) };
}

/** Starts an event on a day at a time, and keeps its length. One that fits in a day stays inside that day. */
function startAt(event: EventRange, day: Date, minutes: number): Period {
  const length = lengthOf(event);
  const oldStart = new Date(event.start);
  const fits = new Date(event.end) <= addDays(startOfDay(oldStart), 1);
  const latest = fits ? DAY_MINUTES - length / MINUTE : DAY_MINUTES - 1;
  const start = timeOn(day, Math.max(0, Math.min(latest, minutes)));
  return { start, end: new Date(start.getTime() + length) };
}

/** Moves an event to a time on a day, on the nearest step: for the mouse. `minutes` are since midnight. */
export function moveToTime(event: EventRange, day: Date, minutes: number, step = DEFAULT_DRAG_STEP): Period {
  const size = usableStep(step);
  return startAt(event, day, Math.round(minutes / size) * size);
}

/** Moves an event earlier (negative) or later on its day: for the keyboard. */
export function moveBySteps(event: EventRange, steps: number, step = DEFAULT_DRAG_STEP): Period {
  const start = new Date(event.start);
  return startAt(event, start, stepFrom(minutesOfDay(start), steps, usableStep(step)));
}

/** Keeps an event at least one step long, and too short to become a bar above the hours. */
function endAt(event: EventRange, end: Date, step: number): Period {
  const start = new Date(event.start);
  const shortest = start.getTime() + step * MINUTE;
  const longest = start.getTime() + (DAY_MINUTES - step) * MINUTE;
  return { start, end: new Date(Math.max(shortest, Math.min(longest, end.getTime()))) };
}

/** Makes an event end at a time on a day, on the nearest step: for the mouse. */
export function resizeToTime(event: EventRange, day: Date, minutes: number, step = DEFAULT_DRAG_STEP): Period {
  const size = usableStep(step);
  return endAt(event, timeOn(day, Math.round(minutes / size) * size), size);
}

/** Makes an event end earlier (negative) or later: for the keyboard. */
export function resizeBySteps(event: EventRange, steps: number, step = DEFAULT_DRAG_STEP): Period {
  const size = usableStep(step);
  const end = new Date(event.end);
  return endAt(event, timeOn(end, stepFrom(minutesOfDay(end), steps, size)), size);
}

/** Makes a long event end days earlier (negative) or later. It keeps at least one day, and stays a long event. */
export function resizeByDays(event: EventRange, days: number): Period {
  const start = new Date(event.start);
  const oldEnd = new Date(event.end);
  const isPossible = (end: Date) => end > start && isLongEvent({ ...event, end });
  let change = Math.trunc(days);
  if (change < 0) {
    const { first, last } = eventDays(event);
    // Never more days than it has, whatever is asked.
    change = Math.max(change, -Math.round((last.getTime() - first.getTime()) / (DAY_MINUTES * MINUTE)));
    while (change < 0 && !isPossible(addDays(oldEnd, change))) {
      change++;
    }
  }
  return { start, end: addDays(oldEnd, change) };
}

/** The times between two places on a day, in either direction, in whole steps: for a new event. */
export function timesBetween(day: Date, from: number, to: number, step = DEFAULT_DRAG_STEP): Period {
  const size = usableStep(step);
  const first = Math.max(0, Math.min(DAY_MINUTES - size, Math.floor(Math.min(from, to) / size) * size));
  const last = Math.min(DAY_MINUTES, Math.max(first + size, Math.ceil(Math.max(from, to) / size) * size));
  return { start: timeOn(day, first), end: timeOn(day, last) };
}

/** Whole days between two days, in either direction: for a new whole-day event. It ends at 23:59:59, as in the dialog. */
export function daysBetween(from: Date, to: Date): Period {
  const [first, last] = from <= to ? [from, to] : [to, from];
  return { start: startOfDay(first), end: new Date(last.getFullYear(), last.getMonth(), last.getDate(), 23, 59, 59) };
}
