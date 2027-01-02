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

/** The mouse, in screen pixels from the middle of the top of an event. One day is a column, and an hour 120 pixels. */
function mouse(id = 'visit', part?: string) {
  const taken = part ? event(id).querySelector<HTMLElement>(part)! : event(id);
  const box = taken.getBoundingClientRect();
  return mouseFrom(taken, { x: box.left + box.width / 2, y: part ? box.top + 4 : Math.max(box.top, find('.beez-scheduler__timeline-body').getBoundingClientRect().top) + 60 });
}

/** The mouse, pressed on an element at a point. Its moves are counted from there. */
function mouseFrom(taken: HTMLElement, start: { x: number; y: number }) {
  const send = (type: string, x: number, y: number, init: PointerEventInit = {}) => act(async () => {
    const target = type === 'pointerdown' ? taken : document.elementFromPoint(start.x + x, start.y + y) ?? document.body;
    target.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1,
      clientX: start.x + x, clientY: start.y + y, ...init,
    }));
  });
  return {
    down: (init?: PointerEventInit) => send('pointerdown', 0, 0, init),
    move: (x: number, y: number, init?: PointerEventInit) => send('pointermove', x, y, init),
    up: async (x: number, y: number) => {
      // The browser sends the click right after it.
      const target = document.elementFromPoint(start.x + x, start.y + y) as HTMLElement | null;
      await act(async () => {
        target?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, pointerType: 'mouse', clientX: start.x + x, clientY: start.y + y }));
        target?.click();
      });
    },
  };
}
const column = () => find('[data-slot$="-0"]').getBoundingClientRect().width;
const dialog = () => document.querySelector('dialog[open]');

describe('Moving with the mouse', () => {
  test('carries an event to another day and time, and opens and chooses nothing', async () => {
    const [onEventUpdate, onEventDrop, onDateSelect] = [vi.fn(), vi.fn(), vi.fn()];
    await render(<App {...{ onEventUpdate, onEventDrop, onDateSelect }} />);
    await act(async () => event().scrollIntoView());
    const hand = mouse();
    await hand.down();
    await hand.move(column(), 70);
    expect(ghost()!.textContent).toBe('09:30 - 11:30');
    expect(find('.beez-scheduler').className).toContain('--dragging');
    expect(onEventUpdate).not.toHaveBeenCalled();
    await hand.up(column(), 70);
    const moved = { ...visit, start: new Date(2026, 1, 19, 9, 30), end: new Date(2026, 1, 19, 11, 30) };
    expect(onEventUpdate).toHaveBeenCalledExactlyOnceWith(moved);
    expect(onEventDrop).toHaveBeenCalledExactlyOnceWith({ event: moved, previous: visit });
    expect(message()).toContain('Undo');
    expect(ghost()).toBeNull();
    expect(dialog()).toBeNull();
    expect(onDateSelect).not.toHaveBeenCalled();
  });

  test('a click that moves a little still opens the event', async () => {
    const onEventUpdate = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} />);
    await act(async () => event().scrollIntoView());
    const hand = mouse();
    await hand.down();
    await hand.move(2, 3);
    expect(ghost()).toBeNull();
    await hand.up(2, 3);
    expect(dialog()).not.toBeNull();
    expect(onEventUpdate).not.toHaveBeenCalled();
  });

  test('Escape stops it, and releasing the mouse then does nothing', async () => {
    const onEventUpdate = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} />);
    await act(async () => { event().scrollIntoView(); event().focus(); });
    const hand = mouse();
    await hand.down();
    await hand.move(column(), 0);
    await press('ArrowDown'); // The keys belong to the mouse now.
    expect(ghost()!.textContent).toBe('09:00 - 11:00');
    await press('Escape');
    expect(ghost()).toBeNull();
    await hand.move(column(), 60);
    expect(ghost()).toBeNull();
    await hand.up(0, 0);
    expect(onEventUpdate).not.toHaveBeenCalled();
    expect(dialog()).toBeNull();
  });

  test('stops when the mouse was released outside the page', async () => {
    const onEventUpdate = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} />);
    await act(async () => event().scrollIntoView());
    const hand = mouse();
    await hand.down();
    await hand.move(column(), 0);
    await hand.move(column(), 40, { buttons: 0 });
    expect(ghost()).toBeNull();
    expect(onEventUpdate).not.toHaveBeenCalled();
  });

  test('scrolls near the edge of the hours', async () => {
    await render(<App height={420} />);
    await act(async () => event().scrollIntoView());
    const body = find('.beez-scheduler__timeline-body');
    const hand = mouse();
    await hand.down();
    const before = body.scrollTop;
    await hand.move(0, body.getBoundingClientRect().bottom - event().getBoundingClientRect().top - 60);
    await expect.poll(() => body.scrollTop).toBeGreaterThan(before + 100);
    expect(ghost()!.textContent).not.toContain('09:00');
    await hand.up(0, 0);
  });

  test('shows a refused place, and leaves the event where it was', async () => {
    const onEventUpdate = vi.fn();
    await render(<App allowChange={(_, { start }) => (start.getDay() === 4 ? 'This is a day off.' : true)} onEventUpdate={onEventUpdate} />);
    await act(async () => event().scrollIntoView());
    const hand = mouse();
    await hand.down();
    await hand.move(column(), 0);
    expect(ghost()!.textContent).toBe('This is a day off.');
    await hand.up(column(), 0);
    expect(message()).toContain('"Site visit" stays where it was. This is a day off.');
    expect(onEventUpdate).not.toHaveBeenCalled();
  });

  for (const [name, init, start] of [
    ['a finger', { pointerType: 'touch' }, visit],
    ['the right button', { button: 2, buttons: 2 }, visit],
    ['a locked event', {}, { ...visit, editable: false }],
  ] as [string, PointerEventInit, SchedulerEvent][]) {
    test(`${name} moves nothing`, async () => {
      await render(<App start={[start]} />);
      await act(async () => event().scrollIntoView());
      const hand = mouse();
      await hand.down(init);
      await hand.move(column(), 60, init);
      expect(ghost()).toBeNull();
    });
  }

  test('the lower edge makes it longer or shorter', async () => {
    const [onEventUpdate, onEventDrop, onEventResize] = [vi.fn(), vi.fn(), vi.fn()];
    await render(<App {...{ onEventUpdate, onEventDrop, onEventResize }} />);
    await act(async () => event().scrollIntoView());
    const hand = mouse('visit', '.beez-scheduler__resize-handle');
    await hand.down();
    await hand.move(column(), -60);
    // The day stays, also when the mouse goes to the side.
    expect(ghost()!.textContent).toBe('09:00 - 10:30');
    expect(find('.beez-scheduler').className).toContain('--resizing');
    await hand.up(column(), -60);
    const shorter = { ...visit, end: new Date(2026, 1, 18, 10, 30) };
    expect(onEventUpdate).toHaveBeenCalledExactlyOnceWith(shorter);
    expect(onEventResize).toHaveBeenCalledExactlyOnceWith({ event: shorter, previous: visit });
    expect(onEventDrop).not.toHaveBeenCalled();
    expect(message()).toContain('Event Length Changed');
    expect(dialog()).toBeNull();
  });

  test('the edge is only where the event ends, and only when it can change', async () => {
    const night = { ...visit, id: 'night', start: new Date(2026, 1, 16, 22), end: new Date(2026, 1, 17, 6) };
    await render(<App start={[night, { ...visit, editable: false }]} />);
    const edges = Array.from(document.querySelectorAll('.beez-scheduler__resize-handle'), edge => edge.closest<HTMLElement>('[data-slot]')!.dataset['slot']);
    expect(edges).toEqual(['2026-02-17-0']);
  });

  const conference = { ...visit, start: new Date(2026, 1, 17), end: new Date(2026, 1, 18, 23, 59, 59), allDay: true };

  test('carries an event to another day and week of the month, and keeps its time', async () => {
    const onEventUpdate = vi.fn();
    await render(<App defaultView="month" onEventUpdate={onEventUpdate} />);
    const [from, to] = ['2026-02-18', '2026-02-26'].map(day => find(`[data-date="${day}"]`).getBoundingClientRect());
    const hand = mouse('visit', '.beez-scheduler__month-event-title');
    await hand.down();
    await hand.move(to.left - from.left, to.top - from.top);
    expect(Array.from(document.querySelectorAll<HTMLElement>('.beez-scheduler__day--target'), day => day.dataset['date'])).toEqual(['2026-02-26']);
    await hand.up(to.left - from.left, to.top - from.top);
    expect(onEventUpdate).toHaveBeenCalledExactlyOnceWith({ ...visit, start: new Date(2026, 1, 26, 9), end: new Date(2026, 1, 26, 11) });
    expect(dialog()).toBeNull();
  });

  test('carries a long event to other days', async () => {
    const onEventUpdate = vi.fn();
    await render(<App start={[conference]} onEventUpdate={onEventUpdate} />);
    const hand = mouse('visit', '.beez-scheduler__resize-handle');
    const wide = column();
    // Not the edge, but the bar next to it.
    await act(async () => event().dispatchEvent(new PointerEvent('pointerdown', {
      bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: event().getBoundingClientRect().right - 20, clientY: event().getBoundingClientRect().top + 4,
    })));
    await hand.move(wide, 200);
    expect(ghost()!.style.gridColumn).toBe('4 / span 2');
    await hand.up(wide, 0);
    expect(onEventUpdate).toHaveBeenCalledExactlyOnceWith({ ...conference, start: new Date(2026, 1, 18), end: new Date(2026, 1, 19, 23, 59, 59) });
  });

  test('the right edge of a long event changes its last day', async () => {
    const onEventResize = vi.fn();
    await render(<App start={[conference]} onEventResize={onEventResize} />);
    const hand = mouse('visit', '.beez-scheduler__resize-handle');
    const wide = column();
    await hand.down();
    await hand.move(2 * wide, 0);
    expect(ghost()!.style.gridColumn).toBe('3 / span 4');
    expect(find('.beez-scheduler').className).toContain('--resizing-days');
    await hand.up(2 * wide, 0);
    expect(onEventResize).toHaveBeenCalledExactlyOnceWith({ event: { ...conference, end: new Date(2026, 1, 20, 23, 59, 59) }, previous: conference });
    expect(dialog()).toBeNull();
  });

  test('a long event that goes on after the week has no edge', async () => {
    await render(<App start={[{ ...conference, end: new Date(2026, 1, 24, 23, 59) }]} />);
    expect(find('.beez-scheduler__long-event')).not.toBeNull();
    expect(find('.beez-scheduler__resize-handle')).toBeNull();
  });

  /** The mouse on an empty time or day. */
  async function empty(selector: string) {
    // A real press gives focus too.
    await act(async () => { find(selector).scrollIntoView({ block: 'center' }); find(selector).focus(); });
    const box = find(selector).getBoundingClientRect();
    return mouseFrom(find(selector), { x: box.left + box.width / 2, y: box.top + 5 });
  }
  const field = (label: string) => page.getByLabelText(label, { exact: false }).element() as HTMLInputElement;

  for (const [name, slots, times] of [['down', 1.25, ['13:00', '13:45']], ['up', -1.25, ['12:15', '13:15']]] as const) {
    test(`draws a new event over empty times, ${name}`, async () => {
      const [onEventCreate, onDateSelect] = [vi.fn(), vi.fn()];
      await render(<App {...{ onEventCreate, onDateSelect }} />);
      const hand = await empty('[data-slot="2026-02-19-26"]');
      const y = slots * find('[data-slot="2026-02-19-26"]').getBoundingClientRect().height;
      await hand.down();
      await hand.move(0, y);
      // The day stays, also when the mouse goes to the side.
      await hand.move(column(), y);
      expect(ghost()!.textContent).toBe(times.join(' - '));
      expect(ghost()!.closest<HTMLElement>('[data-slot]')!.dataset['slot']).toContain('2026-02-19');
      expect(find('.beez-scheduler').className).toContain('--drawing');
      expect(dialog()).toBeNull();
      await hand.up(0, y);
      expect(ghost()).toBeNull();
      expect(dialog()).not.toBeNull();
      expect([field('Start Time').value, field('End Time').value]).toEqual(times);
      expect(field('Start Date').value).toBe('2026-02-19');
      // Nothing is saved until Save.
      expect(onEventCreate).not.toHaveBeenCalled();
      expect(onDateSelect).not.toHaveBeenCalled();
    });
  }

  test('draws a whole-day event over the days of the month', async () => {
    const onEventCreate = vi.fn();
    await render(<App defaultView="month" onEventCreate={onEventCreate} />);
    const [from, to] = ['2026-02-12', '2026-02-10'].map(day => find(`[data-date="${day}"]`).getBoundingClientRect());
    const hand = await empty('[data-date="2026-02-12"]');
    await hand.down();
    await hand.move(20, 0);
    expect(find('.beez-scheduler__day--target')).toBeNull();
    await hand.move(to.left - from.left, 0);
    expect(document.querySelectorAll('.beez-scheduler__day--target')).toHaveLength(3);
    await hand.up(to.left - from.left, 0);
    expect([field('Start Date').value, field('End Date').value]).toEqual(['2026-02-10', '2026-02-12']);
    await userEvent.fill(field('Title'), 'Training');
    await userEvent.keyboard('{Enter}');
    expect(onEventCreate).toHaveBeenCalledTimes(1);
    expect(onEventCreate.mock.calls[0][0]).toMatchObject({
      title: 'Training', allDay: true, start: new Date(2026, 1, 10), end: new Date(2026, 1, 12, 23, 59, 59),
    });
  });

  test('the dialog can be used at once after drawing', async () => {
    await render(<App onEventCreate={vi.fn()} />);
    const hand = await empty('[data-slot="2026-02-19-26"]');
    await hand.down();
    await hand.move(0, 60);
    await hand.up(0, 60);
    await act(async () => dialog()!.querySelector<HTMLElement>('[type="submit"]')!.click());
    expect(dialog()!.querySelector('[role="alert"]')!.textContent).toContain('Title');
  });

  test('a click that moves a little still chooses the time', async () => {
    const onDateSelect = vi.fn();
    await render(<App onEventCreate={vi.fn()} onDateSelect={onDateSelect} />);
    const hand = await empty('[data-slot="2026-02-19-26"]');
    await hand.down();
    await hand.move(4, 6);
    await hand.up(4, 6);
    expect(dialog()).toBeNull();
    expect(onDateSelect).toHaveBeenCalledTimes(1);
  });

  test('Escape stops drawing, and releasing the mouse then opens nothing', async () => {
    await render(<App onEventCreate={vi.fn()} />);
    const hand = await empty('[data-slot="2026-02-19-26"]');
    await hand.down();
    await hand.move(0, 60);
    await press('Escape');
    expect(ghost()).toBeNull();
    await hand.up(0, 60);
    expect(dialog()).toBeNull();
  });

  test('a new event that the app does not allow says why, and opens no dialog', async () => {
    const allowChange = (change: { start: Date }) => (change.start.getHours() >= 12 ? 'The afternoon is closed.' : true);
    await render(<App onEventCreate={vi.fn()} allowChange={allowChange} />);
    const hand = await empty('[data-slot="2026-02-19-26"]');
    await hand.down();
    await hand.move(0, 60);
    expect(ghost()!.textContent).toBe('The afternoon is closed.');
    await hand.up(0, 60);
    expect(message()).toContain('Event Not Added');
    expect(message()).toContain('The afternoon is closed.');
    expect(dialog()).toBeNull();
  });

  for (const [name, props, init] of [
    ['a finger', { onEventCreate: vi.fn() }, { pointerType: 'touch' }],
    ['no way to add events', {}, {}],
    ['a scheduler to read', { onEventCreate: vi.fn(), editable: false }, {}],
    ['dragging switched off', { onEventCreate: vi.fn(), options: { dragging: false } }, {}],
  ] as [string, Partial<SchedulerProps>, PointerEventInit][]) {
    test(`draws nothing with ${name}`, async () => {
      await render(<App {...props} />);
      const hand = await empty('[data-slot="2026-02-19-26"]');
      await hand.down(init);
      await hand.move(0, 60, init);
      expect(ghost()).toBeNull();
    });
  }

  test('works with a real mouse', async () => {
    const onEventUpdate = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} />);
    await act(async () => event().scrollIntoView({ block: 'nearest' }));
    await userEvent.dragAndDrop(event(), find('[data-slot="2026-02-20-20"]'));
    expect(onEventUpdate).toHaveBeenCalledTimes(1);
    expect(onEventUpdate.mock.calls[0][0].start.getDate()).toBe(20);
    expect(dialog()).toBeNull();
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
