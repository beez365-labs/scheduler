import { describe, expect, it } from 'vitest';
import { dateKey, parseDateKey } from './dates.js';
import { buildMonthGrid, itemsOnDay, itemsInPeriod } from './month-grid.js';

const d = parseDateKey;
const keys = (week: { date: Date }[]) => week.map(day => dateKey(day.date));

describe('buildMonthGrid', () => {
  it('fills whole weeks around the month, starting on Sunday', () => {
    // March 2026: Sunday 1 to Tuesday 31.
    const grid = buildMonthGrid(d('2026-03-10'), { today: d('2026-03-10') });
    expect(grid.length).toBe(5);
    expect(keys(grid[0])).toEqual(['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07']);
    expect(keys(grid[4])).toEqual(['2026-03-29', '2026-03-30', '2026-03-31', '2026-04-01', '2026-04-02', '2026-04-03', '2026-04-04']);
    expect(grid[4][3].isCurrentMonth).toBe(false);
    expect(grid.flat().filter(day => day.isToday).map(day => dateKey(day.date))).toEqual(['2026-03-10']);
  });

  it('starts weeks on Monday when asked', () => {
    const grid = buildMonthGrid(d('2026-03-10'), { weekStart: 1, today: d('2000-01-01') });
    expect(dateKey(grid[0][0].date)).toBe('2026-02-23');
    expect(dateKey(grid[0][6].date)).toBe('2026-03-01');
    expect(grid.length).toBe(6);
    expect(grid.flat().some(day => day.isToday)).toBe(false);
  });

  it('uses four weeks when the month fits exactly', () => {
    // February 2026 starts on Sunday and has 28 days.
    expect(buildMonthGrid(d('2026-02-01'), { today: d('2026-02-01') }).length).toBe(4);
  });

  it('always has seven days a week and each day once', () => {
    for (let month = 0; month < 12; month++) {
      for (const weekStart of [0, 1, 6] as const) {
        const days = buildMonthGrid(new Date(2026, month, 1), { weekStart }).flat();
        expect(days.length % 7).toBe(0);
        expect(new Set(days.map(day => dateKey(day.date))).size).toBe(days.length);
      }
    }
  });
});

describe('itemsOnDay', () => {
  const items = [
    { id: 'morning', start: new Date(2026, 1, 10, 9), end: new Date(2026, 1, 10, 10) },
    { id: 'overnight', start: new Date(2026, 1, 9, 22), end: new Date(2026, 1, 10, 2) },
    { id: 'next day', start: new Date(2026, 1, 11, 9), end: new Date(2026, 1, 11, 10) },
    { id: 'from a string', start: '2026-02-10T12:00:00', end: '2026-02-10T13:00:00' },
  ];

  it('includes items that overlap the day, including those that start the day before', () => {
    expect(itemsOnDay(items, d('2026-02-10')).map(item => item.id)).toEqual(['morning', 'overnight', 'from a string']);
    expect(itemsOnDay(items, d('2026-02-11')).map(item => item.id)).toEqual(['next day']);
  });
});

describe('items in a period', () => {
  it('are those that overlap it, by start time', () => {
    const item = (id: string, from: number, to: number) => ({ id, start: new Date(2026, 1, from, 9), end: new Date(2026, 1, to, 10) });
    const items = [item('last day', 21, 21), item('after', 22, 22), item('from before', 13, 15), item('before', 14, 14), item('first day', 15, 15)];
    const week = { start: new Date(2026, 1, 15), end: new Date(2026, 1, 22) };
    expect(itemsInPeriod(items, week).map(i => i.id)).toEqual(['from before', 'first day', 'last day']);
  });
});
