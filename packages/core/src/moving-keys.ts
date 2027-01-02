/**
 * Moving an event with the keyboard, and what the app allows. M starts it (see `eventKeyAction`);
 * from then on every key comes here, until the event is saved or the move is stopped.
 */
import { addDays, isSameDay, startOfDay, WeekStart } from './dates.js';
import { eventDays, EventRange, isLongEvent } from './long-events.js';
import { buildMonthGrid } from './month-grid.js';
import { isSamePeriod, moveByDays, moveBySteps, Period, resizeByDays, resizeBySteps } from './moving.js';
import type { NavigationKey } from './navigation.js';
import type { SchedulerView } from './period.js';
import { timelineDays } from './timeline.js';

/** The days a view shows. In the month, also those of the months before and after. None in the list: nothing moves there. */
export function daysShown(date: Date, view: SchedulerView, weekStart: WeekStart = 0): Date[] {
  if (view === 'list') {
    return [];
  }
  return view === 'month' ? buildMonthGrid(date, { weekStart }).flat().map(day => day.date) : timelineDays(date, view, weekStart);
}

/** From the first moment a view shows to the end of its last day, also for the list. */
export function rangeShown(date: Date, view: SchedulerView, weekStart: WeekStart = 0): { from: Date; to: Date } {
  const days = daysShown(date, view === 'list' ? 'week' : view, weekStart);
  return { from: days[0], to: addDays(days[days.length - 1], 1) };
}

/** What a key does while an event moves: a new place, or save it, or stop. `none` for a key that does nothing then. */
export type MoveKeyResult = { type: 'moved'; period: Period } | { type: 'save' | 'cancel' | 'none' };

export interface MoveKeyOptions {
  view: SchedulerView;
  /** The days shown: see `daysShown`. An event never moves out of them. */
  days: readonly Date[];
  /** The step in minutes: 15 by default. */
  step?: number;
}

function isShown(event: EventRange, days: readonly Date[]): boolean {
  const { first, last } = eventDays(event);
  return days.length > 0 && first <= startOfDay(days[days.length - 1]) && last >= startOfDay(days[0]);
}

function movedByKey(event: EventRange, key: NavigationKey, { view, step }: MoveKeyOptions): Period | null {
  const upDown = key.key === 'ArrowUp' ? -1 : key.key === 'ArrowDown' ? 1 : 0;
  const leftRight = key.key === 'ArrowLeft' ? -1 : key.key === 'ArrowRight' ? 1 : 0;
  if (view === 'month') {
    // In the month the dialog changes the length.
    return key.shiftKey ? null : moveByDays(event, leftRight + 7 * upDown);
  }
  if (isLongEvent(event)) {
    return key.shiftKey ? resizeByDays(event, upDown || leftRight) : moveByDays(event, upDown || leftRight);
  }
  if (upDown) {
    return key.shiftKey ? resizeBySteps(event, upDown, step) : moveBySteps(event, upDown, step);
  }
  return key.shiftKey ? null : moveByDays(event, leftRight);
}

/**
 * What a key does to the event that moves. `event` has the place it has now.
 * Returns `null` for keys that belong to the browser or the page, such as Ctrl + R.
 */
export function moveKeyResult(event: EventRange, key: NavigationKey, options: MoveKeyOptions): MoveKeyResult | null {
  if (key.ctrlKey || key.metaKey || key.altKey) {
    return null;
  }
  switch (key.key) {
    case 'Enter':
      return { type: key.repeat ? 'none' : 'save' };
    case 'Escape':
    case 'Tab':
      return { type: 'cancel' };
    case 'ArrowUp':
    case 'ArrowDown':
    case 'ArrowLeft':
    case 'ArrowRight': {
      const period = movedByKey(event, key, options);
      const isPossible = period && !isSamePeriod(period, event) && isShown({ ...period, allDay: event.allDay }, options.days);
      return isPossible ? { type: 'moved', period } : { type: 'none' };
    }
    default:
      return { type: 'none' };
  }
}

/** The app's answer when it is asked if an event may be in a place: `false`, or a sentence that says why not. */
export type ChangeAnswer = boolean | string | null | undefined | void;

/** Why an event may not go to a place, or `null` when it may. */
export function changeRefusal(answer: ChangeAnswer): string | null {
  if (typeof answer === 'string' && answer.trim()) {
    return answer;
  }
  return answer === false ? 'This is not possible here.' : null;
}

/** True when an event moved, `false` when only its end changed. */
export function isMove(before: EventRange, after: EventRange): boolean {
  return new Date(before.start).getTime() !== new Date(after.start).getTime();
}

/** True for a day that an event covers. */
export function isDayCovered(event: EventRange, day: Date): boolean {
  const { first, last } = eventDays(event);
  return isSameDay(day, first) || (day >= first && day < addDays(last, 1));
}
