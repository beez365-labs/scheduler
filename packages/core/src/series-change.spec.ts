import { describe, expect, it } from 'vitest';
import { dateKey } from './dates.js';
import { expandRepeating, occurrencesBefore, RepeatRule } from './repeating.js';
import { repeatSentence } from './repeat-draft.js';
import { applySeriesChange, changeSeries, deleteFromSeries, isSameRule, SeriesItem, seriesScopes, undoSeriesChange } from './series-change.js';

type Item = SeriesItem & { title: string };
const at = (month: number, day: number, h = 0, m = 0) => new Date(2027, month - 1, day, h, m);
/** Mondays and Wednesdays from 4 January 2027, 09:00 to 10:00, 6 times: 4, 6, 11, 13, 18 and 20. */
const training: Item = { id: 'training', title: 'Training', start: at(1, 4, 9), end: at(1, 4, 10), repeat: { unit: 'week', days: [1, 3], count: 6 } };
const show = (events: readonly Item[], to = at(3, 1)) =>
  [...expandRepeating(events, at(1, 1), to)].sort((a, b) => a.start.getTime() - b.start.getTime())
    .map(({ title, start }) => `${title} ${dateKey(start).slice(5)} ${start.getHours()}`);
/** The one on a day, with changes of the user. */
const one = (day: Date, changes: Partial<Item> = {}, events: readonly Item[] = [training]): Item =>
  ({ ...expandRepeating(events, at(1, 1), at(6, 1)).find(({ start }) => dateKey(start) === dateKey(day))!, ...changes });
const days = (...list: string[]) => list.map(day => `Training ${day} 9`);

describe('only this one', () => {
  it('leaves it out of the series, and adds it alone', () => {
    const change = changeSeries(training, one(at(1, 13), { start: at(1, 14, 14), end: at(1, 14, 15) }), 'one', 'new');
    expect(change).toMatchObject({ action: 'update', scope: 'one', seriesId: 'training', occurrence: at(1, 13, 9), delete: [] });
    expect(change.update[0].repeat!.except).toEqual([at(1, 13)]);
    expect(change.create).toEqual([{ id: 'new', title: 'Training', start: at(1, 14, 14), end: at(1, 14, 15), seriesId: 'training', occurrence: at(1, 13, 9) }]);
    expect(show(applySeriesChange([training], change))).toEqual([...days('01-04', '01-06', '01-11'), 'Training 01-14 14', ...days('01-18', '01-20')]);
  });

  it('is deleted alone, and the last one takes the series with it', () => {
    const change = deleteFromSeries(training, at(1, 6, 9), 'one');
    expect(change).toMatchObject({ action: 'delete', create: [], delete: [] });
    expect(show(applySeriesChange([training], change))).toEqual(days('01-04', '01-11', '01-13', '01-18', '01-20'));
    const last = { ...training, repeat: { unit: 'day', count: 1 } as RepeatRule };
    expect(deleteFromSeries(last, at(1, 4, 9), 'one')).toMatchObject({ update: [], delete: ['training'] });
    expect(deleteFromSeries({ ...training, repeat: { unit: 'day' } }, at(1, 4, 9), 'one').update).toHaveLength(1);
  });
});

describe('all of them', () => {
  it('gets the new text, time and length, and the first one stays the first', () => {
    const change = changeSeries(training, one(at(1, 13), { title: 'Course', start: at(1, 13, 14), end: at(1, 13, 16) }), 'all', 'new');
    expect(change.update).toEqual([{ ...training, title: 'Course', start: at(1, 4, 14), end: at(1, 4, 16) }]);
    expect([change.create, change.delete]).toEqual([[], []]);
  });

  it('moves every one by as many days, with the end and those that are left out', () => {
    const series = { ...training, repeat: { unit: 'week', days: [1, 3], until: at(1, 20), except: [at(1, 6)] } as RepeatRule };
    const change = changeSeries(series, one(at(1, 13), { start: at(1, 14, 9), end: at(1, 14, 10) }, [series]), 'all', 'new');
    expect(show(change.update)).toEqual(days('01-05', '01-12', '01-14', '01-19', '01-21'));
  });

  it('takes a new rule, or stays once where it is open', () => {
    const daily = changeSeries(training, one(at(1, 13), { repeat: { unit: 'day', count: 3 } }), 'all', 'new');
    expect(show(daily.update)).toEqual(days('01-04', '01-05', '01-06'));
    const once = changeSeries(training, one(at(1, 13), { repeat: undefined }), 'all', 'new');
    expect(once.update).toEqual([{ id: 'training', title: 'Training', start: at(1, 13, 9), end: at(1, 13, 10) }]);
  });

  it('is deleted with those that were changed alone', () => {
    const alone: Item = { id: 'alone', title: 'Alone', start: at(1, 14, 9), end: at(1, 14, 10), seriesId: 'training', occurrence: at(1, 13, 9) };
    const other: Item = { id: 'other', title: 'Other', start: at(1, 14, 9), end: at(1, 14, 10) };
    expect(applySeriesChange([training, alone, other], deleteFromSeries(training, at(1, 6, 9), 'all', [training, alone, other]))).toEqual([other]);
  });
});

describe('this one and all after it', () => {
  it('ends the series before it, and goes on as a new one with what is left of the number', () => {
    const change = changeSeries(training, one(at(1, 13), { title: 'Course', start: at(1, 13, 14), end: at(1, 13, 15) }), 'following', 'new');
    expect(change.update).toEqual([{ ...training, repeat: { unit: 'week', days: [1, 3], until: at(1, 12) } }]);
    expect(change.create).toEqual([{ id: 'new', title: 'Course', start: at(1, 13, 14), end: at(1, 13, 15), repeat: { unit: 'week', days: [1, 3], count: 3 } }]);
    expect(show(applySeriesChange([training], change))).toEqual([...days('01-04', '01-06', '01-11'), 'Course 01-13 14', 'Course 01-18 14', 'Course 01-20 14']);
  });

  it('counts those that are left out, and keeps the later ones left out', () => {
    const series = { ...training, repeat: { ...training.repeat!, except: [at(1, 6), at(1, 18)] } };
    const change = changeSeries(series, one(at(1, 13), { title: 'Course' }, [series]), 'following', 'new');
    expect(show(applySeriesChange([series], change))).toEqual([...days('01-04', '01-11'), 'Course 01-13 9', 'Course 01-20 9']);
  });

  it('takes along those that were changed alone later', () => {
    const alone = (id: string, occurrence: Date): Item => ({ id, title: id, start: occurrence, end: occurrence, seriesId: 'training', occurrence });
    const events = [training, alone('early', at(1, 6, 9)), alone('late', at(1, 18, 9))];
    expect(changeSeries(training, one(at(1, 13)), 'following', 'new', events).update.slice(1)).toEqual([{ ...events[2], seriesId: 'new' }]);
    expect(deleteFromSeries(training, at(1, 13, 9), 'following', events).delete).toEqual(['late']);
  });

  it('changes all when it is the first one', () => {
    expect(changeSeries(training, one(at(1, 4), { title: 'Course' }), 'following', 'new')).toMatchObject({ update: [{ id: 'training', title: 'Course' }], create: [] });
    expect(deleteFromSeries(training, at(1, 4, 9), 'following')).toMatchObject({ update: [], delete: ['training'] });
  });

  it('goes back to the 31st after a short month', () => {
    const monthly: Item = { ...training, start: at(1, 31, 9), end: at(1, 31, 10), repeat: { unit: 'month' } };
    const change = changeSeries(monthly, one(at(2, 28), { title: 'Course' }, [monthly]), 'following', 'new');
    expect(show(change.create, at(5, 1))).toEqual(['Course 02-28 9', 'Course 03-31 9', 'Course 04-30 9']);
    expect(repeatSentence(change.create[0])).toContain('on day 31, or on the last day');
  });

  it('is deleted, and the ones before it stay', () => {
    expect(show(applySeriesChange([training], deleteFromSeries(training, at(1, 13, 9), 'following')))).toEqual(days('01-04', '01-06', '01-11'));
  });
});

describe('taking a change back', () => {
  const alone: Item = { id: 'alone', title: 'Alone', start: at(1, 19, 9), end: at(1, 19, 10), seriesId: 'training', occurrence: at(1, 18, 9) };
  const before = [training, alone];

  it('gives the list from before, whatever was chosen', () => {
    for (const scope of ['one', 'following', 'all'] as const) {
      for (const day of [at(1, 4), at(1, 13)]) {
        const moved = changeSeries(training, one(day, { start: at(1, 14, 14), end: at(1, 14, 15) }), scope, 'new', before);
        const now = applySeriesChange(before, moved);
        expect(now).not.toEqual(before);
        expect(applySeriesChange(now, undoSeriesChange(moved, before, now)!)).toEqual(before);
      }
    }
  });

  it('is not possible when the added event is not there', () => {
    const moved = changeSeries(training, one(at(1, 13), { start: at(1, 14, 9) }), 'one', 'new', before);
    expect(undoSeriesChange(moved, before, before)).toBeNull();
  });
});

describe('the question', () => {
  const scopes = (day: Date, changes?: Partial<Item>) => seriesScopes(training, day, changes && one(day, changes)).map(({ scope }) => scope);

  it('has only answers that mean something', () => {
    expect(scopes(at(1, 13, 9))).toEqual(['one', 'following', 'all']);
    expect(scopes(at(1, 4, 9))).toEqual(['one', 'all']);
    expect(scopes(at(1, 13, 9), { title: 'Course' })).toEqual(['one', 'following', 'all']);
    expect(scopes(at(1, 13, 9), { repeat: { unit: 'day' } })).toEqual(['following', 'all']);
    expect(scopes(at(1, 13, 9), { repeat: undefined })).toEqual(['following', 'all']);
    // It would end before this one.
    expect(scopes(at(1, 13, 9), { repeat: { unit: 'day', until: at(1, 10) } })).toEqual(['all']);
  });

  it('knows a new rule', () => {
    const start = at(1, 4);
    expect(isSameRule({ unit: 'week' }, { unit: 'week', every: 1, days: [1], except: [start] }, start)).toBe(true);
    expect(isSameRule({ unit: 'week' }, { unit: 'week', days: [2] }, start)).toBe(false);
    expect(isSameRule({ unit: 'week' }, undefined, start)).toBe(false);
  });
});

it('counts the ones before a day like a list of them, for many rules', () => {
  const rules: RepeatRule[] = [
    { unit: 'day' }, { unit: 'day', every: 3 }, { unit: 'week' }, { unit: 'week', every: 2, days: [0, 1, 5] }, { unit: 'week', days: [3] },
    { unit: 'month' }, { unit: 'month', every: 2, dayOfMonth: 31 },
  ];
  for (const start of [at(1, 4, 9), at(1, 31, 9), at(2, 28, 9)]) {
    for (const repeat of rules) {
      const all = expandRepeating([{ ...training, start, end: start, repeat }], at(1, 1), at(12, 1)).map(event => event.start);
      for (let day = at(1, 1); day < at(11, 1); day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)) {
        expect(occurrencesBefore({ start, end: start, repeat }, day), `${JSON.stringify(repeat)} ${start} ${day}`).toBe(all.filter(other => other < day).length);
      }
    }
  }
});
