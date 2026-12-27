import { describe, expect, it } from 'vitest';
import { layoutOverlaps } from './layout.js';
import { daySegments, eventDays, isLongEvent, layoutLongEvents, nextBarFocus } from './long-events.js';
import { barNavigationScenarios } from './testing/scenarios.js';
import { timelineDays } from './timeline.js';

const at = (day: number, h = 0, m = 0, s = 0) => new Date(2027, 1, day, h, m, s);
const event = (id: string, start: Date, end: Date, allDay?: boolean) => ({ id, start, end, allDay });
const week = timelineDays(at(10), 'week', 1); // 8 to 14 February 2027

describe('long events', () => {
  it('are whole days, and events of 24 hours or more', () => {
    expect(isLongEvent(event('whole day', at(9), at(9, 23, 59, 59), true))).toBe(true);
    expect(isLongEvent(event('24 hours', at(9, 14), at(10, 14)))).toBe(true);
    expect(isLongEvent(event('night shift', at(9, 22), at(10, 6)))).toBe(false);
  });

  it('do not cover the day after when they end at midnight', () => {
    expect(eventDays(event('a', at(9), at(11)))).toEqual({ first: at(9), last: at(10) });
    expect(eventDays(event('a', at(9), at(11, 0, 30)))).toEqual({ first: at(9), last: at(11) });
    expect(eventDays(event('no length', at(9), at(9)))).toEqual({ first: at(9), last: at(9) });
  });

  it('are bars over their days, in the first row that is free', () => {
    const bars = layoutLongEvents([
      event('conference', at(9), at(11, 23, 59, 59), true),
      event('training', at(12), at(12, 23, 59, 59), true),
      event('survey', at(8, 14), at(10, 11)),
      event('meeting', at(9, 9), at(9, 10)),
    ], week);
    expect(bars.map(b => [b.item.id, b.column, b.span, b.row])).toEqual([['survey', 0, 3, 0], ['conference', 1, 3, 1], ['training', 4, 1, 0]]);
  });

  it('know when they go on outside the days shown', () => {
    const items = [event('all month', at(1), at(28), true), event('last week', at(1), at(8)), event('next week', at(15), at(17))];
    expect(layoutLongEvents(items, week)).toEqual([
      { item: items[0], column: 0, span: 7, row: 0, continuesBefore: true, continuesAfter: true },
    ]);
    expect(layoutLongEvents(items, [at(10)])).toMatchObject([{ column: 0, span: 1 }]);
    expect(layoutLongEvents(items, [])).toEqual([]);
  });

  it('are right when the clocks change in the week', () => {
    // 28 March 2027 (Europe) and 4 April 2027 (Melbourne) don't have 24 hours.
    for (const day of [new Date(2027, 2, 28), new Date(2027, 3, 4)]) {
      const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 23, 59, 59);
      const [bar] = layoutLongEvents([event('two days', day, next, true)], timelineDays(day, 'week', 0));
      expect([bar.column, bar.span]).toEqual([0, 2]);
    }
  });
});

describe('day segments', () => {
  const night = event('night shift', at(11, 22), at(12, 6));

  it('cut a short event at midnight, with a part on each day', () => {
    expect(daySegments([night], at(11))).toEqual([{ item: night, start: at(11, 22), end: at(12) }]);
    expect(daySegments([night], at(12))).toEqual([{ item: night, start: at(12), end: at(12, 6) }]);
    expect(daySegments([night], at(13))).toEqual([]);
  });

  it('leave out long events, and those that ended at midnight', () => {
    expect(daySegments([event('survey', at(8, 14), at(10, 11)), event('late', at(8, 20), at(9))], at(9))).toEqual([]);
  });

  it('share the width only with events of the same time on that day', () => {
    const early = event('early', at(12, 5), at(12, 7));
    expect(layoutOverlaps(daySegments([night, early], at(12))).map(p => [p.item.item.id, p.column, p.columns])).toEqual([
      ['night shift', 0, 2], ['early', 1, 2],
    ]);
  });
});

describe('long events navigation: shared scenarios', () => {
  for (const s of barNavigationScenarios) {
    it(s.name, () => expect(nextBarFocus(s.focused, s.count, s.key)).toBe(s.expected));
  }

  it('ignores other keys', () => expect(nextBarFocus(0, 2, { key: 'Escape' })).toBeNull());
});
