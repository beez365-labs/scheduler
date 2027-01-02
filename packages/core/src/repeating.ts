/**
 * Events that repeat. The app keeps one event with its rule; the scheduler works out which
 * ones are in the days it shows. Everything goes by the calendar and the clock: an event at
 * 09:00 stays at 09:00 when the clocks change.
 */
import { addDays, addMonths, dateKey, daysInMonth, startOfDay, startOfWeek } from './dates.js';
import { EventRange } from './long-events.js';
import { moveByDays, Period } from './moving.js';

export type RepeatUnit = 'day' | 'week' | 'month';

/** How an event repeats. Without `until` and `count` it never ends. */
export interface RepeatRule {
  unit: RepeatUnit;
  /** Every 1 (the default), 2, 3 … days, weeks or months. */
  every?: number;
  /** For weeks: the days of the week, 0 is Sunday. Without them, the day of the week it starts on. */
  days?: readonly number[];
  /** For months: the day, when `start` is on the last day of a month that is too short for it. Without it, the day of `start`. */
  dayOfMonth?: number;
  /** The last day it may start on. */
  until?: Date;
  /** How many times, with those in `except`. With `until` too, the one that comes first ends it. */
  count?: number;
  /** Days that are left out: deleted, or changed alone. */
  except?: readonly Date[];
}

/** The first event of a series, with its rule. Without a rule it is one event. */
export interface RepeatingRange extends EventRange {
  repeat?: RepeatRule;
}

/** One event of a series. */
export interface Occurrence {
  /** The `id` of the event with the rule. */
  seriesId: string;
  /** The start that the rule gives it. */
  occurrence: Date;
}

/** True for the event with the rule, for each event of its series, and for one that was changed alone. */
export function isRepeating(event: object): boolean {
  const { repeat, seriesId } = event as { repeat?: RepeatRule; seriesId?: string };
  return !!repeat || !!seriesId;
}

const DAY = 24 * 60 * 60 * 1000;

/** Calendar days from one day to another, also when the clocks change in between. */
function daysFrom(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);
}

/** The rule as numbers. A rule that can't be read never makes the event disappear. */
function readRule(event: RepeatingRange, rule: RepeatRule) {
  const first = startOfDay(new Date(event.start));
  const every = Math.max(1, Math.trunc(rule.every ?? 1) || 1);
  // Weeks are counted from Monday, as in calendar files, so the view's first day of the week changes nothing.
  const week = startOfWeek(first, 1);
  const columns = [...new Set(rule.days ?? [])].filter(day => Number.isInteger(day) && day >= 0 && day <= 6).map(day => (day + 6) % 7).sort((a, b) => a - b);
  const weekdays = columns.length ? columns : [(first.getDay() + 6) % 7];
  /** Those of the first week that are before the start. */
  const before = rule.unit === 'week' ? weekdays.filter(column => column < daysFrom(week, first)).length : 0;
  const count = rule.count === undefined || rule.count === null ? Infinity : Math.max(1, Math.trunc(rule.count) || 1);
  const until = rule.until ? startOfDay(new Date(rule.until)) : null;
  const except = new Set((rule.except ?? []).map(day => dateKey(new Date(day))));
  const perTurn = rule.unit === 'week' ? weekdays.length : 1;
  const dayOfMonth = (day: Date) =>
    (rule.dayOfMonth ? new Date(day.getFullYear(), day.getMonth(), Math.min(rule.dayOfMonth, daysInMonth(day))) : day);

  return {
    /** The turn (a day, week or month of the rule) that a day is in, or the last one before it. */
    turnOf(day: Date): number {
      const away = rule.unit === 'day' ? daysFrom(first, day)
        : rule.unit === 'week' ? Math.floor(daysFrom(week, day) / 7)
        : (day.getFullYear() - first.getFullYear()) * 12 + day.getMonth() - first.getMonth();
      return Math.floor(away / every);
    },
    /** The days of a turn. Without those before the start, after the end, and left out. */
    daysIn(turn: number): Date[] {
      const days = rule.unit === 'day' ? [addDays(first, turn * every)]
        : rule.unit === 'week' ? weekdays.map(column => addDays(week, turn * every * 7 + column))
        : [dayOfMonth(addMonths(first, turn * every))];
      return days.filter((day, i) => {
        const index = turn * perTurn + i - before;
        return index >= 0 && index < count && (!until || day <= until) && !except.has(dateKey(day));
      });
    },
    /** How many of the series come before a day, with those that are left out. */
    countBefore(date: Date): number {
      const turn = this.turnOf(date);
      if (turn < 0) {
        return 0;
      }
      const inTurn = rule.unit === 'week' ? weekdays.filter(column => addDays(week, turn * every * 7 + column) < startOfDay(date)).length
        : rule.unit === 'month' && dayOfMonth(addMonths(first, turn * every)) >= startOfDay(date) ? 0
        : rule.unit === 'day' && addDays(first, turn * every) >= startOfDay(date) ? 0 : 1;
      return Math.max(0, turn * perTurn + inTurn - before);
    },
    /** The last turn that can have a day, or `null` when it never ends. */
    lastTurn(): number | null {
      const byCount = Math.floor((count - 1 + before) / perTurn);
      const last = Math.min(byCount, until ? this.turnOf(until) : Infinity);
      return last === Infinity ? null : last;
    },
    first,
  };
}

/** How many of a series come before a day, with those that are left out. */
export function occurrencesBefore(event: RepeatingRange, day: Date): number {
  return event.repeat ? readRule(event, event.repeat).countBefore(day) : 0;
}

/**
 * The events of a series that are at least partly between two moments, in order. Of an event
 * without a rule: itself, when it is there. In a month without that day, it is on the last day.
 *
 * When the event starts on a day that the rule doesn't name, the first one is on the next day it does.
 */
export function occurrencesBetween(event: RepeatingRange, from: Date, to: Date): Period[] {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const isBetween = (period: Period) => period.start < to && (period.end > from || period.start >= from);
  if (!event.repeat) {
    return [{ start, end }].filter(isBetween);
  }
  const rule = readRule(event, event.repeat);
  // One that began before `from` can still go on.
  const length = Math.max(0, daysFrom(start, end));
  const lastTurn = Math.min(rule.turnOf(to), rule.lastTurn() ?? Infinity);
  const found: Period[] = [];
  for (let turn = Math.max(0, rule.turnOf(addDays(from, -length - 1))); turn <= lastTurn; turn++) {
    for (const day of rule.daysIn(turn)) {
      found.push(moveByDays(event, daysFrom(rule.first, day)));
    }
  }
  return found.filter(isBetween);
}

/** The last event of a series, or `null` when it never ends, or when none is left. */
export function lastOccurrence(event: RepeatingRange): Period | null {
  if (!event.repeat) {
    return { start: new Date(event.start), end: new Date(event.end) };
  }
  const rule = readRule(event, event.repeat);
  for (let turn = rule.lastTurn() ?? -1; turn >= 0; turn--) {
    const day = rule.daysIn(turn).pop();
    if (day) {
      return moveByDays(event, daysFrom(rule.first, day));
    }
  }
  return null;
}

/**
 * The events between two moments, with every event of each series. An event of a series has its
 * own `id`, and knows which series it belongs to. Events without a rule are given back as they are.
 */
export function expandRepeating<T extends RepeatingRange & { id: string }>(events: readonly T[], from: Date, to: Date): readonly (T & Partial<Occurrence>)[] {
  if (!events.some(event => event.repeat)) {
    return events;
  }
  return events.flatMap(event => (event.repeat
    ? occurrencesBetween(event, from, to).map(period => ({
      ...event, ...period, id: `${event.id}@${dateKey(period.start)}`, seriesId: event.id, occurrence: period.start,
    }))
    : [event]));
}
