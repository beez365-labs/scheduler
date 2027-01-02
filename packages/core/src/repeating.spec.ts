import { describe, expect, it } from 'vitest';
import { dateKey } from './dates.js';
import { eventLabel, longEventLabel } from './labels.js';
import { expandRepeating, lastOccurrence, occurrencesBetween, RepeatRule } from './repeating.js';

const at = (month: number, day: number, h = 0, m = 0, year = 2027) => new Date(year, month - 1, day, h, m);
/** Monday 4 January 2027, 09:00 to 10:00. */
const training = { start: at(1, 4, 9), end: at(1, 4, 10) };
const days = (repeat: RepeatRule, event: { start: Date; end: Date; allDay?: boolean } = training, from = at(1, 1), to = at(2, 1)) =>
  occurrencesBetween({ ...event, repeat }, from, to).map(({ start }) => dateKey(start).slice(5));

describe('every day, week or month', () => {
  it('repeats every day, and every few days', () => {
    expect(days({ unit: 'day', count: 3 })).toEqual(['01-04', '01-05', '01-06']);
    expect(days({ unit: 'day', every: 10 })).toEqual(['01-04', '01-14', '01-24']);
  });

  it('repeats on the same day of the week', () => {
    expect(days({ unit: 'week' })).toEqual(['01-04', '01-11', '01-18', '01-25']);
    expect(days({ unit: 'week', every: 2 })).toEqual(['01-04', '01-18']);
  });

  it('repeats on chosen days of the week, in any order', () => {
    expect(days({ unit: 'week', days: [3, 1], count: 6 })).toEqual(['01-04', '01-06', '01-11', '01-13', '01-18', '01-20']);
    expect(days({ unit: 'week', every: 2, days: [1, 0] })).toEqual(['01-04', '01-10', '01-18', '01-24']);
  });

  it('begins on the first chosen day after the start', () => {
    expect(days({ unit: 'week', days: [1, 5], count: 3 }, { start: at(1, 6, 9), end: at(1, 6, 10) })).toEqual(['01-08', '01-11', '01-15']);
  });

  it('repeats every month, on the last day when the month is shorter', () => {
    const end = { start: at(1, 31, 9), end: at(1, 31, 10) };
    expect(days({ unit: 'month', count: 5 }, end, at(1, 1), at(12, 31))).toEqual(['01-31', '02-28', '03-31', '04-30', '05-31']);
    expect(days({ unit: 'month', every: 3 }, training, at(1, 1), at(12, 31))).toEqual(['01-04', '04-04', '07-04', '10-04']);
  });
});

describe('the end', () => {
  it('ends on a day, with that day', () => {
    expect(days({ unit: 'week', until: at(1, 18) })).toEqual(['01-04', '01-11', '01-18']);
    expect(days({ unit: 'week', until: at(1, 17) })).toEqual(['01-04', '01-11']);
  });

  it('counts from the first one, also when the days shown are later', () => {
    const repeat: RepeatRule = { unit: 'week', days: [1, 3], count: 6 };
    expect(days(repeat, training, at(1, 18), at(2, 1))).toEqual(['01-18', '01-20']);
  });

  it('ends at the first of a day and a number', () => {
    expect(days({ unit: 'day', until: at(1, 6), count: 9 })).toEqual(['01-04', '01-05', '01-06']);
    expect(days({ unit: 'day', until: at(1, 20), count: 2 })).toEqual(['01-04', '01-05']);
  });

  it('knows the last one', () => {
    const last = (repeat: RepeatRule) => lastOccurrence({ ...training, repeat });
    expect(last({ unit: 'week', days: [1, 3], count: 6 })).toEqual({ start: at(1, 20, 9), end: at(1, 20, 10) });
    expect(last({ unit: 'week', days: [1, 3], count: 6, except: [at(1, 20)] })!.start).toEqual(at(1, 18, 9));
    expect(last({ unit: 'month', every: 2, until: at(6, 30) })!.start).toEqual(at(5, 4, 9));
    expect(last({ unit: 'day' })).toBeNull();
    expect(last({ unit: 'day', count: 1, except: [at(1, 4)] })).toBeNull();
    expect(lastOccurrence(training)).toEqual(training);
  });
});

describe('special cases', () => {
  it('leaves days out, and they still count', () => {
    expect(days({ unit: 'day', count: 4, except: [at(1, 5, 9), at(1, 6)] })).toEqual(['01-04', '01-07']);
  });

  it('keeps the time on the clock and the length over a whole year', () => {
    const all = occurrencesBetween({ ...training, repeat: { unit: 'day' } }, at(1, 1), at(1, 1, 0, 0, 2028));
    expect(all).toHaveLength(362);
    expect(all.every(({ start, end }) => start.getHours() === 9 && end.getTime() - start.getTime() === 3_600_000)).toBe(true);
  });

  it('finds one that began before the days shown', () => {
    const night = { start: at(1, 4, 22), end: at(1, 5, 6) };
    expect(days({ unit: 'day' }, night, at(1, 10), at(1, 11))).toEqual(['01-09', '01-10']);
    const course = { start: at(1, 4), end: new Date(2027, 0, 6, 23, 59, 59), allDay: true };
    expect(days({ unit: 'week' }, course, at(1, 13), at(1, 14))).toEqual(['01-11']);
    const found = occurrencesBetween({ ...course, repeat: { unit: 'week' } }, at(1, 13), at(1, 14));
    expect(found[0].end).toEqual(new Date(2027, 0, 13, 23, 59, 59));
  });

  it('has nothing before the start, and only what touches the days shown', () => {
    expect(days({ unit: 'day' }, training, at(1, 1), at(1, 4))).toEqual([]);
    expect(days({ unit: 'day' }, training, at(1, 5, 10), at(1, 6, 9))).toEqual([]);
  });

  it('is quick far from the start', () => {
    const began = performance.now();
    expect(days({ unit: 'day' }, training, at(1, 1, 0, 0, 2127), at(1, 3, 0, 0, 2127))).toEqual(['01-01', '01-02']);
    expect(performance.now() - began).toBeLessThan(50);
  });

  it('keeps showing the event when the rule is wrong, and reads dates from text', () => {
    expect(days({ unit: 'week', every: 0, days: [9], count: 0 })).toEqual(['01-04']);
    const text = { start: training.start.toISOString(), end: training.end.toISOString() } as unknown as typeof training;
    expect(days({ unit: 'day', count: 2, until: at(1, 9).toISOString() as unknown as Date }, text)).toEqual(['01-04', '01-05']);
  });
});

it('gives every event of a series its own id', () => {
  const one = { id: 'visit', ...training };
  const series = { id: 'training', title: 'Training', ...training, repeat: { unit: 'day', count: 2 } as RepeatRule };
  const [first, second, third] = expandRepeating([one, series], at(1, 1), at(2, 1));
  expect(first).toBe(one);
  expect(second).toMatchObject({ id: 'training@2027-01-04', seriesId: 'training', title: 'Training', occurrence: at(1, 4, 9) });
  expect(eventLabel(series)).toBe('Event: Training from 09:00 to 10:00, repeats');
  expect(eventLabel({ ...one, title: 'Visit' })).toBe('Event: Visit from 09:00 to 10:00');
  expect(longEventLabel({ ...one, title: 'Course', allDay: true, seriesId: 'course' } as never)).toBe('Event: Course, all day, Monday, January 4, 2027, repeats');
  const alone = [one];
  expect(expandRepeating(alone, at(1, 1), at(2, 1))).toBe(alone);
  expect(third).toMatchObject({ id: 'training@2027-01-05', start: at(1, 5, 9), end: at(1, 5, 10), occurrence: at(1, 5, 9) });
});
