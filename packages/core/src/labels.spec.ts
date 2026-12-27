import { describe, expect, it } from 'vitest';
import { parseDateKey } from './dates.js';
import {
  dayLabel, eventChangeAnnouncement, eventChangeMessage, eventCountLabel, eventLabel, eventListLabel, listEventLabel, longEventLabel, longEventsLabel, longEventTimes, formatHourLabel, formatSlotTime,
  formatTime24, monthGridLabel, selectionAnnouncement, showingAnnouncement, slotLabel, slotSelectionAnnouncement, timelineGridLabel,
  validationAnnouncement,
} from './labels.js';
import { validateEvent } from './validation.js';

const day = parseDateKey('2026-12-15');

describe('labels', () => {
  it('describes a day in the month view', () => {
    expect(dayLabel(day)).toBe('Tuesday, December 15, 2026');
    expect(dayLabel(day, { isToday: true, isSelected: true, eventCount: 2 })).toBe('Tuesday, December 15, 2026, Today, Selected, 2 events');
    expect(dayLabel(day, { eventCount: 1 }, 'en-AU')).toBe('Tuesday 15 December 2026, 1 event');
  });

  it('counts events', () => {
    expect(eventCountLabel(0)).toBe('No events');
    expect(eventCountLabel(1)).toBe('1 event');
    expect(eventCountLabel(3)).toBe('3 events');
  });

  it('formats times', () => {
    expect(formatTime24(new Date(2026, 11, 15, 14, 5))).toBe('14:05');
    expect(formatSlotTime(13 * 60 + 30)).toBe('1:30 PM');
    expect(formatSlotTime(0)).toBe('12:00 AM');
    expect(formatHourLabel(0)).toBe('12 AM');
    expect(formatHourLabel(13 * 60)).toBe('1 PM');
    expect(formatHourLabel(13 * 60 + 30)).toBe('');
  });

  it('describes events and slots', () => {
    const event = { title: 'Site visit', start: new Date(2026, 11, 15, 9), end: new Date(2026, 11, 15, 10, 30) };
    expect(eventLabel(event)).toBe('Event: Site visit from 09:00 to 10:30');
    expect(slotLabel(day, 13 * 60)).toBe('Tuesday, December 15, 2026, 1:00 PM');
    expect(slotLabel(day, 9 * 60, ['Site visit'])).toBe('Tuesday, December 15, 2026, 9:00 AM, 1 event starts: Site visit');
    expect(slotLabel(day, 9 * 60, ['A', 'B'])).toBe('Tuesday, December 15, 2026, 9:00 AM, 2 events start: A, B');
  });

  it('describes the list and the events in it', () => {
    expect(listEventLabel({ title: 'Site visit', start: new Date(2026, 11, 15, 9), end: new Date(2026, 11, 15, 10) }))
      .toBe('Event: Site visit from 09:00 to 10:00, Tuesday, December 15, 2026');
    expect(eventListLabel('Week of December 13, 2026')).toMatch(/^Events, Week of December 13, 2026\. Use Up and Down/);
  });

  it('describes long events with their days, and writes only the times that are shown', () => {
    const at = (day: number, h = 0, m = 0, s = 0) => new Date(2027, 1, day, h, m, s);
    const conference = { title: 'Conference', allDay: true, start: at(9), end: at(11, 23, 59, 59) };
    const survey = { title: 'Survey', start: at(8, 14), end: at(10, 11) };
    expect(longEventLabel(conference)).toBe('Event: Conference, all day, Tuesday, February 9, 2027 to Thursday, February 11, 2027');
    expect(longEventLabel({ ...conference, end: at(9, 23, 59, 59) })).toBe('Event: Conference, all day, Tuesday, February 9, 2027');
    expect(longEventLabel(survey)).toBe('Event: Survey from Monday, February 8, 2027, 14:00 to Wednesday, February 10, 2027, 11:00');
    expect(longEventTimes(survey, { continuesBefore: false, continuesAfter: false })).toEqual({ start: '14:00', end: 'until Wed 11:00' });
    expect(longEventTimes(survey, { continuesBefore: true, continuesAfter: true })).toEqual({ start: '', end: '' });
    expect(longEventTimes(conference, { continuesBefore: false, continuesAfter: false })).toEqual({ start: '', end: '' });
    expect(longEventsLabel(1)).toMatch(/^1 all-day or long event\. Use the arrow keys/);
  });

  it('explains how to use each grid', () => {
    expect(monthGridLabel(day)).toMatch(/^December 2026\. Use arrow keys/);
    expect(timelineGridLabel('week')).toMatch(/^Week timeline\..*change week\.$/);
    expect(timelineGridLabel('day')).toMatch(/^Day timeline\..*change day\.$/);
  });

  it('writes announcements', () => {
    expect(showingAnnouncement('January 2027')).toBe('Showing January 2027');
    expect(selectionAnnouncement('Tuesday, December 15, 2026', 0)).toBe('Selected Tuesday, December 15, 2026, no events');
    expect(eventChangeMessage('deleted', 'Site visit')).toEqual({ summary: 'Event Deleted Successfully', detail: 'Event "Site visit" has been removed' });
    expect(slotSelectionAnnouncement(day, 14 * 60 + 30)).toBe('Selected Tuesday, December 15, 2026, 2:30 PM');
    expect(eventChangeAnnouncement('created', 'Site visit', day)).toBe('Event "Site visit" created on Tuesday, December 15, 2026');
    expect(eventChangeAnnouncement('deleted', 'Site visit')).toBe('Event "Site visit" deleted');
    expect(validationAnnouncement(validateEvent({ title: '' }))).toBe(
      'Form has 3 validation errors. Title is required. Start date is required. End date is required'
    );
    expect(validationAnnouncement([])).toBe('');
  });
});

describe('errorTitle', () => {
  it('names the kind of error, whatever its severity', async () => {
    const { errorTitle } = await import('./labels.js');
    expect(errorTitle('network')).toBe('Connection Error');
    expect(errorTitle('validation')).toBe('Validation Error');
    expect(errorTitle('unknown')).toBe('System Error');
    expect(errorTitle(undefined)).toBe('System Error');
  });
});
