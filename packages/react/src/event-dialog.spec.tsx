import axe from 'axe-core';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Scheduler, type SchedulerEvent, type SchedulerProps } from './index.js';
import './styles.css';

const visit: SchedulerEvent = {
  id: 'visit', title: 'Site visit', start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11), data: { job: 7 },
};

/** An app that keeps its events itself, and saves after `wait` has answered. */
function App({ wait, start = [visit], ...props }: SchedulerProps & { wait?: () => Promise<unknown>; start?: SchedulerEvent[] }) {
  const [events, setEvents] = useState(start);
  return (
    <StrictMode>
      <Scheduler defaultDate={visit.start} events={events}
        onEventCreate={async event => {
          await wait?.();
          setEvents(last => [...last, event]);
        }}
        onEventUpdate={async event => {
          await wait?.();
          setEvents(last => last.map(e => (e.id === event.id ? event : e)));
        }}
        onEventDelete={async id => {
          await wait?.();
          setEvents(last => last.filter(e => e.id !== id));
        }}
        {...props} />
    </StrictMode>
  );
}

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const event = (id = 'visit') => find(`[data-event-id="${id}"]`);
const input = (name: string) => find(`dialog [name="${name}"]`) as HTMLInputElement;
const button = (name: string) => page.getByRole('button', { name, exact: true });
const dialogs = () => document.querySelectorAll('dialog[open]').length;
const active = () => document.activeElement as HTMLElement;
const status = () => find('[role="status"]').textContent;

describe('Adding an event', () => {
  test('with the button, on the day that is chosen', async () => {
    const onEventCreate = vi.fn();
    await render(<Scheduler defaultDate={visit.start} options={{ defaultEventDuration: 60 }} onEventCreate={onEventCreate} />);
    await userEvent.click(find('[data-date="2026-02-20"]'));
    await userEvent.click(button('Add event'));
    expect(active()).toBe(input('title'));
    await userEvent.keyboard('Contoso visit{Enter}');
    await expect.poll(dialogs).toBe(0);
    const [created] = onEventCreate.mock.calls[0] as [SchedulerEvent];
    expect(onEventCreate).toHaveBeenCalledTimes(1);
    expect(created).toMatchObject({ id: expect.stringMatching(/^event-/), title: 'Contoso visit' });
    expect(created.start.toDateString()).toBe(new Date(2026, 1, 20).toDateString());
    expect(created.end.getTime() - created.start.getTime()).toBe(3_600_000);
    expect(active().textContent).toBe('Add event');
  });

  for (const view of ['week', 'day'] as const) {
    test(`with Enter, a double-click and the button, at a time in the ${view} view`, async () => {
      await render(<App defaultView={view} />);
      const slot = find('[data-slot="2026-02-18-28"]');
      slot.focus();
      await userEvent.keyboard('{Enter}');
      expect([input('startDate').value, input('startTime').value, input('endTime').value]).toEqual(['2026-02-18', '14:00', '14:30']);
      await userEvent.keyboard('{Escape}');
      expect(dialogs()).toBe(0);
      expect(active()).toBe(slot);
      await userEvent.click(button('Add event'));
      expect(input('startTime').value).toBe('14:00');
      await userEvent.click(button('Cancel'));
      await userEvent.dblClick(find('[data-slot="2026-02-18-30"]'));
      expect(input('startTime').value).toBe('15:00');
      expect(dialogs()).toBe(1);
    });
  }

  test('in the list view, on the date shown', async () => {
    await render(<App defaultView="list" />);
    await userEvent.click(button('Add event'));
    expect(input('startDate').value).toBe('2026-02-18');
  });

  test('is not possible when the app has no answer for it, or is not editable', async () => {
    const { rerender } = await render(<Scheduler defaultDate={visit.start} events={[visit]} />);
    for (const props of [{}, { editable: false, onEventCreate: vi.fn(), onEventUpdate: vi.fn() }]) {
      await rerender(<Scheduler defaultDate={visit.start} events={[visit]} {...props} />);
      expect(button('Add event').query()).toBeNull();
      await userEvent.dblClick(find('[data-date="2026-02-20"]'));
      await userEvent.click(event());
      expect(dialogs()).toBe(0);
    }
  });
});

describe('Changing an event', () => {
  test('keeps what the dialog does not show, says it is done, and gives the focus back', async () => {
    const onEventUpdate = vi.fn();
    const onMessage = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} onMessage={onMessage} />);
    await userEvent.click(event());
    await userEvent.fill(input('title'), 'Contoso visit');
    await userEvent.fill(input('endTime'), '12:00');
    await userEvent.click(button('Save'));
    await expect.poll(dialogs).toBe(0);
    expect(onEventUpdate).toHaveBeenCalledExactlyOnceWith({ ...visit, title: 'Contoso visit', end: new Date(2026, 1, 18, 12) });
    expect(status()).toBe('Event Updated Successfully. Event "Contoso visit" has been updated');
    expect(find('.beez-scheduler__message--inline').textContent).toContain('Event Updated Successfully');
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(active()).toBe(event());
  });

  test('follows the event when it moves to another day', async () => {
    await render(<App />);
    event().focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.fill(input('startDate'), '2026-02-20');
    await userEvent.fill(input('endDate'), '2026-02-20');
    await userEvent.click(button('Save'));
    await expect.poll(dialogs).toBe(0);
    await expect.poll(active).toBe(event());
    expect(event().closest<HTMLElement>('[data-date]')!.dataset['date']).toBe('2026-02-20');
  });

  test('shows what is wrong, marks the field, and does not save', async () => {
    const onEventUpdate = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} />);
    await userEvent.click(event());
    await userEvent.clear(input('title'));
    await userEvent.fill(input('endTime'), '09:00');
    await userEvent.click(button('Save'));
    expect(find('dialog [role="alert"]').innerText).toBe('Title is required\nEnd date must be after start date');
    expect(active()).toBe(input('title'));
    expect(input('title').getAttribute('aria-invalid')).toBe('true');
    await userEvent.keyboard('A');
    expect(find('dialog [role="alert"]').innerText).toBe('End date must be after start date');
    await userEvent.click(button('Save'));
    expect(active()).toBe(input('endDate'));
    expect(onEventUpdate).not.toHaveBeenCalled();
  });

  test('makes it a whole day, and gives it a colour', async () => {
    const onEventUpdate = vi.fn();
    await render(<App onEventUpdate={onEventUpdate} />);
    await userEvent.click(event());
    expect(input('backgroundColor').value).toBe('#7c3aed');
    await userEvent.click(button('All Day'));
    expect(input('startTime')).toBeNull();
    await userEvent.fill(input('backgroundColor'), '#ff0000');
    await userEvent.click(button('Save'));
    await expect.poll(dialogs).toBe(0);
    expect(onEventUpdate).toHaveBeenCalledExactlyOnceWith({
      ...visit, allDay: true, start: new Date(2026, 1, 18), end: new Date(2026, 1, 18, 23, 59, 59), backgroundColor: '#ff0000',
    });
  });
});

describe('Waiting for the app', () => {
  beforeEach(() => page.viewport(700, 500));
  afterEach(() => page.viewport(1000, 800));

  test('stays open until it has saved, and can not be closed or saved twice', async () => {
    let answer = () => {};
    const wait = vi.fn(() => new Promise<void>(resolve => { answer = resolve; }));
    await render(<App wait={wait} />);
    await userEvent.click(event());
    await userEvent.click(button('Save'));
    await userEvent.click(button('Save'), { force: true });
    await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(button('Close'), { force: true });
    expect(dialogs()).toBe(1);
    expect(wait).toHaveBeenCalledTimes(1);
    expect(status()).toBe('');
    answer();
    await expect.poll(dialogs).toBe(0);
    expect(status()).toContain('Event Updated Successfully');
  });

  test('keeps everything that was typed when saving fails, and can try again', async () => {
    const wait = vi.fn().mockRejectedValueOnce(new Error('The server can not be reached. Please try again.')).mockResolvedValue(undefined);
    await render(<App wait={wait} />);
    await userEvent.click(event());
    await userEvent.fill(input('title'), 'Contoso visit');
    await userEvent.click(button('Save'));
    await expect.poll(() => find('dialog [role="alert"]').innerText).toBe('The server can not be reached. Please try again.');
    // Visible without scrolling, also in a low window.
    const error = find('.beez-scheduler__errors').getBoundingClientRect();
    expect(document.elementFromPoint(error.left + 20, error.top + error.height / 2)?.closest('[role="alert"]')).not.toBeNull();
    expect(input('title').value).toBe('Contoso visit');
    expect(active().textContent).toBe('Save');
    await userEvent.click(button('Save'));
    await expect.poll(dialogs).toBe(0);
    expect(event().textContent).toContain('Contoso visit');
  });
});

describe('Deleting an event', () => {
  test('asks first, with the focus on Cancel, and then keeps the focus on its day', async () => {
    await render(<App />);
    await userEvent.click(event());
    await userEvent.click(button('Delete'));
    expect(dialogs()).toBe(2);
    expect(active().textContent).toBe('Cancel');
    await userEvent.keyboard('{Enter}');
    expect(dialogs()).toBe(1);
    expect(active().textContent).toBe('Delete');
    await userEvent.keyboard('{Enter}');
    await userEvent.click(button('Yes, Delete Event'));
    await expect.poll(dialogs).toBe(0);
    expect(event()).toBeNull();
    await expect.poll(() => active().dataset['date']).toBe('2026-02-18');
    expect(status()).toBe('Event Deleted Successfully. Event "Site visit" has been removed');
  });

  test('stays in the dialog when it fails', async () => {
    await render(<App wait={() => Promise.reject(new Error('Not allowed.'))} />);
    await userEvent.click(event());
    await userEvent.click(button('Delete'));
    await userEvent.click(button('Yes, Delete Event'));
    await expect.poll(() => find('dialog [role="alert"]').innerText).toBe('Not allowed.');
    expect(event()).not.toBeNull();
  });
});

describe('Messages and tips', () => {
  test('shows a toast in the corner, or leaves it to the app', async () => {
    const { rerender } = await render(<App messages="toast" />);
    await userEvent.click(event());
    await userEvent.click(button('Save'));
    await expect.poll(() => document.querySelector('.beez-scheduler__message--toast:popover-open')?.textContent).toContain('Site visit');
    await userEvent.click(button('Dismiss message'));
    expect(find('.beez-scheduler__message')).toBeNull();
    const onMessage = vi.fn();
    await rerender(<App messages="none" onMessage={onMessage} />);
    await userEvent.click(event());
    await userEvent.click(button('Save'));
    await expect.poll(() => onMessage.mock.calls.length).toBe(1);
    expect(find('.beez-scheduler__message')).toBeNull();
  });

  test('explains a button on keyboard focus, and hides on Escape', async () => {
    await render(<App />);
    await userEvent.tab();
    await expect.poll(() => document.querySelector('[role="tooltip"]')?.textContent).toBe('Go to current date');
    expect(active().getAttribute('aria-describedby')).toBe(find('[role="tooltip"]').id);
    await userEvent.keyboard('{Escape}');
    expect(find('[role="tooltip"]')).toBeNull();
  });
});

describe('Accessibility of the dialogs', () => {
  for (const scheme of ['light', 'dark']) {
    test(`axe finds no problems, in ${scheme}`, async () => {
      document.documentElement.style.colorScheme = scheme;
      await render(<App start={[{ ...visit, description: 'Bring the plans' }]} />);
      const check = async () => (await axe.run(document.body, { rules: { region: { enabled: false }, 'page-has-heading-one': { enabled: false } } }))
        .violations.map(violation => `${violation.id}: ${violation.nodes[0].html}`);
      await userEvent.click(event());
      await userEvent.clear(input('title'));
      await userEvent.click(button('Save'));
      expect(await check()).toEqual([]);
      await userEvent.click(button('Delete'));
      expect(await check()).toEqual([]);
      document.documentElement.style.colorScheme = '';
    });
  }
});

describe('A typed time', () => {
  test('is saved as it was typed', async () => {
    const onEventUpdate = vi.fn();
    await render(<Scheduler defaultDate={visit.start} events={[visit]} onEventUpdate={onEventUpdate} />);
    await userEvent.click(event());
    await userEvent.fill(input('startTime'), '10:10');
    await userEvent.fill(input('endTime'), '23:50');
    await userEvent.click(input('title'));
    expect([input('startTime').value, input('endTime').value]).toEqual(['10:10', '23:50']);
    expect(input('startTime').validity.valid).toBe(true);
    await userEvent.click(button('Save'));
    expect(onEventUpdate).toHaveBeenCalledWith({ ...visit, start: new Date(2026, 1, 18, 10, 10), end: new Date(2026, 1, 18, 23, 50) });
  });
});
