import { describe, expect, it } from 'vitest';
import { dateKey, parseDateKey } from './dates.js';
import { isDayShown, parseTime, slotIndexAt, timelineDays, timeSlots } from './timeline.js';

const d = parseDateKey;

describe('timeline', () => {
  it('shows the week containing the date, from the first day of the week', () => {
    expect(timelineDays(d('2026-02-18'), 'week').map(dateKey)).toEqual([
      '2026-02-15', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20', '2026-02-21',
    ]);
    expect(dateKey(timelineDays(d('2026-02-18'), 'week', 1)[0])).toBe('2026-02-16');
    expect(timelineDays(new Date(2026, 1, 18, 15), 'day').map(dateKey)).toEqual(['2026-02-18']);
  });

  it('makes a day of slots', () => {
    const slots = timeSlots(30);
    expect(slots.length).toBe(48);
    expect(slots[0]).toEqual({ time: '00:00', minutes: 0, isHour: true });
    expect(slots[1]).toEqual({ time: '00:30', minutes: 30, isHour: false });
    expect(slots[47].time).toBe('23:30');
    expect(timeSlots(15).length).toBe(96);
    expect(timeSlots(60).length).toBe(24);
    expect(() => timeSlots(25)).toThrow();
  });

  it('finds the slot for a time, within the day', () => {
    expect(slotIndexAt(13, 0)).toBe(26);
    expect(slotIndexAt(13, 29)).toBe(26);
    expect(slotIndexAt(13, 30)).toBe(27);
    expect(slotIndexAt(23, 59)).toBe(47);
    expect(slotIndexAt(9, 15, 15)).toBe(37);
  });

  it('reads times and checks which days are shown', () => {
    expect(parseTime('09:30')).toEqual({ hours: 9, minutes: 30 });
    expect(() => parseTime('9.30')).toThrow();
    const days = timelineDays(d('2026-02-18'), 'week');
    expect(isDayShown(days, new Date(2026, 1, 21, 23))).toBe(true);
    expect(isDayShown(days, d('2026-02-22'))).toBe(false);
  });
});
