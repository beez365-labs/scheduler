import { describe, expect, it } from 'vitest';
import { DRAW_DISTANCE, dayAtPoint, dragEndTo, dragEndToDay, dragTo, dragToDay, drawDays, drawTimes, edgeScroll, HoursGrid, isDrag, timeAtPoint } from './mouse-moving.js';

const at = (day: number, h = 0, m = 0) => new Date(2026, 1, day, h, m);
/** Three days of 100 pixels, one pixel for a minute, scrolled down by 500. */
const grid: HoursGrid = {
  days: [at(17), at(18), at(19)],
  columns: [{ left: 80, right: 180 }, { left: 180, right: 280 }, { left: 280, right: 380 }],
  top: -500,
  height: 1440,
};
const visit = { start: at(18, 9), end: at(18, 11) };
const night = { start: at(17, 22), end: at(18, 6) };

describe('where the mouse points', () => {
  it('finds the day and the time', () => {
    expect(timeAtPoint({ x: 200, y: 100 }, grid)).toEqual({ day: at(18), minutes: 600 });
  });

  it('takes the nearest day and time outside the hours', () => {
    expect(timeAtPoint({ x: 0, y: -900 }, grid)).toEqual({ day: at(17), minutes: 0 });
    expect(timeAtPoint({ x: 900, y: 2000 }, grid)).toEqual({ day: at(19), minutes: 1440 });
  });

  it('knows a drag from a click', () => {
    expect(isDrag({ x: 10, y: 10 }, { x: 13, y: 12 })).toBe(false);
    expect(isDrag({ x: 10, y: 10 }, { x: 13, y: 14 })).toBe(true);
    expect(isDrag({ x: 10, y: 10 }, { x: 13, y: 14 }, DRAW_DISTANCE)).toBe(false);
  });
});

describe('dragging an event', () => {
  const taken = { day: at(18), minutes: 10 * 60 };

  it('keeps the place of the mouse on the event, and goes to the nearest step', () => {
    expect(dragTo(visit, taken, { day: at(19), minutes: 11 * 60 + 5 })).toEqual({ start: at(19, 10), end: at(19, 12) });
    expect(dragTo(visit, taken, { day: at(18), minutes: 10 * 60 + 8 })).toEqual({ start: at(18, 9, 15), end: at(18, 11, 15) });
    expect(dragTo(visit, taken, { day: at(18), minutes: 10 * 60 + 40 }, 60)).toEqual({ start: at(18, 10), end: at(18, 12) });
  });

  it('stays inside the day', () => {
    expect(dragTo(visit, taken, { day: at(18), minutes: 0 })).toEqual({ start: at(18), end: at(18, 2) });
    expect(dragTo(visit, taken, { day: at(18), minutes: 1440 })).toEqual({ start: at(18, 22), end: at(19) });
  });

  it('can take an event that goes past midnight on its second day', () => {
    const secondDay = { day: at(18), minutes: 3 * 60 };
    expect(dragTo(night, secondDay, { day: at(19), minutes: 4 * 60 })).toEqual({ start: at(18, 23), end: at(19, 7) });
  });

  it('counts days by the calendar on every day of a year', () => {
    const event = { start: new Date(2027, 0, 1, 12), end: new Date(2027, 0, 1, 13) };
    for (let days = 1; days < 365; days++) {
      const { start } = dragTo(event, { day: new Date(2027, 0, 1), minutes: 750 }, { day: new Date(2027, 0, 1 + days), minutes: 750 });
      expect(start).toEqual(new Date(2027, 0, 1 + days, 12));
    }
  });
});

describe('pulling the lower edge of an event', () => {
  const edge = { day: at(18), minutes: 11 * 60 - 3 };

  it('changes the end, on the nearest step, and never the start', () => {
    expect(dragEndTo(visit, edge, { day: at(18), minutes: 12 * 60 })).toEqual({ start: at(18, 9), end: at(18, 12) });
    expect(dragEndTo(visit, edge, { day: at(18), minutes: 10 * 60 + 12 })).toEqual({ start: at(18, 9), end: at(18, 10, 15) });
  });

  it('stays on its day when the mouse goes to the side', () => {
    expect(dragEndTo(visit, edge, { day: at(19), minutes: 12 * 60 })).toEqual({ start: at(18, 9), end: at(18, 12) });
  });

  it('keeps one step, and ends at midnight at the latest', () => {
    expect(dragEndTo(visit, edge, { day: at(18), minutes: 0 })).toEqual({ start: at(18, 9), end: at(18, 9, 15) });
    expect(dragEndTo(visit, edge, { day: at(18), minutes: 1440 })).toEqual({ start: at(18, 9), end: at(19) });
  });

  it('knows an event that ends at midnight, and one that ends the next day', () => {
    const late = { start: at(18, 22), end: at(19) };
    expect(dragEndTo(late, { day: at(18), minutes: 1437 }, { day: at(18), minutes: 1377 })).toEqual({ start: at(18, 22), end: at(18, 23) });
    expect(dragEndTo(night, { day: at(18), minutes: 357 }, { day: at(18), minutes: 417 })).toEqual({ start: at(17, 22), end: at(18, 7) });
  });
});

describe('dragging over days', () => {
  const box = (day: number, column: number, row: number) => ({ day: at(day), left: column * 100, right: (column + 1) * 100, top: row * 80, bottom: (row + 1) * 80 });
  const boxes = [box(17, 0, 0), box(18, 1, 0), box(24, 0, 1), box(25, 1, 1)];
  const conference = { start: at(17), end: at(18, 23, 59), allDay: true };

  it('finds the day, or the nearest one outside', () => {
    expect(dayAtPoint({ x: 150, y: 90 }, boxes)).toEqual(at(25));
    expect(dayAtPoint({ x: -50, y: 20 }, boxes)).toEqual(at(17));
    expect(dayAtPoint({ x: 900, y: 900 }, boxes)).toEqual(at(25));
  });

  it('moves by the days between the two places, and keeps the time', () => {
    expect(dragToDay(visit, at(18), at(25))).toEqual({ start: at(25, 9), end: at(25, 11) });
    expect(dragToDay(conference, at(18), at(17))).toEqual({ start: at(16), end: at(17, 23, 59) });
  });

  it('changes the last day of a long event, which keeps one day', () => {
    expect(dragEndToDay(conference, at(18), at(20))).toEqual({ start: at(17), end: at(20, 23, 59) });
    expect(dragEndToDay(conference, at(18), at(10))).toEqual({ start: at(17), end: at(17, 23, 59) });
  });
});

describe('drawing a new event', () => {
  it('takes whole steps between two times, on the day where it began', () => {
    expect(drawTimes({ day: at(18), minutes: 545 }, { day: at(19), minutes: 620 })).toEqual({ start: at(18, 9), end: at(18, 10, 30) });
    expect(drawTimes({ day: at(18), minutes: 620 }, { day: at(18), minutes: 545 }, 30)).toEqual({ start: at(18, 9), end: at(18, 10, 30) });
  });

  it('takes whole days, in either direction, from two days on', () => {
    expect(drawDays(at(18), at(18, 15))).toBeNull();
    expect(drawDays(at(20), at(18))).toEqual({ start: at(18), end: new Date(2026, 1, 20, 23, 59, 59) });
  });
});

it('scrolls only near the edges, and faster nearer to them', () => {
  expect(edgeScroll(300, 100, 500)).toBe(0);
  expect(edgeScroll(480, 100, 500)).toBe(6);
  expect(edgeScroll(120, 100, 500)).toBe(-6);
  expect(edgeScroll(900, 100, 500)).toBe(12);
  expect(edgeScroll(300, 300, 300)).toBe(0);
});
