import { describe, expect, it } from 'vitest';
import { parseDateKey } from './dates.js';
import { eventBox, isBusinessSlot, isCurrentSlot, itemsInSlot, itemsStartingInSlot, layoutOverlaps, minutesOfDay, roundToNearestMinutes } from './layout.js';

const d = parseDateKey;
const at = (h: number, m = 0) => new Date(2026, 1, 18, h, m);

describe('layout', () => {
  const meeting = { id: 'meeting', start: at(10, 15), end: at(11, 45) };
  const lunch = { id: 'lunch', start: at(12), end: at(13) };
  const items = [meeting, lunch];
  const day = d('2026-02-18');

  it('finds the items that start in a slot, so each is drawn once', () => {
    expect(itemsStartingInSlot(items, day, 10 * 60, 30).map(i => i.id)).toEqual(['meeting']);
    expect(itemsStartingInSlot(items, day, 10 * 60 + 30, 30)).toEqual([]);
    expect(itemsStartingInSlot(items, d('2026-02-19'), 10 * 60, 30)).toEqual([]);
  });

  it('finds the items that overlap a slot', () => {
    expect(itemsInSlot(items, day, 11 * 60, 30).map(i => i.id)).toEqual(['meeting']);
    expect(itemsInSlot(items, day, 11 * 60 + 45, 30).map(i => i.id)).toEqual(['lunch']); // 11:45 to 12:15
    expect(itemsInSlot(items, day, 13 * 60, 30)).toEqual([]); // lunch ends as this slot starts
    expect(itemsInSlot(items, day, 12 * 60, 30).map(i => i.id)).toEqual(['lunch']);
  });

  it('places an item in its first slot, 60 pixels a slot by default', () => {
    // Starts 15 minutes into a 30-minute slot; lasts 90 minutes.
    expect(eventBox(meeting, 10 * 60, 30)).toEqual({ top: 30, height: 176 });
    expect(eventBox(lunch, 12 * 60, 30, { slotHeight: 40, gap: 0 })).toEqual({ top: 0, height: 80 });
  });

  it('never draws an item smaller than the minimum height', () => {
    expect(eventBox({ start: at(9), end: at(9, 5) }, 9 * 60, 30).height).toBe(20);
  });

  it('marks business hours on business days only', () => {
    const hours = { start: '09:00', end: '17:00' };
    expect(isBusinessSlot(day, 9 * 60, hours)).toBe(true);
    expect(isBusinessSlot(day, 16 * 60 + 30, hours)).toBe(true);
    expect(isBusinessSlot(day, 17 * 60, hours)).toBe(false);
    expect(isBusinessSlot(d('2026-02-21'), 10 * 60, hours)).toBe(false); // Saturday
    expect(isBusinessSlot(d('2026-02-21'), 10 * 60, { ...hours, days: [6] })).toBe(true);
    expect(isBusinessSlot(day, 9 * 60, { start: '09:30', end: '17:00' })).toBe(false);
  });

  it('marks only the slot that holds the current time', () => {
    const now = at(13, 10);
    expect(isCurrentSlot(day, 13 * 60, 30, now)).toBe(true);
    expect(isCurrentSlot(day, 13 * 60 + 30, 30, now)).toBe(false);
    expect(isCurrentSlot(d('2026-02-19'), 13 * 60, 30, now)).toBe(false);
  });

  it('rounds to the nearest 30 minutes', () => {
    expect(minutesOfDay(roundToNearestMinutes(at(14, 14)))).toBe(14 * 60);
    expect(minutesOfDay(roundToNearestMinutes(at(14, 15)))).toBe(14 * 60 + 30);
    expect(minutesOfDay(roundToNearestMinutes(at(14, 45)))).toBe(15 * 60);
    expect(roundToNearestMinutes(at(23, 50)).getDate()).toBe(19);
  });
});

describe('layoutOverlaps', () => {
  const ev = (id: string, h1: number, m1: number, h2: number, m2: number) =>
    ({ id, start: new Date(2026, 11, 16, h1, m1), end: new Date(2026, 11, 16, h2, m2) });
  const placed = (items: ReturnType<typeof ev>[]) =>
    Object.fromEntries(layoutOverlaps(items).map(p => [p.item.id, `${p.column}/${p.columns}`]));

  it('gives an item that overlaps nothing the full width', () => {
    expect(placed([ev('a', 9, 0, 10, 0)])).toEqual({ a: '0/1' });
  });

  it('puts two items at the same time side by side', () => {
    expect(placed([ev('a', 14, 0, 15, 30), ev('b', 14, 0, 15, 0)])).toEqual({ a: '0/2', b: '1/2' });
  });

  it('does not count items that only touch, end to start, as overlapping', () => {
    expect(placed([ev('a', 9, 0, 10, 0), ev('b', 10, 0, 11, 0)])).toEqual({ a: '0/1', b: '0/1' });
  });

  it('reuses a column once it is free, so a group stays as narrow as it can', () => {
    // a 9-12 overlaps b 9-10 and c 10:30-11; b and c share a column.
    expect(placed([ev('a', 9, 0, 12, 0), ev('b', 9, 0, 10, 0), ev('c', 10, 30, 11, 0)])).toEqual({ a: '0/2', b: '1/2', c: '1/2' });
  });

  it('groups items that overlap through others, and shares the width across the whole group', () => {
    // a overlaps b, b overlaps c, a and c do not: one group of 2 columns.
    expect(placed([ev('a', 9, 0, 10, 0), ev('b', 9, 30, 11, 0), ev('c', 10, 30, 12, 0)])).toEqual({ a: '0/2', b: '1/2', c: '0/2' });
  });

  it('starts a new group after a gap', () => {
    expect(placed([ev('a', 9, 0, 10, 0), ev('b', 9, 0, 10, 0), ev('c', 13, 0, 14, 0)])).toEqual({ a: '0/2', b: '1/2', c: '0/1' });
  });

  it('places three at the same time in three columns', () => {
    expect(placed([ev('a', 9, 0, 10, 0), ev('b', 9, 0, 10, 0), ev('c', 9, 0, 10, 0)])).toEqual({ a: '0/3', b: '1/3', c: '2/3' });
  });
});
