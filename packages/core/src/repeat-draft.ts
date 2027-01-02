/** The "Repeat" part of the event dialog: what its fields hold, mean and say. */
import { dateKey, parseDateKey, startOfDay, weekdayNames, WeekStart } from './dates.js';
import { formatLongDate, formatTime24 } from './labels.js';
import { lastOccurrence, occurrencesBetween, RepeatingRange, RepeatRule, RepeatUnit } from './repeating.js';

/** What the fields hold: text, as the browser's inputs give it. */
export interface RepeatDraft {
  unit: 'never' | RepeatUnit;
  every: string;
  /** The chosen days of the week, 0 is Sunday. `null` until the user chooses: the day it starts on. */
  days: readonly number[] | null;
  ends: 'never' | 'until' | 'count';
  /** `yyyy-mm-dd`, or empty. */
  until: string;
  count: string;
}

export type RepeatField = 'every' | 'days' | 'until' | 'count';

export interface RepeatIssue {
  /** A stable code, for tests and for translating the message. */
  code: 'every-wrong' | 'days-required' | 'until-required' | 'until-too-early' | 'count-wrong';
  field: RepeatField;
  message: string;
}

/** The highest number in "Every" and "After": enough for real use, and a typing mistake is seen. */
const HIGHEST = 999;

/** The choices of how an event repeats, in their order. */
export const REPEAT_CHOICES: readonly { unit: RepeatDraft['unit']; label: string }[] = [
  { unit: 'never', label: 'Does not repeat' },
  { unit: 'day', label: 'Daily' },
  { unit: 'week', label: 'Weekly' },
  { unit: 'month', label: 'Monthly' },
];

/** The fields for a rule, or for an event that doesn't repeat. With the start of a series, its day of the week counts as chosen. */
export function toRepeatDraft(rule?: RepeatRule | null, start?: Date): RepeatDraft {
  return {
    unit: rule?.unit ?? 'never',
    every: String(rule?.every ?? 1),
    days: rule?.days?.length ? [...rule.days] : rule?.unit === 'week' && start ? [start.getDay()] : null,
    ends: rule?.until ? 'until' : rule?.count ? 'count' : 'never',
    until: rule?.until ? dateKey(new Date(rule.until)) : '',
    count: String(rule?.count ?? 10),
  };
}

/** The days of the week that are chosen: the day of the start, while the user has chosen none. */
export function repeatDays(draft: RepeatDraft, start: Date | null): readonly number[] {
  return draft.days ?? (start && !Number.isNaN(start.getTime()) ? [start.getDay()] : []);
}

/** The draft with a day of the week switched on or off. */
export function toggleRepeatDay(draft: RepeatDraft, start: Date | null, day: number): RepeatDraft {
  const days = repeatDays(draft, start);
  return { ...draft, days: days.includes(day) ? days.filter(other => other !== day) : [...days, day].sort((a, b) => a - b) };
}

/** The days of the week in the order of the view, with their names. */
export function repeatDayChoices(weekStart: WeekStart = 0, locale = 'en-US'): { day: number; short: string; long: string }[] {
  const [short, long] = [weekdayNames(weekStart, locale, 'short'), weekdayNames(weekStart, locale, 'long')];
  return short.map((name, i) => ({ day: (weekStart + i) % 7, short: name, long: long[i] }));
}

function isWholeNumber(text: string): boolean {
  return /^\s*\d+\s*$/.test(text) && Number(text) >= 1 && Number(text) <= HIGHEST;
}

/** Checks the fields before the event is saved. Only those that count: an end that is not chosen is never wrong. */
export function validateRepeat(draft: RepeatDraft, startInDialog: Date | null): RepeatIssue[] {
  if (draft.unit === 'never') {
    return [];
  }
  // Without a start, that is the thing to say first.
  const start = startInDialog && !Number.isNaN(startInDialog.getTime()) ? startInDialog : null;
  const issues: RepeatIssue[] = [];
  if (!isWholeNumber(draft.every)) {
    issues.push({ code: 'every-wrong', field: 'every', message: `"Every" must be a whole number from 1 to ${HIGHEST}` });
  }
  if (draft.unit === 'week' && !repeatDays(draft, start).length && start) {
    issues.push({ code: 'days-required', field: 'days', message: 'Choose at least one day of the week' });
  }
  if (draft.ends === 'count' && !isWholeNumber(draft.count)) {
    issues.push({ code: 'count-wrong', field: 'count', message: `The number of times must be a whole number from 1 to ${HIGHEST}` });
  }
  if (draft.ends === 'until') {
    if (!draft.until) {
      issues.push({ code: 'until-required', field: 'until', message: 'The last day is required' });
    } else if (start && !issues.length && !lastOccurrence({ start, end: start, repeat: toRule(draft, start) })) {
      issues.push({ code: 'until-too-early', field: 'until', message: 'The last day is before the first event' });
    }
  }
  return issues;
}

function toRule(draft: RepeatDraft, start: Date): RepeatRule {
  const every = Number(draft.every);
  return {
    unit: draft.unit as RepeatUnit,
    ...(every > 1 ? { every } : {}),
    ...(draft.unit === 'week' ? { days: repeatDays(draft, start) } : {}),
    ...(draft.ends === 'until' ? { until: parseDateKey(draft.until) } : {}),
    ...(draft.ends === 'count' ? { count: Number(draft.count) } : {}),
  };
}

/** The rule that the fields describe, or `undefined` when the event doesn't repeat. Days that were left out stay left out. */
export function fromRepeatDraft(draft: RepeatDraft, start: Date, previous?: RepeatRule): RepeatRule | undefined {
  return draft.unit === 'never' ? undefined : {
    ...toRule(draft, start),
    ...(draft.unit === 'month' && previous?.dayOfMonth ? { dayOfMonth: previous.dayOfMonth } : {}),
    ...(previous?.except?.length ? { except: previous.except } : {}),
  };
}

/** "day", or "days" for more than one: the word after "Every 2". */
export function repeatUnitLabel(unit: RepeatUnit, every: string | number = 1): string {
  return Number(every) === 1 ? unit : `${unit}s`;
}

/**
 * A series in words: "Every week on Monday and Wednesday, 09:00 to 10:00, 6 times. The last one is
 * Wednesday, January 20, 2027." Empty for an event that doesn't repeat. When the first one is not on
 * the day of the start, it says that too.
 */
export function repeatSentence(event: RepeatingRange, locale = 'en-US'): string {
  const { repeat } = event;
  if (!repeat) {
    return '';
  }
  const start = new Date(event.start);
  const every = repeat.every ?? 1;
  let text = `Every ${every === 1 ? '' : `${every} `}${repeatUnitLabel(repeat.unit, every)}`;
  if (repeat.unit === 'week') {
    // From Monday on, whatever day the view starts on.
    const days = repeatDayChoices(1, locale).filter(({ day }) => (repeat.days?.length ? repeat.days : [start.getDay()]).includes(day));
    text += ` on ${new Intl.ListFormat(locale, { type: 'conjunction' }).format(days.map(day => day.long))}`;
  } else if (repeat.unit === 'month') {
    const day = repeat.dayOfMonth ?? start.getDate();
    text += ` on day ${day}${day > 28 ? ', or on the last day of a shorter month' : ''}`;
  }
  if (!event.allDay) {
    text += `, ${formatTime24(start, locale)} to ${formatTime24(new Date(event.end), locale)}`;
  }
  const last = lastOccurrence(event);
  text += repeat.count ? `, ${repeat.count} ${repeat.count === 1 ? 'time' : 'times'}.` : last || repeat.until ? '.' : ', without an end.';
  const [first] = repeat.unit === 'week' ? occurrencesBetween(event, startOfDay(start), new Date(start.getFullYear(), start.getMonth(), start.getDate() + 8)) : [];
  if (first && startOfDay(first.start) > startOfDay(start)) {
    text += ` The first one is ${formatLongDate(first.start, locale)}.`;
  }
  return last ? `${text} The last one is ${formatLongDate(last.start, locale)}.` : text;
}
