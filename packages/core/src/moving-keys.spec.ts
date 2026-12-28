import { describe, expect, it } from 'vitest';
import { dateKey } from './dates.js';
import { eventPlaceLabel, moveFailedMessage, moveMessage, movePlaceAnnouncement, moveStartAnnouncement } from './labels.js';
import type { EventRange } from './long-events.js';
import { isSamePeriod } from './moving.js';
import { changeRefusal, daysShown, isDayCovered, isMove, moveKeyResult } from './moving-keys.js';
import { moveScenarios } from './testing/index.js';

const at = (day: number, h = 0, m = 0) => new Date(2026, 1, day, h, m);
const visit = { title: 'Site visit', start: at(18, 9), end: at(18, 11) };

describe('moving with the keyboard: shared scenarios', () => {
  for (const s of moveScenarios) {
    it(s.name, () => {
      const event: EventRange = { start: new Date(s.event.start), end: new Date(s.event.end), allDay: s.event.allDay };
      const days = daysShown(new Date(s.event.start), s.view, s.weekStart);
      let current = event;
      let saved: EventRange | null = null;
      for (const key of s.keys) {
        const result = moveKeyResult(current, key, { view: s.view, days });
        if (result?.type === 'moved') {
          current = { ...event, ...result.period };
        } else if (result?.type === 'save' && !isSamePeriod(current, event)) {
          saved = { start: current.start, end: current.end };
        }
      }
      expect(saved).toEqual(s.expected && { start: new Date(s.expected.start), end: new Date(s.expected.end) });
    });
  }
});

describe('moving with the keyboard', () => {
  const options = { view: 'week' as const, days: daysShown(at(18), 'week') };

  it('leaves the keys of the browser alone, and stops on Tab', () => {
    expect(moveKeyResult(visit, { key: 'r', ctrlKey: true }, options)).toBeNull();
    expect(moveKeyResult(visit, { key: 'ArrowLeft', altKey: true }, options)).toBeNull();
    expect(moveKeyResult(visit, { key: 'Tab' }, options)).toEqual({ type: 'cancel' });
    expect(moveKeyResult(visit, { key: 'Enter', repeat: true }, options)).toEqual({ type: 'none' });
  });

  it('uses the step of the app', () => {
    expect(moveKeyResult(visit, { key: 'ArrowDown' }, { ...options, step: 60 })).toEqual({ type: 'moved', period: { start: at(18, 10), end: at(18, 12) } });
  });

  it('knows the days of each view', () => {
    expect(daysShown(at(18), 'week', 1).map(dateKey)).toEqual(['16', '17', '18', '19', '20', '21', '22'].map(d => `2026-02-${d}`));
    expect(daysShown(at(18), 'day').map(dateKey)).toEqual(['2026-02-18']);
    expect(daysShown(at(18), 'month', 1).length % 7).toBe(0);
    expect(daysShown(at(18), 'list')).toEqual([]);
  });

  it('knows which days an event covers', () => {
    const covered = (event: EventRange) => [17, 18, 19].filter(day => isDayCovered(event, at(day)));
    expect(covered(visit)).toEqual([18]);
    expect(covered({ start: at(17, 22), end: at(18, 6) })).toEqual([17, 18]);
    expect(covered({ start: at(17), end: at(18) })).toEqual([17]);
  });
});

it('understands the answer of the app', () => {
  expect([true, undefined, null, ''].map(changeRefusal)).toEqual([null, null, null, null]);
  expect(changeRefusal(false)).toBe('This is not possible here.');
  expect(changeRefusal('This is a day off.')).toBe('This is a day off.');
});

it('knows a move from a change of the length', () => {
  expect(isMove(visit, { ...visit, start: at(18, 10) })).toBe(true);
  expect(isMove(visit, { ...visit, end: at(18, 12) })).toBe(false);
});

describe('words for moving', () => {
  it('say where the event is', () => {
    expect(eventPlaceLabel(visit)).toBe('Wednesday, February 18, 2026, 09:00 to 11:00');
    expect(eventPlaceLabel({ start: at(18), end: at(18, 23, 59), allDay: true })).toBe('Wednesday, February 18, 2026');
    expect(eventPlaceLabel({ start: at(18, 14), end: at(20, 11) })).toBe('Wednesday, February 18, 2026, 14:00 to Friday, February 20, 2026, 11:00');
    expect(movePlaceAnnouncement(visit, 'This is a day off.')).toBe('Wednesday, February 18, 2026, 09:00 to 11:00. This is a day off.');
  });

  it('say what happened', () => {
    expect(moveMessage('moved', visit)).toEqual({ summary: 'Event Moved', detail: '"Site visit" is now Wednesday, February 18, 2026, 09:00 to 11:00' });
    expect(moveMessage('undone', visit).detail).toBe('"Site visit" is back at Wednesday, February 18, 2026, 09:00 to 11:00');
    expect(moveFailedMessage('Site visit', 'No connection.').detail).toBe('"Site visit" stays where it was. No connection.');
    expect(moveStartAnnouncement('Site visit', 'month')).not.toContain('Shift');
  });
});
