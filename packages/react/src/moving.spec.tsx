import axe from 'axe-core';
import { daysShown } from '@beez365/scheduler-core';
import { moveScenarios } from '@beez365/scheduler-core/testing';
import { act, StrictMode, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Scheduler, type SchedulerEvent, type SchedulerMessage, type SchedulerProps } from './index.js';
import './styles.css';

const visit: SchedulerEvent = {
  id: 'visit', title: 'Site visit', start: new Date(2026, 1, 18, 9), end: new Date(2026, 1, 18, 11), data: { job: 7 },
};
const later = { ...visit, start: new Date(2026, 1, 18, 9, 15), end: new Date(2026, 1, 18, 11, 15) };

function App({ save, start = [visit], onEventUpdate, ...props }: SchedulerProps & { save?: () => Promise<unknown>; start?: SchedulerEvent[] }) {
  const [events, setEvents] = useState(start);
  return (
    <StrictMode>
      <Scheduler defaultDate={visit.start} defaultView="week" height={500} events={events}
        onEventUpdate={async event => {
          onEventUpdate?.(event);
          await save?.();
          setEvents(last => last.map(e => (e.id === event.id ? event : e)));
        }}
        {...props} />
    </StrictMode>
  );
}

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const event = (id = 'visit') => find(`[data-event-id="${id}"]`);
const active = () => document.activeElement as HTMLElement;
const status = () => find('[role="status"]').textContent;
const ghost = () => document.querySelector<HTMLElement>('.beez-scheduler__ghost');
const message = () => document.querySelector<HTMLElement>('.beez-scheduler__message')?.innerText;
const button = (name: string) => page.getByRole('button', { name, exact: true });

async function press(...keys: (KeyboardEventInit | string)[]): Promise<void> {
  for (const key of keys) {
    await act(async () => {
      active().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...(typeof key === 'string' ? { key } : key) }));
    });
  }
}

async function grab(id = 'visit'): Promise<void> {
  await act(async () => event(id).focus());
  await press('m');
}

afterEach(() => {
  document.documentElement.style.colorScheme = '';
});

describe('Shared scenarios: moving an event with the keyboard', () => {
  for (const s of moveScenarios) {
    test(s.name, async () => {
      const moved = { ...visit, start: new Date(s.event.start), end: new Date(s.event.end), allDay: s.event.allDay };
      const onEventUpdate = vi.fn();
      await render(<App start={[moved]} defaultDate={moved.start} defaultView={s.view} options={{ firstDayOfWeek: s.weekStart }} onEventUpdate={onEventUpdate} />);
      await grab();
      await press(...s.keys);
      expect(onEventUpdate.mock.calls).toEqual(
        s.expected ? [[{ ...moved, start: new Date(s.expected.start), end: new Date(s.expected.end) }]] : []
      );
      // The focus stays on the event, wherever it is now.
      expect(active()).toBe(event());
      expect(ghost()).toBeNull();
      expect(daysShown(moved.start, s.view, s.weekStart).length).toBeGreaterThan(0);
    });
  }
});

describe('Moving an event', () => {
  test('shows the new place and reads it out, and the old place stays visible', async () => {
    await render(<App />);
    await grab();
    expect(status()).toContain('Moving "Site visit". Use the arrow keys');
    await press('ArrowRight', 'ArrowDown');
    expect(status()).toBe('Thursday, February 19, 2026, 09:15 to 11:15');
    expect(ghost()!.textContent).toBe('09:15 - 11:15');
    expect(ghost()!.closest<HTMLElement>('[data-slot]')!.dataset['slot']).toBe('2026-02-19-18');
    expect(event().closest<HTMLElement>('[data-slot]')!.dataset['slot']).toBe('2026-02-18-18');
    await press('Escape');
    expect(status()).toBe('Stopped. "Site visit" has not changed');
  });

  test('keeps the new place in the visible part of the hours', async () => {
    await render(<App height={420} />);
    await grab();
    await press(...Array<string>(40).fill('ArrowDown'));
    const body = find('.beez-scheduler__timeline-body').getBoundingClientRect();
    expect(ghost()!.getBoundingClientRect().bottom).toBeLessThanOrEqual(body.bottom + 1);
    expect(ghost()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(body.top - 1);
  });

  test('marks the day in the month', async () => {
    await render(<App defaultView="month" />);
    await grab();
    await press('ArrowDown');
    expect(Array.from(document.querySelectorAll<HTMLElement>('.beez-scheduler__day--target'), day => day.dataset['date'])).toEqual(['2026-02-25']);
  });

  test('tells the app where it was, and can be undone', async () => {
    const [onEventUpdate, onEventDrop, onEventResize] = [vi.fn(), vi.fn(), vi.fn()];
    await render(<App {...{ onEventUpdate, onEventDrop, onEventResize }} />);
    await grab();
    await press('ArrowDown', 'Enter');
    expect(onEventDrop).toHaveBeenCalledExactlyOnceWith({ event: later, previous: visit });
    expect(message()).toContain('"Site visit" is now Wednesday, February 18, 2026, 09:15 to 11:15');
    await userEvent.click(button('Undo'));
    expect(onEventUpdate).toHaveBeenLastCalledWith(visit);
    await expect.poll(status).toContain('"Site visit" is back at');
    expect(document.querySelector('.beez-scheduler__message button')?.textContent).not.toBe('Undo');
    expect(active()).toBe(event());
    await grab();
    await press({ key: 'ArrowUp', shiftKey: true }, 'Enter');
    expect(onEventResize).toHaveBeenCalledTimes(1);
    expect(onEventDrop).toHaveBeenCalledTimes(2);
  });

  test('gives Undo to an app that shows the messages itself', async () => {
    const heard: SchedulerMessage[] = [];
    const onEventUpdate = vi.fn();
    await render(<App messages="none" onMessage={next => heard.push(next)} onEventUpdate={onEventUpdate} />);
    await grab();
    await press('ArrowDown', 'Enter');
    await act(async () => heard[0].undo!());
    expect(onEventUpdate.mock.calls).toEqual([[later], [visit]]);
  });

  test('waits for the app in its new place, and goes back when saving fails', async () => {
    let fail = (_: Error) => {};
    const onEventDrop = vi.fn();
    await render(<App save={() => new Promise((_, reject) => { fail = reject; })} onEventDrop={onEventDrop} />);
    await grab();
    await press('ArrowRight', 'Enter');
    expect(event().className).toContain('--pale');
    expect(event().closest<HTMLElement>('[data-slot]')!.dataset['slot']).toBe('2026-02-19-18');
    await press('m', 'ArrowDown', 'Enter'); // Not again while it waits.
    await act(async () => fail(new Error('The server can not be reached.')));
    expect(message()).toContain('"Site visit" stays where it was. The server can not be reached.');
    expect(event().closest<HTMLElement>('[data-slot]')!.dataset['slot']).toBe('2026-02-18-18');
    expect(event().className).not.toContain('--pale');
    expect(active()).toBe(event());
    expect(onEventDrop).not.toHaveBeenCalled();
  });

  test('stops when the user goes on to something else', async () => {
    const onEventUpdate = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} />);
    await grab();
    await press('ArrowDown');
    await userEvent.click(button('Month'));
    expect(status()).toContain('Showing February 2026');
    expect(document.querySelector('.beez-scheduler__day--target')).toBeNull();
    expect(onEventUpdate).not.toHaveBeenCalled();
  });
});

describe('What the app allows', () => {
  const noThursday: SchedulerProps['allowChange'] = (_, { start }) => (start.getDay() === 4 ? 'This is a day off.' : true);

  test('refuses a place, with the reason of the app', async () => {
    const onEventUpdate = vi.fn();
    await render(<App allowChange={noThursday} onEventUpdate={onEventUpdate} />);
    await grab();
    await press('ArrowRight');
    expect(ghost()!.textContent).toBe('This is a day off.');
    expect(status()).toBe('Thursday, February 19, 2026, 09:00 to 11:00. This is a day off.');
    await press('Enter');
    expect(message()).toContain('"Site visit" stays where it was. This is a day off.');
    expect(onEventUpdate).not.toHaveBeenCalled();
    await grab();
    await press('ArrowRight', 'ArrowRight', 'Enter');
    expect(onEventUpdate).toHaveBeenCalledTimes(1);
  });

  test('refuses it in the dialog too', async () => {
    const onEventUpdate = vi.fn();
    await render(<App allowChange={noThursday} onEventUpdate={onEventUpdate} />);
    await userEvent.click(event());
    await userEvent.fill(find('dialog [name="startDate"]'), '2026-02-19');
    await userEvent.fill(find('dialog [name="endDate"]'), '2026-02-19');
    await userEvent.click(button('Save'));
    await expect.poll(() => find('dialog [role="alert"]').innerText).toBe('This is a day off.');
    expect(onEventUpdate).not.toHaveBeenCalled();
  });

  test('a locked event does not move, and opens to read', async () => {
    const onEventUpdate = vi.fn();
    await render(<App start={[{ ...visit, editable: false, description: 'Bring the plans' }]} onEventUpdate={onEventUpdate} />);
    await grab();
    expect(status()).toBe('"Site visit" is locked and can not be moved');
    expect(event().getAttribute('aria-keyshortcuts')).toBeNull();
    await press('Enter');
    expect(find('dialog[open]').innerText).toContain('This event is locked.');
    expect(find('dialog[open]').innerText).toContain('Bring the plans');
    expect(find('dialog input')).toBeNull();
  });

  for (const [name, props] of [
    ['when dragging is switched off', { options: { dragging: false } }],
    ['when the scheduler is not editable', { editable: false }],
    ['in the list', { defaultView: 'list' }],
  ] as [string, SchedulerProps][]) {
    test(`nothing moves ${name}`, async () => {
      const onEventUpdate = vi.fn();
      await render(<App {...props} onEventUpdate={onEventUpdate} />);
      await grab();
      expect(status()).toBe('');
      await press('ArrowDown');
      expect(ghost()).toBeNull();
      expect(onEventUpdate).not.toHaveBeenCalled();
    });
  }

  test('the step can be another one', async () => {
    const onEventUpdate = vi.fn();
    await render(<App options={{ dragStep: 60 }} onEventUpdate={onEventUpdate} />);
    await grab();
    await press('ArrowDown', 'Enter');
    expect(onEventUpdate.mock.calls[0][0].start).toEqual(new Date(2026, 1, 18, 10));
  });
});

for (const scheme of ['light', 'dark']) {
  test(`axe finds no problems while an event moves, and after it, in ${scheme}`, async () => {
    document.documentElement.style.colorScheme = scheme;
    await render(<App allowChange={(_, { start }) => start.getDay() !== 4} />);
    const check = async () => (await axe.run(document.body, { rules: { region: { enabled: false }, 'page-has-heading-one': { enabled: false } } }))
      .violations.map(violation => `${violation.id}: ${violation.nodes[0].html}`);
    await grab();
    await press('ArrowDown', 'Enter');
    expect(await check()).toEqual([]);
    await grab();
    await press('ArrowRight', 'Enter');
    expect(message()).toContain('Event Not Changed');
    expect(await check()).toEqual([]);
  });
}
