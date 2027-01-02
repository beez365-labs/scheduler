import axe from 'axe-core';
import { act, useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { applySeriesChange, Scheduler, type SchedulerEvent, type SchedulerProps } from './index.js';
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

describe('Repeat in the dialog', () => {
  const field = (name: string) => document.querySelector<HTMLInputElement>(`dialog [name="${name}"]`)!;
  const dialog = () => document.querySelector<HTMLElement>('dialog[open]');
  const sentence = () => dialog()!.querySelector('[role="status"]')!.textContent;
  const weekday = (name: string) => page.getByRole('button', { name, exact: true });
  const choose = (unit: string) => userEvent.selectOptions(field('repeat'), unit);

  /** An app that keeps its events. */
  function App({ onEventCreate, onEventUpdate, start = [visit] }: SchedulerProps & { start?: SchedulerEvent[] }) {
    const [events, setEvents] = useState(start);
    return (
      <Scheduler events={events} defaultDate={training.start} options={{ firstDayOfWeek: 1 }} height={600}
        onEventCreate={event => {
          onEventCreate?.(event);
          setEvents(last => [...last, event]);
        }}
        onEventUpdate={event => {
          onEventUpdate?.(event);
          setEvents(last => last.map(other => (other.id === event.id ? event : other)));
        }} />
    );
  }
  async function add(day: string): Promise<void> {
    await userEvent.dblClick(document.querySelector(`[data-date="${day}"]`)!);
    await userEvent.fill(field('title'), 'Course');
    await userEvent.fill(field('startTime'), '09:00');
    await userEvent.fill(field('endTime'), '10:00');
  }

  test('a new event repeats on the chosen days, a number of times', async () => {
    const onEventCreate = vi.fn();
    await render(<App onEventCreate={onEventCreate} />);
    await add('2027-02-01');
    expect(field('every')).toBeNull();
    await choose('week');
    expect(sentence()).toBe('Every week on Monday, 09:00 to 10:00, without an end.');
    await weekday('Wednesday').click();
    await userEvent.fill(field('count'), '6');
    expect(sentence()).toBe('Every week on Monday and Wednesday, 09:00 to 10:00, 6 times. The last one is Wednesday, February 17, 2027.');
    expect((await axe.run(dialog()!)).violations).toEqual([]);
    await userEvent.click(page.getByRole('button', { name: 'Save' }));
    await expect.poll(dialog).toBeNull();
    const [saved] = onEventCreate.mock.calls[0] as [SchedulerEvent];
    expect(saved).toMatchObject({ title: 'Course', start: new Date(2027, 1, 1, 9), repeat: { unit: 'week', days: [1, 3], count: 6 } });
    expect(shown().filter(id => id !== 'visit')).toHaveLength(6);
  });

  test('an event gets a rule, and goes back to none before saving', async () => {
    const onEventUpdate = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} />);
    await userEvent.click(event('visit'));
    await choose('month');
    await choose('never');
    await userEvent.click(page.getByRole('button', { name: 'Save' }));
    await expect.poll(dialog).toBeNull();
    expect(onEventUpdate).toHaveBeenLastCalledWith(visit);
    await userEvent.click(event('visit'));
    await choose('day');
    await userEvent.fill(field('every'), '3');
    await userEvent.fill(field('until'), '2027-02-10');
    await userEvent.click(page.getByRole('button', { name: 'Save' }));
    await expect.poll(dialog).toBeNull();
    expect(onEventUpdate).toHaveBeenLastCalledWith({ ...visit, repeat: { unit: 'day', every: 3, until: new Date(2027, 1, 10) } });
    expect(shown()).toEqual(['visit@2027-02-02', 'visit@2027-02-05', 'visit@2027-02-08']);
    // The event is a series now: the focus is on the first one.
    expect((document.activeElement as HTMLElement).dataset['eventId']).toBe('visit@2027-02-02');
  });

  test('says what is wrong, goes to that field, and saves nothing', async () => {
    const onEventCreate = vi.fn();
    await render(<App onEventCreate={onEventCreate} />);
    await add('2027-02-01');
    await choose('week');
    await weekday('Monday').click();
    await userEvent.click(page.getByRole('button', { name: 'Save' }));
    expect(dialog()!.querySelector('[role="alert"]')!.textContent).toBe('Choose at least one day of the week');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Monday');
    expect(sentence()).toBe('');
    await weekday('Tuesday').click();
    await userEvent.fill(field('every'), '0');
    await userEvent.click(page.getByRole('button', { name: 'Save' }));
    expect(document.activeElement).toBe(field('every'));
    expect(field('every').getAttribute('aria-invalid')).toBe('true');
    expect(onEventCreate).not.toHaveBeenCalled();
  });

  test('one of a series says its rule, and one that was changed alone has no Repeat', async () => {
    await render(<App start={[training, { ...visit, seriesId: 'training', occurrence: new Date(2027, 1, 1, 9) }]} />);
    await userEvent.click(event('training@2027-02-10'));
    expect(dialog()!.textContent).toContain('Every week on Monday and Wednesday, 09:00 to 10:00, 6 times. The last one is Wednesday, February 17, 2027.');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(event('visit'));
    expect(field('title').value).toBe('Visit');
    expect(field('repeat')).toBeNull();
  });
});

describe('Changing a series', () => {
  const field = (name: string) => document.querySelector<HTMLInputElement>(`dialog [name="${name}"]`)!;
  const dialogs = () => document.querySelectorAll('dialog[open]').length;
  const top = () => Array.from(document.querySelectorAll<HTMLElement>('dialog[open]')).pop()!;
  const press = (name: string) => userEvent.click(Array.from(top().querySelectorAll('button')).find(button => button.textContent === name)!);
  const choices = () => Array.from(top().querySelectorAll('fieldset:has([value="all"]) label'), label => label.textContent);

  function App({ onSeriesChange, ...props }: SchedulerProps) {
    const [events, setEvents] = useState<readonly SchedulerEvent[]>([training, visit]);
    return (
      <Scheduler events={events} defaultDate={training.start} options={{ firstDayOfWeek: 1 }} height={600} onEventUpdate={() => {}} {...props}
        onSeriesChange={async change => {
          await onSeriesChange?.(change);
          setEvents(last => applySeriesChange(last, change));
        }} />
    );
  }
  const titles = () => Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]'), element =>
    `${element.closest<HTMLElement>('[data-date]')!.dataset['date']!.slice(8)} ${element.querySelector('.beez-scheduler__month-event-title')!.textContent!.trim()}`)
    .filter(text => !text.includes('Visit'));

  for (const [scope, label, result, focus] of [
    ['one', 'Only this one', ['01 Training', '03 Training', '08 Training', '10 Course', '15 Training', '17 Training'], /^event-[^@]+$/],
    ['following', 'This one and all after it', ['01 Training', '03 Training', '08 Training', '10 Course', '15 Course', '17 Course'], /^event-.+@2027-02-10$/],
    ['all', 'All of them', ['01 Course', '03 Course', '08 Course', '10 Course', '15 Course', '17 Course'], /^training@2027-02-10$/],
  ] as const) {
    test(`changes ${scope}`, async () => {
      const onSeriesChange = vi.fn();
      await render(<App onSeriesChange={onSeriesChange} />);
      await userEvent.click(event('training@2027-02-10'));
      expect(field('startDate').value).toBe('2027-02-10');
      expect(top().querySelector('[role="status"]')!.textContent).toContain('6 times. The last one is Wednesday, February 17, 2027.');
      await userEvent.fill(field('title'), 'Course');
      await press('Save');
      expect(choices()).toEqual(['Only this one', 'This one and all after it', 'All of them']);
      expect(document.activeElement).toBe(top().querySelector('[value="one"]'));
      expect((await axe.run(top())).violations).toEqual([]);
      expect(onSeriesChange).not.toHaveBeenCalled();
      await userEvent.click(page.getByLabelText(label));
      await press('Save');
      await expect.poll(dialogs).toBe(0);
      expect(onSeriesChange).toHaveBeenCalledTimes(1);
      expect(onSeriesChange.mock.calls[0][0]).toMatchObject({ action: 'update', scope, seriesId: 'training' });
      expect(titles()).toEqual(result);
      expect((document.activeElement as HTMLElement).dataset['eventId']).toMatch(focus);
      expect(document.querySelector('.beez-scheduler')!.textContent).toContain('Course');
    });
  }

  test('deletes only what was chosen, and nothing after Cancel', async () => {
    await render(<App />);
    await userEvent.click(event('training@2027-02-10'));
    await press('Delete');
    await press('Cancel');
    expect(dialogs()).toBe(1);
    await press('Delete');
    await userEvent.click(page.getByLabelText('This one and all after it'));
    await press('Delete');
    await expect.poll(dialogs).toBe(0);
    expect(titles()).toEqual(['01 Training', '03 Training', '08 Training']);
  });

  test('a new rule counts for more than one, and a failure keeps the dialog open', async () => {
    const onSeriesChange = vi.fn().mockRejectedValueOnce(new Error('The server is away.'));
    await render(<App onSeriesChange={onSeriesChange} />);
    await userEvent.click(event('training@2027-02-10'));
    await userEvent.selectOptions(field('repeat'), 'day');
    await press('Save');
    expect(choices()).toEqual(['This one and all after it', 'All of them']);
    await press('Save');
    await expect.poll(() => top().querySelector('[role="alert"]')!.textContent).toBe('The server is away.');
    expect(titles()).toHaveLength(6);
    await press('Save');
    await press('Save');
    await expect.poll(dialogs).toBe(0);
    expect(titles()).toEqual(['01 Training', '03 Training', '08 Training', '10 Training', '11 Training', '12 Training', '13 Training', '14 Training', '15 Training']);
  });

  test('a place that the app does not allow is refused', async () => {
    const onSeriesChange = vi.fn();
    await render(<App onSeriesChange={onSeriesChange} allowChange={place => (place.start.getDay() === 6 ? 'This is a day off.' : true)} />);
    await userEvent.click(event('training@2027-02-10'));
    await userEvent.fill(field('startDate'), '2027-02-13');
    await userEvent.fill(field('endDate'), '2027-02-13');
    await press('Save');
    await press('Save');
    await expect.poll(() => top().querySelector('[role="alert"]')!.textContent).toBe('This is a day off.');
    expect(onSeriesChange).not.toHaveBeenCalled();
  });

  /** Moves the one of 10 February to the 11th, with the keyboard, and saves. */
  async function moveOne(): Promise<void> {
    await act(async () => event('training@2027-02-10').focus());
    await userEvent.keyboard('m{ArrowRight}{Enter}');
  }
  const ids = () => titles().map(text => text.slice(0, 2));
  const messageText = () => document.querySelector('.beez-scheduler__message')?.textContent ?? '';

  for (const [scope, label, result] of [
    ['one', 'Only this one', ['01', '03', '08', '11', '15', '17']],
    ['following', 'This one and all after it', ['01', '03', '08', '11', '16', '18']],
    ['all', 'All of them', ['02', '04', '09', '11', '16', '18']],
  ] as const) {
    test(`moves ${scope} with the keyboard, and back with Undo`, async () => {
      const onSeriesChange = vi.fn();
      await render(<App onSeriesChange={onSeriesChange} />);
      await moveOne();
      expect(onSeriesChange).not.toHaveBeenCalled();
      // It is shown in its new place while the user chooses.
      expect(document.querySelector<HTMLElement>('.beez-scheduler__day--target')!.dataset['date']).toBe('2027-02-11');
      await userEvent.click(page.getByLabelText(label));
      await press('Save');
      await expect.poll(ids).toEqual(result);
      expect(onSeriesChange.mock.calls[0][0]).toMatchObject({ scope, seriesId: 'training' });
      expect(document.querySelector('.beez-scheduler__day--target')).toBeNull();
      expect(messageText()).toContain('Event Moved');
      await expect.poll(() => document.activeElement?.closest<HTMLElement>('[data-date]')?.dataset['date']).toBe('2027-02-11');
      await userEvent.click(page.getByRole('button', { name: 'Undo' }));
      await expect.poll(ids).toEqual(['01', '03', '08', '10', '15', '17']);
      expect(messageText()).toContain('Change Undone');
    });
  }

  test('stays where it was after Cancel, and when saving fails', async () => {
    const onSeriesChange = vi.fn().mockRejectedValue(new Error('The server is away.'));
    await render(<App onSeriesChange={onSeriesChange} />);
    await moveOne();
    await press('Cancel');
    expect(dialogs()).toBe(0);
    expect(document.querySelector('.beez-scheduler__day--target')).toBeNull();
    expect(onSeriesChange).not.toHaveBeenCalled();
    expect((document.activeElement as HTMLElement).dataset['eventId']).toBe('training@2027-02-10');
    await moveOne();
    await press('Save');
    await expect.poll(messageText).toContain('The server is away.');
    expect(ids()).toEqual(['01', '03', '08', '10', '15', '17']);
    expect(document.querySelector('.beez-scheduler__day--target')).toBeNull();
  });

  test('moves with a real mouse, and gets longer in the week', async () => {
    await render(<App />);
    await userEvent.dragAndDrop(event('training@2027-02-10'), document.querySelector('[data-date="2027-02-12"]')!);
    expect(choices()).toHaveLength(3);
    await press('Save');
    await expect.poll(ids).toEqual(['01', '03', '08', '12', '15', '17']);
  });
});
