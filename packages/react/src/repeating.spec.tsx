import axe from 'axe-core';
import { act } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { Scheduler, type SchedulerEvent, type SchedulerProps } from './index.js';
import './styles.css';

/** Mondays and Wednesdays from 1 February 2027, 6 times. */
const training: SchedulerEvent = {
  id: 'training', title: 'Training', start: new Date(2027, 1, 1, 9), end: new Date(2027, 1, 1, 10),
  repeat: { unit: 'week', days: [1, 3], count: 6 },
};
const visit: SchedulerEvent = { id: 'visit', title: 'Visit', start: new Date(2027, 1, 2, 9), end: new Date(2027, 1, 2, 10) };

const show = (props: SchedulerProps = {}) =>
  render(<Scheduler events={[training, visit]} defaultDate={training.start} options={{ firstDayOfWeek: 1 }} height={500} {...props} />);
const shown = () => Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]'), event => event.dataset['eventId']);
const event = (id: string) => document.querySelector<HTMLElement>(`[data-event-id="${id}"]`)!;
const days = (...list: string[]) => list.map(day => `training@2027-02-${day}`);

describe('Repeating events', () => {
  test('the month shows all of them, with a sign and in words', async () => {
    await show();
    expect(shown().sort()).toEqual([...days('01', '03', '08', '10', '15', '17'), 'visit']);
    const one = event('training@2027-02-10');
    expect(one.closest<HTMLElement>('[data-date]')!.dataset['date']).toBe('2027-02-10');
    expect(one.getAttribute('aria-label')).toBe('Event: Training from 09:00 to 10:00, repeats');
    expect(one.querySelector('svg')).not.toBeNull();
    expect(event('visit').querySelector('svg')).toBeNull();
    expect((await axe.run(document.querySelector('.beez-scheduler')!)).violations).toEqual([]);
  });

  for (const view of ['week', 'list'] as const) {
    test(`the ${view} shows those of its days, also after going on`, async () => {
      await show({ defaultView: view });
      expect(shown().sort()).toEqual([...days('01', '03'), 'visit']);
      expect(event('training@2027-02-03').querySelector('svg')).not.toBeNull();
      await act(async () => document.querySelector<HTMLElement>('button[aria-label^="Next week"], button[aria-label*="ext"]')!.click());
      expect(shown()).toEqual(days('08', '10'));
    });
  }

  test('a long one is a bar above the hours', async () => {
    await show({ defaultView: 'week', events: [{ ...training, allDay: true, end: new Date(2027, 1, 1, 23, 59, 59) }] });
    const bars = document.querySelectorAll('.beez-scheduler__long-event');
    expect(bars).toHaveLength(2);
    expect(bars[1].getAttribute('aria-label')).toContain('February 3, 2027, repeats');
    expect(bars[1].querySelector('svg')).not.toBeNull();
  });

  test('tells the app which one was opened, and does not change it yet', async () => {
    const [onEventClick, onEventUpdate] = [vi.fn(), vi.fn()];
    await show({ onEventClick, onEventUpdate });
    await act(async () => event('training@2027-02-08').click());
    expect(onEventClick.mock.calls[0][0]).toMatchObject({ seriesId: 'training', occurrence: new Date(2027, 1, 8, 9), start: new Date(2027, 1, 8, 9) });
    expect(document.querySelector('dialog[open] [type="submit"]')).toBeNull();
    expect(event('training@2027-02-08').getAttribute('aria-keyshortcuts')).toBeNull();
    expect(event('visit').getAttribute('aria-keyshortcuts')).toBe('M');
  });
});
