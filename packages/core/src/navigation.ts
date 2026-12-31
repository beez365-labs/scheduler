import { addDays, addMonths, daysInMonth, isSameMonth, startOfDay, weekdayColumn, WeekStart } from './dates.js';
import { isDayShown, TimelineView } from './timeline.js';

/**
 * The parts of a key press that navigation needs. A browser `KeyboardEvent`
 * (DOM) or a React keyboard event both fit.
 */
export interface NavigationKey {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  /** True while the key is held down. */
  repeat?: boolean;
}

// Month view

export interface MonthFocusMove {
  /** The day that should get focus. */
  date: Date;
  /** True when that day is in another month, so the view has to show that month first. */
  periodChanged: boolean;
}

/**
 * Where focus goes in the month view, following the WAI-ARIA date grid pattern:
 * arrows move by a day or a week, Home and End go to the start or end of the week,
 * Page Up and Page Down move by a month (with Shift, by a year).
 * Returns `null` for any other key.
 *
 * @param focused the day that has focus now
 * @param shown any date in the month shown
 */
export function nextMonthFocus(
  focused: Date,
  shown: Date,
  key: NavigationKey,
  weekStart: WeekStart = 0
): MonthFocusMove | null {
  const day = startOfDay(focused);
  const column = weekdayColumn(day, weekStart);
  let date: Date;

  switch (key.key) {
    case 'ArrowLeft':
      date = addDays(day, -1);
      break;
    case 'ArrowRight':
      date = addDays(day, 1);
      break;
    case 'ArrowUp':
      date = addDays(day, -7);
      break;
    case 'ArrowDown':
      date = addDays(day, 7);
      break;
    case 'Home':
      date = addDays(day, -column);
      break;
    case 'End':
      date = addDays(day, 6 - column);
      break;
    case 'PageUp':
      date = addMonths(day, key.shiftKey ? -12 : -1);
      break;
    case 'PageDown':
      date = addMonths(day, key.shiftKey ? 12 : 1);
      break;
    default:
      return null;
  }
  return { date, periodChanged: !isSameMonth(date, shown) };
}

/**
 * Which day keeps the Tab stop when the month shown changes from outside
 * (for example from the toolbar): the focused day if it is still shown,
 * otherwise today if today is shown, otherwise the same day of the month
 * (or the last day of a shorter month).
 */
export function monthFocusAfterChange(focused: Date, shown: Date, today: Date = new Date()): Date {
  if (isSameMonth(focused, shown)) {
    return startOfDay(focused);
  }
  if (isSameMonth(today, shown)) {
    return startOfDay(today);
  }
  return new Date(shown.getFullYear(), shown.getMonth(), Math.min(focused.getDate(), daysInMonth(shown)));
}

// Timeline views (week and day)

/** A focused slot: a day and the index of a time slot in that day. */
export interface TimelineFocus {
  date: Date;
  slotIndex: number;
}

export interface TimelineFocusMove extends TimelineFocus {
  /** True when the day is not shown, so the view has to show its week or day first. */
  periodChanged: boolean;
}

export interface TimelineNavigationOptions {
  view: TimelineView;
  /** The days shown now, in order. */
  days: readonly Date[];
  /** How many slots a day has. */
  slotCount: number;
}

/**
 * Where focus goes in the week and day views: Up and Down move by a slot,
 * Left and Right by a day, Home and End to the first or last day shown,
 * Ctrl (or Cmd) with Home and End to the first or last slot, and
 * Page Up and Page Down by a week (or a day in the day view).
 * Returns `null` for any other key.
 */
export function nextTimelineFocus(
  focus: TimelineFocus,
  key: NavigationKey,
  options: TimelineNavigationOptions
): TimelineFocusMove | null {
  const { days, slotCount, view } = options;
  const lastSlot = Math.max(0, slotCount - 1);
  const period = view === 'day' ? 1 : 7;
  const modifier = !!(key.ctrlKey || key.metaKey);
  let date = startOfDay(focus.date);
  let slotIndex = Math.min(Math.max(0, focus.slotIndex), lastSlot);

  switch (key.key) {
    case 'ArrowUp':
      slotIndex = Math.max(0, slotIndex - 1);
      break;
    case 'ArrowDown':
      slotIndex = Math.min(lastSlot, slotIndex + 1);
      break;
    case 'ArrowLeft':
      date = addDays(date, -1);
      break;
    case 'ArrowRight':
      date = addDays(date, 1);
      break;
    case 'Home':
      if (modifier) {
        slotIndex = 0;
      } else if (days.length) {
        date = startOfDay(days[0]);
      }
      break;
    case 'End':
      if (modifier) {
        slotIndex = lastSlot;
      } else if (days.length) {
        date = startOfDay(days[days.length - 1]);
      }
      break;
    case 'PageUp':
      date = addDays(date, -period);
      break;
    case 'PageDown':
      date = addDays(date, period);
      break;
    default:
      return null;
  }
  return { date, slotIndex, periodChanged: !isDayShown(days, date) };
}

/**
 * Which slot keeps the Tab stop when the days shown change from outside
 * (for example from the toolbar): the focused day if it is still shown,
 * otherwise the same weekday, otherwise the first day; the slot stays the same.
 */
export function timelineFocusAfterChange(focus: TimelineFocus, days: readonly Date[], slotCount: number): TimelineFocus {
  const slotIndex = Math.min(Math.max(0, focus.slotIndex), Math.max(0, slotCount - 1));
  if (!days.length || isDayShown(days, focus.date)) {
    return { date: startOfDay(focus.date), slotIndex };
  }
  const sameWeekday = days.find(day => day.getDay() === focus.date.getDay());
  return { date: startOfDay(sameWeekday ?? days[0]), slotIndex };
}

// Events

/** What a key does on a focused event: open it, go back to its day or time slot, or start to move it. */
export type EventKeyAction = 'open' | 'back' | 'move';

/**
 * What a key press on a focused event does: Enter and Space open it, Escape goes
 * back to the day or time slot it is in, and M starts to move it (not in the list,
 * which has no places to go to). Returns `null` for any other key, and for
 * a held key, so holding Enter doesn't open the event again after the dialog closes.
 */
export function eventKeyAction(key: NavigationKey): EventKeyAction | null {
  if (key.repeat) {
    return null;
  }
  switch (key.key) {
    case 'Enter':
    case ' ':
      return 'open';
    case 'Escape':
      return 'back';
    case 'm':
    case 'M':
      return key.ctrlKey || key.metaKey || key.altKey ? null : 'move';
    default:
      return null;
  }
}

/**
 * Where focus goes in the list view: Up and Down move by an event and stop at the
 * ends, Home and End go to the first and last. Returns `null` for any other key.
 */
export function nextListFocus(index: number, count: number, key: NavigationKey): number | null {
  const last = Math.max(0, count - 1);
  switch (key.key) {
    case 'ArrowUp':
      return Math.max(0, index - 1);
    case 'ArrowDown':
      return Math.min(last, index + 1);
    case 'Home':
      return 0;
    case 'End':
      return last;
    default:
      return null;
  }
}
