import { describe, expect, it } from 'vitest';
import { dateKey, parseDateKey } from './dates.js';
import { eventKeyAction, monthFocusAfterChange, nextListFocus, nextMonthFocus, nextTimelineFocus, timelineFocusAfterChange } from './navigation.js';
import { timelineDays } from './timeline.js';
import { eventKeyScenarios, listNavigationScenarios, monthNavigationScenarios, timelineNavigationScenarios } from './testing/index.js';

const d = parseDateKey;

describe('month navigation: shared scenarios', () => {
  for (const s of monthNavigationScenarios) {
    it(s.name, () => {
      const move = nextMonthFocus(d(s.focused), d(s.shown), s.key, s.weekStart);
      expect(move && dateKey(move.date)).toBe(s.expected);
      expect(move?.periodChanged).toBe(s.periodChanged);
    });
  }
});

describe('month navigation', () => {
  it('ignores keys it does not handle', () => {
    expect(nextMonthFocus(d('2026-02-10'), d('2026-02-10'), { key: 'Enter' })).toBeNull();
    expect(nextMonthFocus(d('2026-02-10'), d('2026-02-10'), { key: 'a' })).toBeNull();
  });

  it('keeps the Tab stop in the month shown after the month changes from outside', () => {
    const today = d('2026-12-15');
    // Still shown: unchanged.
    expect(dateKey(monthFocusAfterChange(d('2026-02-20'), d('2026-02-01'), today))).toBe('2026-02-20');
    // Today's month: today.
    expect(dateKey(monthFocusAfterChange(d('2026-02-20'), d('2026-12-01'), today))).toBe('2026-12-15');
    // Another month: same day, or the last day of a shorter month.
    expect(dateKey(monthFocusAfterChange(d('2026-01-20'), d('2026-03-01'), today))).toBe('2026-03-20');
    expect(dateKey(monthFocusAfterChange(d('2026-01-31'), d('2026-02-01'), today))).toBe('2026-02-28');
  });
});

describe('timeline navigation: shared scenarios', () => {
  for (const s of timelineNavigationScenarios) {
    it(s.name, () => {
      const days = timelineDays(d(s.shown), s.view, s.weekStart);
      const move = nextTimelineFocus(
        { date: d(s.focused.date), slotIndex: s.focused.slotIndex },
        s.key,
        { view: s.view, days, slotCount: 48 }
      );
      expect(move && { date: dateKey(move.date), slotIndex: move.slotIndex }).toEqual(s.expected);
      expect(move?.periodChanged).toBe(s.periodChanged);
    });
  }
});

describe('timeline navigation', () => {
  const days = timelineDays(d('2026-02-18'), 'week');

  it('ignores keys it does not handle, including Enter', () => {
    expect(nextTimelineFocus({ date: d('2026-02-18'), slotIndex: 3 }, { key: 'Enter' }, { view: 'week', days, slotCount: 48 })).toBeNull();
  });

  it('treats Cmd like Ctrl, for Mac keyboards', () => {
    const move = nextTimelineFocus({ date: d('2026-02-18'), slotIndex: 20 }, { key: 'End', metaKey: true }, { view: 'week', days, slotCount: 48 });
    expect(move?.slotIndex).toBe(47);
  });

  it('keeps the same weekday and slot when the week changes from outside', () => {
    const nextWeek = timelineDays(d('2026-02-25'), 'week');
    const focus = timelineFocusAfterChange({ date: d('2026-02-18'), slotIndex: 20 }, nextWeek, 48);
    expect(dateKey(focus.date)).toBe('2026-02-25');
    expect(focus.slotIndex).toBe(20);
  });

  it('keeps the slot within the day when there are fewer slots', () => {
    expect(timelineFocusAfterChange({ date: d('2026-02-18'), slotIndex: 90 }, days, 48).slotIndex).toBe(47);
  });
});

describe('event keys: shared scenarios', () => {
  for (const s of eventKeyScenarios) {
    it(s.name, () => expect(eventKeyAction(s.key)).toBe(s.expected));
  }
});

describe('list navigation: shared scenarios', () => {
  for (const s of listNavigationScenarios) {
    it(s.name, () => expect(nextListFocus(s.focused, s.count, s.key)).toBe(s.expected));
  }
});

describe('list navigation', () => {
  it('ignores keys it does not handle, and stays at 0 in an empty list', () => {
    expect(nextListFocus(1, 3, { key: 'Enter' })).toBeNull();
    expect(nextListFocus(0, 0, { key: 'ArrowDown' })).toBe(0);
  });
});
