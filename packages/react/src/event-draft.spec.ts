import { describe, expect, test } from 'vitest';
import { dayAtCurrentTime, draftRange, fromDraft, newEvent, toDraft, withAllDay } from './event-draft.js';
import type { SchedulerEvent } from './types.js';

const visit: SchedulerEvent = {
  id: 'visit', title: 'Site visit', start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11), data: { job: 7 },
};

describe('event draft', () => {
  test('gives the same event back when nothing is changed', () => {
    const draft = toDraft(visit);
    const { start, end } = draftRange(draft);
    expect(fromDraft(visit, draft, { start: start!, end: end! })).toEqual(visit);
  });

  test('changes the text and the colours, and can go back to the theme', () => {
    const coloured = { ...visit, backgroundColor: 'red', textColor: 'white' };
    const range = { start: visit.start, end: visit.end };
    const draft = { ...toDraft(coloured), title: ' Contoso visit ', description: 'Bring the plans', backgroundColor: undefined };
    expect(fromDraft(coloured, draft, range)).toEqual({ ...visit, title: 'Contoso visit', description: 'Bring the plans', textColor: 'white' });
  });

  test('makes whole days, and times again', () => {
    const whole = withAllDay({ ...toDraft(visit), endDate: '2026-02-20' }, true, 60);
    expect(draftRange(whole)).toEqual({ start: new Date(2026, 1, 18), end: new Date(2026, 1, 20, 23, 59, 59) });
    expect(draftRange(withAllDay(whole, false, 60, new Date(2026, 0, 1, 7, 45)))).toEqual({ start: new Date(2026, 1, 18, 9), end: new Date(2026, 1, 18, 10) });
    expect(draftRange(withAllDay(whole, false, 60, new Date(2026, 0, 1, 23, 45)))).toEqual({ start: new Date(2026, 1, 18, 23), end: new Date(2026, 1, 19, 0) });
  });

  test('knows when a date or time is not filled in', () => {
    expect(draftRange({ ...toDraft(visit), startDate: '', endTime: '' })).toEqual({ start: null, end: null });
  });

  test('keeps a typed time as it is', () => {
    expect(draftRange({ ...toDraft(visit), startTime: '10:10', endTime: '23:50' }))
      .toEqual({ start: new Date(2026, 1, 18, 10, 10), end: new Date(2026, 1, 18, 23, 50) });
  });

  test('starts a new event on the day at the current time', () => {
    const start = dayAtCurrentTime(new Date(2026, 1, 18), new Date(2026, 5, 1, 14, 20));
    expect(start).toEqual(new Date(2026, 1, 18, 14, 30));
    expect(newEvent(start, 45)).toMatchObject({ title: '', start, end: new Date(2026, 1, 18, 15, 15) });
    expect(newEvent(start, 45).id).not.toBe(newEvent(start, 45).id);
  });
});
