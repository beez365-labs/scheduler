import { describe, expect, it } from 'vitest';
import { RepeatRule } from './repeating.js';
import { fromRepeatDraft, RepeatDraft, repeatDayChoices, repeatDays, repeatSentence, toggleRepeatDay, toRepeatDraft, validateRepeat } from './repeat-draft.js';

/** Monday 4 January 2027, 09:00. */
const start = new Date(2027, 0, 4, 9);
const end = new Date(2027, 0, 4, 10);
const draft = (changes: Partial<RepeatDraft>): RepeatDraft => ({ ...toRepeatDraft(), unit: 'week', ...changes });
const codes = (changes: Partial<RepeatDraft>) => validateRepeat(draft(changes), start).map(issue => issue.code);

describe('the fields and the rule', () => {
  it('makes a rule, with only what was chosen', () => {
    expect(fromRepeatDraft(toRepeatDraft(), start)).toBeUndefined();
    expect(fromRepeatDraft(draft({}), start)).toEqual({ unit: 'week', days: [1] });
    expect(fromRepeatDraft(draft({ unit: 'day', every: '3', ends: 'until', until: '2027-03-31' }), start)).toEqual({ unit: 'day', every: 3, until: new Date(2027, 2, 31) });
  });

  it('gives the same rule back', () => {
    const rules: RepeatRule[] = [
      { unit: 'week', every: 2, days: [1, 3], count: 6, except: [start] },
      { unit: 'month', until: new Date(2027, 5, 30) },
      { unit: 'day' },
    ];
    for (const rule of rules) {
      expect(fromRepeatDraft(toRepeatDraft(rule), start, rule)).toEqual(rule);
    }
  });

  it('follows the day of the start until a day is chosen', () => {
    const tuesday = new Date(2027, 0, 5);
    expect(repeatDays(draft({}), tuesday)).toEqual([2]);
    const chosen = toggleRepeatDay(draft({}), start, 3);
    expect(repeatDays(chosen, tuesday)).toEqual([1, 3]);
    expect(toggleRepeatDay(chosen, start, 1).days).toEqual([3]);
  });

  it('lists the days from the first day of the view', () => {
    expect(repeatDayChoices(1).map(({ day }) => day)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(repeatDayChoices()[0]).toEqual({ day: 0, short: 'Sun', long: 'Sunday' });
  });
});

describe('what can be wrong', () => {
  it('needs whole numbers, a day, and an end that is not too early', () => {
    expect(codes({})).toEqual([]);
    for (const every of ['', '0', '1.5', '-2', '1000', 'x']) {
      expect(codes({ every })).toEqual(['every-wrong']);
    }
    expect(codes({ days: [] })).toEqual(['days-required']);
    expect(codes({ ends: 'count', count: '0' })).toEqual(['count-wrong']);
    expect(codes({ ends: 'until' })).toEqual(['until-required']);
    expect(codes({ ends: 'until', until: '2027-01-03' })).toEqual(['until-too-early']);
    expect(codes({ ends: 'until', until: '2027-01-05', days: [5] })).toEqual(['until-too-early']);
    expect(codes({ ends: 'until', until: '2027-01-04' })).toEqual([]);
  });

  it('does not look at what is not chosen', () => {
    expect(codes({ count: 'x', until: '' })).toEqual([]);
    expect(codes({ unit: 'day', days: [] })).toEqual([]);
    expect(codes({ unit: 'never', every: '' })).toEqual([]);
    expect(validateRepeat(draft({ ends: 'until', until: '2027-01-01' }), new Date(NaN))).toEqual([]);
  });
});

describe('the sentence', () => {
  const say = (repeat: RepeatRule, event = {}) => repeatSentence({ start, end, ...event, repeat });

  it('says the days, the time and the end', () => {
    expect(say({ unit: 'week', days: [3, 1], count: 6 }))
      .toBe('Every week on Monday and Wednesday, 09:00 to 10:00, 6 times. The last one is Wednesday, January 20, 2027.');
    expect(say({ unit: 'day' })).toBe('Every day, 09:00 to 10:00, without an end.');
    expect(say({ unit: 'day', every: 2, until: new Date(2027, 0, 7) })).toBe('Every 2 days, 09:00 to 10:00. The last one is Wednesday, January 6, 2027.');
    expect(say({ unit: 'week' }, { allDay: true })).toBe('Every week on Monday, without an end.');
    expect(repeatSentence({ start, end })).toBe('');
  });

  it('says the day of the month', () => {
    expect(say({ unit: 'month' })).toBe('Every month on day 4, 09:00 to 10:00, without an end.');
    expect(say({ unit: 'month', every: 3, count: 1 }, { start: new Date(2027, 0, 31, 9), end: new Date(2027, 0, 31, 10) }))
      .toBe('Every 3 months on day 31, or on the last day of a shorter month, 09:00 to 10:00, 1 time. The last one is Sunday, January 31, 2027.');
  });

  it('says it when the first one is later than the start', () => {
    expect(say({ unit: 'week', days: [5] })).toBe('Every week on Friday, 09:00 to 10:00, without an end. The first one is Friday, January 8, 2027.');
  });
});
