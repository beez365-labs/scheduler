import { describe, expect, it } from 'vitest';
import { dateKey, parseDateKey } from './dates.js';
import { periodRange, periodStepLabel, periodTitle, schedulerReducer, stepPeriod } from './period.js';

const d = parseDateKey;

describe('period', () => {
  it('steps by a month, keeping the day or using the last day of a shorter month', () => {
    expect(dateKey(stepPeriod(d('2026-01-31'), 'month', 1))).toBe('2026-02-28');
    expect(dateKey(stepPeriod(d('2026-03-31'), 'month', -1))).toBe('2026-02-28');
    expect(dateKey(stepPeriod(d('2026-12-15'), 'month', 1))).toBe('2027-01-15');
  });

  it('steps by a week in the week and list views, and by a day in the day view', () => {
    expect(dateKey(stepPeriod(d('2026-12-15'), 'week', 1))).toBe('2026-12-22');
    expect(dateKey(stepPeriod(d('2026-12-15'), 'list', -1))).toBe('2026-12-08');
    expect(dateKey(stepPeriod(d('2026-12-31'), 'day', 1))).toBe('2027-01-01');
  });

  it('gives the days each view covers', () => {
    const month = periodRange(d('2026-02-10'), 'month');
    expect([dateKey(month.start), dateKey(month.end)]).toEqual(['2026-02-01', '2026-03-01']);
    const week = periodRange(d('2026-12-15'), 'week', 1);
    expect([dateKey(week.start), dateKey(week.end)]).toEqual(['2026-12-14', '2026-12-21']);
    const day = periodRange(new Date(2026, 11, 15, 13), 'day');
    expect([dateKey(day.start), dateKey(day.end)]).toEqual(['2026-12-15', '2026-12-16']);
  });

  it('writes the toolbar title for each view', () => {
    const date = d('2026-12-15');
    expect(periodTitle(date, 'month')).toBe('December 2026');
    expect(periodTitle(date, 'week')).toBe('Dec 13 - Dec 19, 2026');
    expect(periodTitle(date, 'week', { weekStart: 1 })).toBe('Dec 14 - Dec 20, 2026');
    expect(periodTitle(date, 'day')).toBe('Tuesday, December 15, 2026');
    expect(periodTitle(date, 'list')).toBe('Week of December 13, 2026');
    expect(periodTitle(date, 'month', { locale: 'de-DE' })).toBe('Dezember 2026');
  });

  it('names the previous and next periods for the toolbar buttons', () => {
    const date = d('2026-12-15');
    expect(periodStepLabel(date, 'month', -1)).toBe('November');
    expect(periodStepLabel(date, 'month', 1)).toBe('January');
    expect(periodStepLabel(date, 'week', 1)).toBe('Dec 20');
    expect(periodStepLabel(date, 'week', 1, { weekStart: 1 })).toBe('Dec 21');
    expect(periodStepLabel(date, 'day', -1)).toBe('Mon, Dec 14');
  });
});

describe('schedulerReducer', () => {
  const start = { view: 'month' as const, date: d('2026-01-31') };

  it('moves through months without skipping one', () => {
    const next = schedulerReducer(start, { type: 'next' });
    expect(dateKey(next.date)).toBe('2026-02-28');
    expect(dateKey(schedulerReducer(next, { type: 'next' }).date)).toBe('2026-03-28');
  });

  it('changes view, goes to a date and goes to today', () => {
    const week = schedulerReducer(start, { type: 'setView', view: 'week' });
    expect(week.view).toBe('week');
    expect(dateKey(schedulerReducer(week, { type: 'previous' }).date)).toBe('2026-01-24');
    expect(dateKey(schedulerReducer(week, { type: 'goToDate', date: d('2026-07-01') }).date)).toBe('2026-07-01');
    expect(dateKey(schedulerReducer(week, { type: 'today', today: new Date(2026, 11, 15, 13) }).date)).toBe('2026-12-15');
  });

  it('returns the same state when nothing changes, and never changes the state given', () => {
    expect(schedulerReducer(start, { type: 'setView', view: 'month' })).toBe(start);
    schedulerReducer(start, { type: 'next' });
    expect(dateKey(start.date)).toBe('2026-01-31');
  });
});
