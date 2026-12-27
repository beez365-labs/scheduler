import { describe, expect, it } from 'vitest';
import { daySelection, slotSelection } from './selection.js';

describe('selection', () => {
  it('is the whole day, from midnight to midnight, also when the clocks change', () => {
    expect(daySelection(new Date(2026, 1, 28, 15, 20))).toEqual({ start: new Date(2026, 1, 28), end: new Date(2026, 2, 1) });
    // 29 March (Europe) and 4 October (Melbourne) 2026 don't have 24 hours.
    expect(daySelection(new Date(2026, 2, 29)).end).toEqual(new Date(2026, 2, 30));
    expect(daySelection(new Date(2026, 9, 4)).end).toEqual(new Date(2026, 9, 5));
  });

  it('is a time with the length of a new event', () => {
    expect(slotSelection(new Date(2026, 1, 18), 14 * 60 + 30, 60)).toEqual({
      start: new Date(2026, 1, 18, 14, 30),
      end: new Date(2026, 1, 18, 15, 30),
    });
    expect(slotSelection(new Date(2026, 1, 18), 23 * 60 + 30, 60).end).toEqual(new Date(2026, 1, 19, 0, 30));
  });
});
