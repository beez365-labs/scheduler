/**
 * Changing and deleting events of a series: only one, one and all after it, or all of them.
 * The result says everything that the app has to save together.
 */
import { addDays, dateKey, startOfDay } from './dates.js';
import { lastOccurrence, Occurrence, occurrencesBefore, RepeatingRange, RepeatRule } from './repeating.js';

export type SeriesScope = 'one' | 'following' | 'all';

export type SeriesItem = RepeatingRange & Partial<Occurrence> & { id: string };

/** What to save, all of it or nothing. */
export interface SeriesChange<T> {
  action: 'update' | 'delete';
  scope: SeriesScope;
  /** The `id` of the event with the rule, and the start of the one that was changed or deleted, by the rule. */
  seriesId: string;
  occurrence: Date;
  /** Events to change: whole events, with their `id`. */
  update: T[];
  /** Events to add. */
  create: T[];
  /** The `id` of events to delete. */
  delete: string[];
}

const SCOPE_LABELS: Record<SeriesScope, string> = {
  one: 'Only this one',
  following: 'This one and all after it',
  all: 'All of them',
};

/**
 * What people can choose. `changed` is the event as the user changed it, or nothing when it is deleted.
 * A new rule can't count for one event only, and "all after it" says nothing new for the first one.
 */
export function seriesScopes(series: RepeatingRange, occurrence: Date, changed?: RepeatingRange): { scope: SeriesScope; label: string }[] {
  const isNewRule = !!changed && !isSameRule(series.repeat, changed.repeat, new Date(series.start));
  const endsBefore = isNewRule && isFinite(changed) && !lastOccurrence(changed);
  const scopes: SeriesScope[] = ['one', 'following', 'all'];
  return scopes
    .filter(scope => !(scope === 'one' && isNewRule) && !(scope === 'following' && (endsBefore || isFirst(series, occurrence))))
    .map(scope => ({ scope, label: SCOPE_LABELS[scope] }));
}

function isFirst(series: RepeatingRange, occurrence: Date): boolean {
  return occurrencesBefore(series, occurrence) === 0;
}

/** True when two rules give the same days. Those that are left out don't count. */
export function isSameRule(a: RepeatRule | undefined, b: RepeatRule | undefined, start: Date): boolean {
  const key = (rule?: RepeatRule) => rule && JSON.stringify([
    rule.unit, rule.every ?? 1, rule.count ?? null, rule.until ? dateKey(new Date(rule.until)) : null,
    rule.unit === 'week' ? [...(rule.days?.length ? rule.days : [start.getDay()])].sort() : null,
  ]);
  return key(a) === key(b);
}

const DAY = 24 * 60 * 60 * 1000;

function daysFrom(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);
}

/** The rule, a number of days later. */
function shiftRule(rule: RepeatRule, days: number): RepeatRule {
  if (!days) {
    return rule;
  }
  const { dayOfMonth, ...rest } = rule;
  return {
    ...rest,
    ...(rule.days ? { days: rule.days.map(day => (((day + days) % 7) + 7) % 7).sort((a, b) => a - b) } : {}),
    ...(rule.until ? { until: addDays(new Date(rule.until), days) } : {}),
    ...(rule.except ? { except: rule.except.map(day => addDays(new Date(day), days)) } : {}),
  };
}

/** The event without what belongs to one of a series. */
function asOwnEvent<T extends SeriesItem>(event: T, id: string): T {
  const { seriesId, occurrence, repeat, ...own } = event;
  return { ...own, id } as unknown as T;
}

/** The rule until the day before, or `null` when nothing of the series is left then. */
function endBefore<T extends SeriesItem>(series: T, day: Date): T | null {
  const { count, ...rule } = series.repeat!;
  const ended = { ...series, repeat: { ...rule, until: addDays(startOfDay(day), -1) } };
  return lastOccurrence(ended) ? ended : null;
}

/** The events of a series that were changed alone, from a day on. */
function changedAlone<T extends SeriesItem>(events: readonly T[], series: T, from?: Date): T[] {
  return events.filter(event => event.seriesId === series.id && !event.repeat && (!from || (event.occurrence && new Date(event.occurrence) >= startOfDay(from))));
}

/**
 * Changes one event of a series. `event` is the one that was opened, as the user changed it: with
 * its `occurrence`, and with `repeat` as the dialog gives it. `events` are all events the app gave.
 *
 * For more than one event, a new day moves every one by as many days. Those that were changed alone stay as they are.
 */
export function changeSeries<T extends SeriesItem>(series: T, event: T, scope: SeriesScope, newId: string, events: readonly T[] = []): SeriesChange<T> {
  const occurrence = new Date(event.occurrence!);
  const base = { action: 'update' as const, seriesId: series.id, occurrence, create: [], delete: [] };
  if (scope === 'one') {
    return {
      ...base, scope,
      update: [{ ...series, repeat: { ...series.repeat!, except: [...(series.repeat!.except ?? []), startOfDay(occurrence)] } }],
      create: [{ ...asOwnEvent(event, newId), seriesId: series.id, occurrence }],
    };
  }

  const start = new Date(event.start);
  const moved = daysFrom(occurrence, start);
  const isNewRule = !isSameRule(series.repeat, event.repeat, new Date(series.start));
  const shifted = shiftRule(series.repeat!, moved);
  const withRule = (own: T, rule: RepeatRule | undefined): T => (rule ? { ...own, repeat: rule } : own);
  const except = shifted.except?.length ? { except: shifted.except } : {};
  const rule = !isNewRule ? shifted : event.repeat && { ...event.repeat, ...except };

  if (scope === 'all' || isFirst(series, occurrence)) {
    const own = asOwnEvent(event, series.id);
    if (!rule) {
      // It doesn't repeat any more. The one that was open stays.
      return { ...base, scope, update: [own] };
    }
    // Every event keeps its distance to the first one.
    const first = addDays(startOfDay(new Date(series.start)), moved);
    const at = (date: Date, days: number) => {
      const day = addDays(first, days);
      return new Date(day.getFullYear(), day.getMonth(), day.getDate(), date.getHours(), date.getMinutes(), date.getSeconds());
    };
    const end = new Date(event.end);
    return { ...base, scope, update: [withRule({ ...own, start: at(start, 0), end: at(end, daysFrom(start, end)) }, rule)] };
  }

  const ended = endBefore(series, occurrence);
  const before = occurrencesBefore(series, occurrence);
  const { except: left, ...rest } = rule ?? { unit: 'day' as const };
  const later = left?.filter(day => startOfDay(new Date(day)) >= startOfDay(start));
  const day = series.repeat!.dayOfMonth ?? new Date(series.start).getDate();
  const next: RepeatRule | undefined = rule && {
    ...rest,
    // A count goes on where the first part ends. A new rule has its own.
    ...(rule.count && !isNewRule ? { count: rule.count - before } : {}),
    // From a month that is too short: the later ones go back to their day.
    ...(rule.unit === 'month' && !moved && day > start.getDate() ? { dayOfMonth: day } : {}),
    ...(later?.length ? { except: later } : {}),
  };
  return {
    ...base, scope,
    update: [...(ended ? [ended] : []), ...changedAlone(events, series, occurrence).map(other => ({ ...other, seriesId: newId }))],
    create: [withRule(asOwnEvent(event, newId), next)],
    delete: ended ? [] : [series.id],
  };
}

/** Deletes one event of a series, that one and all after it, or all of them, also those that were changed alone. */
export function deleteFromSeries<T extends SeriesItem>(series: T, occurrenceStart: Date, scope: SeriesScope, events: readonly T[] = []): SeriesChange<T> {
  const occurrence = new Date(occurrenceStart);
  const base = { action: 'delete' as const, scope, seriesId: series.id, occurrence, create: [] };
  const ids = (from?: Date) => changedAlone(events, series, from).map(event => event.id);
  if (scope === 'all') {
    return { ...base, update: [], delete: [series.id, ...ids()] };
  }
  const left = scope === 'following'
    ? endBefore(series, occurrence)
    : { ...series, repeat: { ...series.repeat!, except: [...(series.repeat!.except ?? []), startOfDay(occurrence)] } };
  const isLeft = left && (!isFinite(left) || lastOccurrence(left));
  return { ...base, update: isLeft ? [left] : [], delete: [...(isLeft ? [] : [series.id]), ...(scope === 'following' ? ids(occurrence) : [])] };
}

function isFinite({ repeat }: RepeatingRange): boolean {
  return !!repeat?.count || !!repeat?.until;
}

/**
 * The change that takes a change back. `before` is the app's list before it, and `now` its list now. `null` when
 * that is not possible: an event that was added has another `id` by now, or is gone.
 */
export function undoSeriesChange<T extends { id: string }>(change: SeriesChange<T>, before: readonly T[], now: readonly T[]): SeriesChange<T> | null {
  const has = (events: readonly { id: string }[], id: string) => events.some(event => event.id === id);
  if (![...change.create, ...change.update].every(event => has(now, event.id))) {
    return null;
  }
  return {
    ...change,
    action: 'update',
    update: before.filter(event => has(change.update, event.id)),
    create: before.filter(event => change.delete.includes(event.id)),
    delete: change.create.map(event => event.id),
  };
}

/** The `id` in the views of the event that was changed, for the focus. Of a deleted one there is none. */
export function changedId(change: SeriesChange<SeriesItem>, start: Date): string {
  const event = change.create[0] ?? change.update[0];
  return !event || change.action === 'delete' ? '' : event.repeat ? `${event.id}@${dateKey(start)}` : event.id;
}

/** The app's list with a change of a series in it. */
export function applySeriesChange<T extends { id: string }>(events: readonly T[], change: Pick<SeriesChange<T>, 'update' | 'create' | 'delete'>): T[] {
  return [
    ...events.filter(event => !change.delete.includes(event.id)).map(event => change.update.find(other => other.id === event.id) ?? event),
    ...change.create,
  ];
}
