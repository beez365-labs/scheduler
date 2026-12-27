/**
 * Behaviour scenarios shared by every framework package (decision 16).
 * Each is data only: a starting state, a key, and the expected result, with
 * dates as `yyyy-mm-dd` keys. The core tests run them against the core
 * functions; the Angular and React tests run them against their rendered
 * components, so the frameworks cannot drift apart.
 */
import type { WeekStart } from '../dates.js';
import type { EventKeyAction, NavigationKey } from '../navigation.js';
import type { TimelineView } from '../timeline.js';

export interface MonthNavigationScenario {
  name: string;
  /** Any day in the month shown. */
  shown: string;
  focused: string;
  key: NavigationKey;
  weekStart: WeekStart;
  expected: string;
  /** True when the expected day is in another month. */
  periodChanged: boolean;
}

export interface TimelineNavigationScenario {
  name: string;
  view: TimelineView;
  /** Any day in the week (or the day) shown. */
  shown: string;
  weekStart: WeekStart;
  focused: { date: string; slotIndex: number };
  key: NavigationKey;
  expected: { date: string; slotIndex: number };
  periodChanged: boolean;
}

export interface EventKeyScenario {
  name: string;
  key: NavigationKey;
  /** `open` the event, go `back` to its day or time slot, or nothing (`null`). */
  expected: EventKeyAction | null;
}

export interface ListNavigationScenario {
  name: string;
  /** How many events the list has. */
  count: number;
  /** The index of the focused event. */
  focused: number;
  key: NavigationKey;
  expected: number;
}

// February 2026 starts on a Sunday and has 28 days; 2024 is a leap year.
export const monthNavigationScenarios: readonly MonthNavigationScenario[] = [
  { name: 'Right moves to the next day', shown: '2026-02-10', focused: '2026-02-10', key: { key: 'ArrowRight' }, weekStart: 0, expected: '2026-02-11', periodChanged: false },
  { name: 'Left moves to the previous day', shown: '2026-02-10', focused: '2026-02-10', key: { key: 'ArrowLeft' }, weekStart: 0, expected: '2026-02-09', periodChanged: false },
  { name: 'Down moves a week later', shown: '2026-02-10', focused: '2026-02-10', key: { key: 'ArrowDown' }, weekStart: 0, expected: '2026-02-17', periodChanged: false },
  { name: 'Up moves a week earlier', shown: '2026-02-10', focused: '2026-02-10', key: { key: 'ArrowUp' }, weekStart: 0, expected: '2026-02-03', periodChanged: false },
  { name: 'Home goes to Sunday when weeks start on Sunday', shown: '2026-02-10', focused: '2026-02-11', key: { key: 'Home' }, weekStart: 0, expected: '2026-02-08', periodChanged: false },
  { name: 'End goes to Saturday when weeks start on Sunday', shown: '2026-02-10', focused: '2026-02-11', key: { key: 'End' }, weekStart: 0, expected: '2026-02-14', periodChanged: false },
  { name: 'Home goes to Monday when weeks start on Monday', shown: '2026-02-10', focused: '2026-02-11', key: { key: 'Home' }, weekStart: 1, expected: '2026-02-09', periodChanged: false },
  { name: 'End goes to Sunday when weeks start on Monday', shown: '2026-02-10', focused: '2026-02-11', key: { key: 'End' }, weekStart: 1, expected: '2026-02-15', periodChanged: false },
  { name: 'Right on the last day goes to the next month', shown: '2026-02-10', focused: '2026-02-28', key: { key: 'ArrowRight' }, weekStart: 0, expected: '2026-03-01', periodChanged: true },
  { name: 'Up in the first week goes to the previous month', shown: '2026-02-10', focused: '2026-02-03', key: { key: 'ArrowUp' }, weekStart: 0, expected: '2026-01-27', periodChanged: true },
  { name: 'Page Down keeps the day of the month', shown: '2026-02-10', focused: '2026-02-10', key: { key: 'PageDown' }, weekStart: 0, expected: '2026-03-10', periodChanged: true },
  { name: 'Page Down on 31 January goes to 28 February', shown: '2026-01-15', focused: '2026-01-31', key: { key: 'PageDown' }, weekStart: 0, expected: '2026-02-28', periodChanged: true },
  { name: 'Page Down on 31 January in a leap year goes to 29 February', shown: '2024-01-15', focused: '2024-01-31', key: { key: 'PageDown' }, weekStart: 0, expected: '2024-02-29', periodChanged: true },
  { name: 'Page Up on 31 March goes to 28 February', shown: '2026-03-15', focused: '2026-03-31', key: { key: 'PageUp' }, weekStart: 0, expected: '2026-02-28', periodChanged: true },
  { name: 'Shift + Page Up goes back a year', shown: '2026-02-10', focused: '2026-02-10', key: { key: 'PageUp', shiftKey: true }, weekStart: 0, expected: '2025-02-10', periodChanged: true },
  { name: 'Shift + Page Down on 29 February goes to 28 February', shown: '2024-02-10', focused: '2024-02-29', key: { key: 'PageDown', shiftKey: true }, weekStart: 0, expected: '2025-02-28', periodChanged: true },
];

// The week of 15 February 2026 runs Sunday 15 to Saturday 21. Slots are 30 minutes: 48 a day.
export const timelineNavigationScenarios: readonly TimelineNavigationScenario[] = [
  { name: 'Down moves to the next slot', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'ArrowDown' }, expected: { date: '2026-02-18', slotIndex: 21 }, periodChanged: false },
  { name: 'Up stops at the first slot', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 0 }, key: { key: 'ArrowUp' }, expected: { date: '2026-02-18', slotIndex: 0 }, periodChanged: false },
  { name: 'Down stops at the last slot', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 47 }, key: { key: 'ArrowDown' }, expected: { date: '2026-02-18', slotIndex: 47 }, periodChanged: false },
  { name: 'Right moves to the next day at the same time', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'ArrowRight' }, expected: { date: '2026-02-19', slotIndex: 20 }, periodChanged: false },
  { name: 'Right on the last day goes to the next week', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-21', slotIndex: 20 }, key: { key: 'ArrowRight' }, expected: { date: '2026-02-22', slotIndex: 20 }, periodChanged: true },
  { name: 'Home goes to the first day shown', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'Home' }, expected: { date: '2026-02-15', slotIndex: 20 }, periodChanged: false },
  { name: 'End goes to the last day shown', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'End' }, expected: { date: '2026-02-21', slotIndex: 20 }, periodChanged: false },
  { name: 'Home goes to Monday when weeks start on Monday', view: 'week', shown: '2026-02-18', weekStart: 1, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'Home' }, expected: { date: '2026-02-16', slotIndex: 20 }, periodChanged: false },
  { name: 'Ctrl + Home goes to the first slot', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'Home', ctrlKey: true }, expected: { date: '2026-02-18', slotIndex: 0 }, periodChanged: false },
  { name: 'Ctrl + End goes to the last slot', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'End', ctrlKey: true }, expected: { date: '2026-02-18', slotIndex: 47 }, periodChanged: false },
  { name: 'Page Down moves a week later', view: 'week', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'PageDown' }, expected: { date: '2026-02-25', slotIndex: 20 }, periodChanged: true },
  { name: 'Page Up in the day view moves a day earlier', view: 'day', shown: '2026-02-18', weekStart: 0, focused: { date: '2026-02-18', slotIndex: 20 }, key: { key: 'PageUp' }, expected: { date: '2026-02-17', slotIndex: 20 }, periodChanged: true },
];

// The same in the month, week and day views, with an event focused.
export const eventKeyScenarios: readonly EventKeyScenario[] = [
  { name: 'Enter on an event opens it', key: { key: 'Enter' }, expected: 'open' },
  { name: 'Space on an event opens it', key: { key: ' ' }, expected: 'open' },
  { name: 'Escape on an event goes back to its day or time', key: { key: 'Escape' }, expected: 'back' },
  { name: 'Holding Enter does not open the event again', key: { key: 'Enter', repeat: true }, expected: null },
  { name: 'Other keys on an event do nothing', key: { key: 'ArrowRight' }, expected: null },
];

export const listNavigationScenarios: readonly ListNavigationScenario[] = [
  { name: 'Down moves to the next event', count: 3, focused: 0, key: { key: 'ArrowDown' }, expected: 1 },
  { name: 'Up moves to the previous event', count: 3, focused: 2, key: { key: 'ArrowUp' }, expected: 1 },
  { name: 'Down stops at the last event', count: 3, focused: 2, key: { key: 'ArrowDown' }, expected: 2 },
  { name: 'Up stops at the first event', count: 3, focused: 0, key: { key: 'ArrowUp' }, expected: 0 },
  { name: 'End goes to the last event', count: 3, focused: 0, key: { key: 'End' }, expected: 2 },
  { name: 'Home goes to the first event', count: 3, focused: 2, key: { key: 'Home' }, expected: 0 },
];

/** The row of long events above the hours, in the week and day views. */
export const barNavigationScenarios: readonly ListNavigationScenario[] = [
  { name: 'Right moves to the next long event', count: 3, focused: 0, key: { key: 'ArrowRight' }, expected: 1 },
  { name: 'Left moves to the previous long event', count: 3, focused: 2, key: { key: 'ArrowLeft' }, expected: 1 },
  { name: 'Down moves to the next long event', count: 3, focused: 0, key: { key: 'ArrowDown' }, expected: 1 },
  { name: 'Up stops at the first long event', count: 3, focused: 0, key: { key: 'ArrowUp' }, expected: 0 },
  { name: 'Right stops at the last long event', count: 3, focused: 2, key: { key: 'ArrowRight' }, expected: 2 },
  { name: 'End goes to the last long event', count: 3, focused: 0, key: { key: 'End' }, expected: 2 },
  { name: 'Home goes to the first long event', count: 3, focused: 2, key: { key: 'Home' }, expected: 0 },
];
