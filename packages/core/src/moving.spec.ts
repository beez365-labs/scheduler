import { describe, expect, it } from 'vitest';
import { addDays } from './dates.js';
import { minutesOfDay } from './layout.js';
import { isLongEvent } from './long-events.js';
import { daysBetween, isSamePeriod, moveByDays, moveBySteps, moveToTime, resizeByDays, resizeBySteps, resizeToTime, timesBetween } from './moving.js';

// February has no change of the clocks in the time zones we test.
const at = (day: number, h = 0, m = 0, s = 0) => new Date(2027, 1, day, h, m, s);
const visit = { start: at(10, 9), end: at(10, 11) };
const odd = { start: at(10, 10, 10), end: at(10, 10, 50) };
const night = { start: at(10, 22), end: at(11, 6) };
const conference = { start: at(10), end: at(12, 23, 59, 59), allDay: true };
const survey = { start: at(10, 14), end: at(12, 11) };

describe('moving', () => {
  it('by days keeps the time and the length', () => {
    expect(moveByDays(visit, 2)).toEqual({ start: at(12, 9), end: at(12, 11) });
    expect(moveByDays(night, -1)).toEqual({ start: at(9, 22), end: at(10, 6) });
    expect(moveByDays(conference, 7)).toEqual({ start: at(17), end: at(19, 23, 59, 59) });
    expect(moveByDays(survey, 1)).toEqual({ start: at(11, 14), end: at(13, 11) });
  });

  it('to a time goes to the nearest step', () => {
    expect(moveToTime(visit, at(11), 14 * 60 + 7)).toEqual({ start: at(11, 14), end: at(11, 16) });
    expect(moveToTime(visit, at(11), 14 * 60 + 8)).toEqual({ start: at(11, 14, 15), end: at(11, 16, 15) });
    expect(moveToTime(odd, at(10), 12 * 60)).toEqual({ start: at(10, 12), end: at(10, 12, 40) });
    expect(moveToTime(visit, at(10), 14 * 60 + 8, 30)).toEqual({ start: at(10, 14), end: at(10, 16) });
  });

  it('keeps an event inside its day, unless it already went past midnight', () => {
    expect(moveToTime(visit, at(11), 23 * 60 + 30)).toEqual({ start: at(11, 22), end: at(12) });
    expect(moveToTime(visit, at(11), -40)).toEqual({ start: at(11), end: at(11, 2) });
    expect(moveToTime(night, at(11), 23 * 60)).toEqual({ start: at(11, 23), end: at(12, 7) });
  });

  it('by steps goes to the next step first', () => {
    expect(moveBySteps(visit, 1)).toEqual({ start: at(10, 9, 15), end: at(10, 11, 15) });
    expect(moveBySteps(visit, -2)).toEqual({ start: at(10, 8, 30), end: at(10, 10, 30) });
    expect(moveBySteps(odd, 1)).toEqual({ start: at(10, 10, 15), end: at(10, 10, 55) });
    expect(moveBySteps(odd, -1)).toEqual({ start: at(10, 10), end: at(10, 10, 40) });
    expect(moveBySteps({ start: at(10), end: at(10, 1) }, -1)).toEqual({ start: at(10), end: at(10, 1) });
    expect(moveBySteps({ start: at(10, 23), end: at(11) }, 1)).toEqual({ start: at(10, 23), end: at(11) });
  });

  it('uses 15 minutes when the step makes no sense', () => {
    for (const step of [0, -5, NaN]) {
      expect(moveBySteps(visit, 1, step)).toEqual({ start: at(10, 9, 15), end: at(10, 11, 15) });
    }
  });

  it('does not change the event', () => {
    const event = { start: at(10, 9), end: at(10, 11) };
    moveByDays(event, 1);
    moveBySteps(event, 1);
    resizeBySteps(event, 1);
    expect(event).toEqual(visit);
  });

  it('keeps the time and the length on every day of a year, also when the clocks change', () => {
    const event = { start: new Date(2027, 0, 1, 12), end: new Date(2027, 0, 1, 13, 30) };
    const wholeDays = { start: new Date(2027, 0, 1), end: new Date(2027, 0, 2, 23, 59, 59), allDay: true };
    for (let days = 1; days < 365; days++) {
      const moved = moveByDays(event, days);
      expect(minutesOfDay(moved.start)).toBe(12 * 60);
      expect(moved.end.getTime() - moved.start.getTime()).toBe(90 * 60_000);
      const whole = moveByDays(wholeDays, days);
      expect([minutesOfDay(whole.end), whole.end.getSeconds()]).toEqual([23 * 60 + 59, 59]);
      expect(whole.end.getDate()).toBe(addDays(new Date(2027, 0, 2), days).getDate());
      const atNoon = moveToTime(event, addDays(event.start, days), 12 * 60);
      expect(atNoon).toEqual(moved);
    }
  });
});

describe('longer and shorter', () => {
  it('to a time goes to the nearest step, and keeps the start', () => {
    expect(resizeToTime(visit, at(10), 12 * 60 + 20)).toEqual({ start: at(10, 9), end: at(10, 12, 15) });
    expect(resizeToTime(visit, at(10), 24 * 60)).toEqual({ start: at(10, 9), end: at(11) });
  });

  it('by steps goes to the next step first', () => {
    expect(resizeBySteps(visit, 1)).toEqual({ start: at(10, 9), end: at(10, 11, 15) });
    expect(resizeBySteps(odd, -1)).toEqual({ start: at(10, 10, 10), end: at(10, 10, 45) });
    expect(resizeBySteps({ start: at(10, 22), end: at(11) }, -1)).toEqual({ start: at(10, 22), end: at(10, 23, 45) });
    expect(resizeBySteps({ start: at(10, 22), end: at(11) }, 1)).toEqual({ start: at(10, 22), end: at(11, 0, 15) });
  });

  it('keeps at least one step, and less than 24 hours', () => {
    expect(resizeToTime(visit, at(10), 7 * 60)).toEqual({ start: at(10, 9), end: at(10, 9, 15) });
    expect(resizeToTime(visit, at(12), 0)).toEqual({ start: at(10, 9), end: at(11, 8, 45) });
    expect(isLongEvent(resizeToTime(visit, at(12), 0, 30))).toBe(false);
  });

  it('by days changes a long event, which keeps at least one day', () => {
    expect(resizeByDays(conference, 1)).toEqual({ start: at(10), end: at(13, 23, 59, 59) });
    expect(resizeByDays(conference, -2)).toEqual({ start: at(10), end: at(10, 23, 59, 59) });
    expect(resizeByDays(conference, -9)).toEqual({ start: at(10), end: at(10, 23, 59, 59) });
    expect(resizeByDays({ ...conference, end: at(13) }, -9)).toEqual({ start: at(10), end: at(11) });
  });

  it('by days never turns a long event into a short one', () => {
    const long = { start: at(10, 14), end: at(12, 15) };
    expect(resizeByDays(long, -1)).toEqual({ start: at(10, 14), end: at(11, 15) });
    expect(resizeByDays(long, -2)).toEqual({ start: at(10, 14), end: at(11, 15) });
    // 45 hours: one day less would be 21 hours.
    expect(resizeByDays(survey, -1)).toEqual({ start: at(10, 14), end: at(12, 11) });
  });
});

describe('a new event', () => {
  it('covers whole steps between two times, in either direction', () => {
    const day = at(10);
    expect(timesBetween(day, 9 * 60 + 5, 10 * 60 + 20)).toEqual({ start: at(10, 9), end: at(10, 10, 30) });
    expect(timesBetween(day, 10 * 60 + 20, 9 * 60 + 5)).toEqual({ start: at(10, 9), end: at(10, 10, 30) });
    expect(timesBetween(day, 9 * 60, 9 * 60)).toEqual({ start: at(10, 9), end: at(10, 9, 15) });
    expect(timesBetween(day, -20, 30 * 60)).toEqual({ start: at(10), end: at(11) });
    expect(timesBetween(day, 24 * 60, 24 * 60)).toEqual({ start: at(10, 23, 45), end: at(11) });
  });

  it('covers whole days between two days, in either direction', () => {
    expect(daysBetween(at(12, 8), at(10, 17))).toEqual({ start: at(10), end: at(12, 23, 59, 59) });
    expect(daysBetween(at(10), at(10))).toEqual({ start: at(10), end: at(10, 23, 59, 59) });
  });
});

it('knows when nothing changed', () => {
  expect(isSamePeriod(visit, moveByDays(moveByDays(visit, 3), -3))).toBe(true);
  expect(isSamePeriod(visit, moveBySteps(visit, 1))).toBe(false);
  expect(isSamePeriod(visit, resizeBySteps(visit, 1))).toBe(false);
});
