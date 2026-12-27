import axe from 'axe-core';
import { dateKey, parseDateKey } from '@beez365/scheduler-core';
import {
  barNavigationScenarios, eventKeyScenarios, listNavigationScenarios, monthNavigationScenarios, timelineNavigationScenarios,
} from '@beez365/scheduler-core/testing';
import { act, StrictMode, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Scheduler, type SchedulerEvent } from './index.js';
import './styles.css';
import styles from './styles.css?raw';

afterEach(() => {
  document.documentElement.style.colorScheme = '';
});

const visit: SchedulerEvent = { id: 'visit', title: 'Site visit', start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11) };
const review: SchedulerEvent = { id: 'review', title: 'Contoso review', start: new Date(2026, 1, 18, 14), end: new Date(2026, 1, 18, 15) };
const february = new Date(2026, 1, 10);

function find(selector: string): HTMLElement {
  return document.querySelector<HTMLElement>(selector)!;
}

const day = (key: string) => find(`[data-date="${key}"]`);
const event = (id: string) => find(`[data-event-id="${id}"]`);
const active = () => document.activeElement as HTMLElement;
const title = () => find('h3').textContent;

/** A key press with every detail of the scenario, such as a held key. */
async function press(init: KeyboardEventInit): Promise<void> {
  await act(async () => {
    active().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
  });
}

async function focus(element: HTMLElement): Promise<void> {
  await act(async () => element.focus());
}

describe('Shared scenarios: month view keyboard navigation', () => {
  for (const s of monthNavigationScenarios) {
    test(s.name, async () => {
      const onDateChange = vi.fn();
      await render(
        <StrictMode>
          <Scheduler defaultDate={parseDateKey(s.shown)} options={{ firstDayOfWeek: s.weekStart }} onDateChange={onDateChange} />
        </StrictMode>
      );
      await focus(day(s.focused));
      await press(s.key);
      expect(active().dataset['date']).toBe(s.expected);
      expect(onDateChange.mock.calls.map(([date]) => dateKey(date))).toEqual(s.periodChanged ? [s.expected] : []);
      expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]').length).toBe(1);
    });
  }
});

describe('Shared scenarios: week and day view keyboard navigation', () => {
  for (const s of timelineNavigationScenarios) {
    test(s.name, async () => {
      const onDateChange = vi.fn();
      await render(
        <StrictMode>
          <Scheduler defaultView={s.view} defaultDate={parseDateKey(s.shown)} options={{ firstDayOfWeek: s.weekStart }} height={400}
            onDateChange={onDateChange} />
        </StrictMode>
      );
      await focus(find(`[data-slot="${s.focused.date}-${s.focused.slotIndex}"]`));
      await press(s.key);
      expect(active().dataset['slot']).toBe(`${s.expected.date}-${s.expected.slotIndex}`);
      expect(onDateChange.mock.calls.map(([date]) => dateKey(date))).toEqual(s.periodChanged ? [s.expected.date] : []);
      expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]').length).toBe(1);
      // The focused time is in the part of the hours that is visible.
      const body = find('.beez-scheduler__timeline-body').getBoundingClientRect();
      const slot = active().getBoundingClientRect();
      expect(slot.top).toBeGreaterThanOrEqual(body.top - 1);
      expect(slot.bottom).toBeLessThanOrEqual(body.bottom + 1);
    });
  }
});

describe('Shared scenarios: list view keyboard navigation', () => {
  for (const s of listNavigationScenarios) {
    test(s.name, async () => {
      const events = Array.from({ length: s.count }, (_, i) => ({ ...visit, id: `event-${i}` }));
      await render(<Scheduler defaultView="list" defaultDate={visit.start} events={events} />);
      await focus(event(`event-${s.focused}`));
      await press(s.key);
      expect(active().dataset['eventId']).toBe(`event-${s.expected}`);
      expect(Array.from(document.querySelectorAll('[data-event-id][tabindex="0"]'))).toEqual([active()]);
    });
  }
});

for (const view of ['month', 'week', 'day'] as const) {
  describe(`Shared scenarios: keys on an event in the ${view} view`, () => {
    for (const s of eventKeyScenarios) {
      test(s.name, async () => {
        const onEventClick = vi.fn();
        await render(<Scheduler defaultView={view} defaultDate={visit.start} events={[visit]} onEventClick={onEventClick} />);
        const cell = event('visit').closest<HTMLElement>('[role="gridcell"]')!;
        await focus(event('visit'));
        expect(cell.tabIndex).toBe(0);
        expect(event('visit').tabIndex).toBe(0);
        await press(s.key);
        expect(onEventClick.mock.calls).toEqual(s.expected === 'open' ? [[visit]] : []);
        expect(active()).toBe(s.expected === 'back' ? cell : event('visit'));
      });
    }
  });
}

describe('Scheduler, month view', () => {
  test('works with the real keyboard: Tab goes to the events of the day and then out', async () => {
    const onEventClick = vi.fn();
    await render(
      <>
        <Scheduler defaultDate={february} events={[visit, review]} onEventClick={onEventClick} />
        <button>After</button>
      </>
    );
    await focus(day('2026-02-17'));
    await userEvent.keyboard('{ArrowRight}');
    expect(active().dataset['date']).toBe('2026-02-18');
    await userEvent.tab();
    await userEvent.tab();
    expect(active().dataset['eventId']).toBe('review');
    await userEvent.keyboard('{Enter}');
    expect(onEventClick).toHaveBeenCalledExactlyOnceWith(review);
    await userEvent.tab();
    expect(active().textContent).toBe('After');
  });

  test('opens an event with one click, without choosing its day', async () => {
    const onEventClick = vi.fn();
    const onDateSelect = vi.fn();
    await render(<Scheduler defaultDate={february} events={[visit]} onEventClick={onEventClick} onDateSelect={onDateSelect} />);
    await userEvent.click(event('visit'));
    expect(onEventClick).toHaveBeenCalledExactlyOnceWith(visit);
    expect(onDateSelect).not.toHaveBeenCalled();
  });

  test('tells the app which day was chosen, once, also after a double-click', async () => {
    const onDateSelect = vi.fn();
    await render(<Scheduler defaultDate={february} onDateSelect={onDateSelect} />);
    await userEvent.dblClick(day('2026-02-20'));
    expect(onDateSelect).toHaveBeenCalledExactlyOnceWith({ start: new Date(2026, 1, 20), end: new Date(2026, 1, 21) });
    expect(day('2026-02-20').getAttribute('aria-selected')).toBe('true');
    expect(find('[role="status"]').textContent).toBe('Selected Friday, February 20, 2026, no events');
    await userEvent.keyboard(' ');
    expect(onDateSelect).toHaveBeenCalledTimes(2);
  });

  test('sends no choice when selectable is off', async () => {
    const onDateSelect = vi.fn();
    await render(<Scheduler defaultDate={february} selectable={false} onDateSelect={onDateSelect} />);
    await userEvent.click(day('2026-02-20'));
    expect(onDateSelect).not.toHaveBeenCalled();
  });

  test('moves with the toolbar, and the Tab stop stays in the month without taking focus', async () => {
    const { getByRole } = await render(<Scheduler defaultDate={new Date(2026, 0, 31)} />);
    await focus(day('2026-01-31'));
    await userEvent.click(getByRole('button', { name: 'Next: February' }));
    expect(title()).toBe('February 2026');
    expect(find('[role="status"]').textContent).toBe('Showing February 2026');
    expect(day('2026-02-28').tabIndex).toBe(0);
    expect(active().getAttribute('aria-label')).toBe('Next: March');
    await userEvent.click(getByRole('button', { name: 'Today' }));
    expect(day(dateKey(new Date())).getAttribute('aria-current')).toBe('date');
  });

  test('lets the app control the date, also when it refuses to move', async () => {
    const onDateChange = vi.fn();
    const { getByRole, rerender } = await render(<Scheduler currentDate={february} onDateChange={onDateChange} />);
    await userEvent.click(getByRole('button', { name: 'Next: March' }));
    expect(onDateChange).toHaveBeenCalledTimes(1);
    expect(title()).toBe('February 2026');
    await focus(day('2026-02-28'));
    await press({ key: 'ArrowRight' });
    expect(title()).toBe('February 2026');
    expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]').length).toBe(1);
    await rerender(<Scheduler currentDate={new Date(2026, 4, 5)} onDateChange={onDateChange} />);
    expect(title()).toBe('May 2026');
  });

  test('two schedulers on one page do not disturb each other', async () => {
    const { container } = await render(<><Scheduler defaultDate={february} /><Scheduler defaultDate={february} /></>);
    const [first, second] = container.querySelectorAll<HTMLElement>('.beez-scheduler');
    await userEvent.click(first.querySelector<HTMLElement>('[aria-label="Next: March"]')!);
    expect(first.querySelector('h3')!.textContent).toBe('March 2026');
    expect(second.querySelector('h3')!.textContent).toBe('February 2026');
  });

  test('shows a new event when the app adds it', async () => {
    function App() {
      const [events, setEvents] = useState([visit]);
      return <><Scheduler defaultDate={february} events={events} /><button onClick={() => setEvents([...events, review])}>Add</button></>;
    }
    const { getByRole } = await render(<App />);
    await userEvent.click(getByRole('button', { name: 'Add' }));
    expect(event('review').textContent).toBe('Contoso review14:00');
  });
});

describe('Shared scenarios: long events keyboard navigation', () => {
  for (const s of barNavigationScenarios) {
    test(s.name, async () => {
      const events = Array.from({ length: s.count }, (_, i) => ({ ...visit, id: `event-${i}`, allDay: true }));
      await render(<Scheduler defaultView="week" defaultDate={visit.start} events={events} />);
      await focus(event(`event-${s.focused}`));
      await press(s.key);
      expect(active().dataset['eventId']).toBe(`event-${s.expected}`);
      expect(Array.from(document.querySelectorAll('.beez-scheduler__long-events [tabindex="0"]'))).toEqual([active()]);
    });
  }
});

describe('Scheduler, long events', () => {
  const at = (d: number, h = 0, m = 0) => new Date(2026, 1, d, h, m);
  const conference: SchedulerEvent = { id: 'conference', title: 'Conference', allDay: true, start: at(17), end: at(19, 23, 59) };
  const survey: SchedulerEvent = { id: 'survey', title: 'Survey', start: at(16, 14), end: at(18, 11) };
  const night: SchedulerEvent = { id: 'night', title: 'Night shift', start: at(19, 22), end: at(20, 6) };
  const box = (element: Element) => element.getBoundingClientRect();

  test('are bars above the hours, over all their days', async () => {
    await render(<Scheduler defaultView="week" defaultDate={visit.start} events={[visit, conference, survey]} />);
    const days = Array.from(document.querySelectorAll('.beez-scheduler__timeline-day'), box);
    const [bar, other] = [box(event('conference')), box(event('survey'))];
    // 2 pixels inside the days it covers; borders make a day up to a pixel wider or narrower.
    for (const gap of [bar.left - days[2].left, days[4].right - bar.right, other.left - days[1].left, days[3].right - other.right]) {
      expect(Math.abs(gap - 2)).toBeLessThan(1.1);
    }
    expect(bar.top).toBeGreaterThanOrEqual(other.bottom);
    expect(event('survey').textContent).toBe('14:00 Survey until Wed 11:00');
    expect(event('conference').textContent).toBe('Conference');
    expect(find('.beez-scheduler__timeline-body').querySelectorAll('[data-event-id]').length).toBe(1);
  });

  test('have no row when there are none, and one that scrolls when there are many', async () => {
    const { rerender } = await render(<Scheduler view="day" currentDate={visit.start} events={[visit]} height={500} />);
    expect(find('.beez-scheduler__long-events')).toBeNull();
    const many = Array.from({ length: 6 }, (_, i) => ({ ...conference, id: `c${i}` }));
    await rerender(<Scheduler view="day" currentDate={visit.start} events={many} height={500} />);
    const row = find('.beez-scheduler__long-events');
    expect(row.offsetHeight).toBe(91);
    expect(row.scrollHeight).toBeGreaterThan(91);
    expect(find('.beez-scheduler__timeline-body').offsetHeight).toBeGreaterThan(200);
  });

  test('show a shorter event past midnight on both days', async () => {
    const onEventClick = vi.fn();
    await render(<Scheduler defaultView="week" defaultDate={visit.start} events={[night]} onEventClick={onEventClick} />);
    const parts = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id="night"]'));
    expect(parts.map(part => part.closest<HTMLElement>('[data-slot]')!.dataset['slot'])).toEqual(['2026-02-20-0', '2026-02-19-44']);
    expect(parts.map(part => part.offsetHeight)).toEqual([12 * 60 - 4, 4 * 60 - 4]);
    await userEvent.click(parts[0], { position: { x: 5, y: 5 } });
    expect(onEventClick).toHaveBeenCalledExactlyOnceWith(night);
  });

  test('come before the hours with Tab, and open with Enter', async () => {
    const onEventClick = vi.fn();
    const { getByRole } = await render(<Scheduler defaultView="week" defaultDate={visit.start} events={[conference, survey]} onEventClick={onEventClick} />);
    await focus(getByRole('button', { name: 'Next: Feb 22' }).element() as HTMLElement);
    await userEvent.tab();
    expect(active().dataset['eventId']).toBe('survey');
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(onEventClick).toHaveBeenCalledExactlyOnceWith(conference);
    await userEvent.tab();
    expect(active().getAttribute('role')).toBe('gridcell');
  });
});

describe('Scheduler, views', () => {
  test('changes the view with the buttons, and keeps the date', async () => {
    const onViewChange = vi.fn();
    const { getByRole } = await render(<Scheduler defaultDate={visit.start} events={[visit]} onViewChange={onViewChange} />);
    const titles: Array<string | null> = [];
    for (const name of ['Week', 'Day', 'List', 'Month', 'Month']) {
      await userEvent.click(getByRole('button', { name, exact: true }));
      titles.push(title());
      expect(document.querySelector('.beez-scheduler__views [aria-pressed="true"]')!.textContent).toBe(name);
      expect(event('visit')).not.toBeNull();
    }
    expect(titles).toEqual(['Feb 15 - Feb 21, 2026', 'Wednesday, February 18, 2026', 'Week of February 15, 2026', 'February 2026', 'February 2026']);
    expect(onViewChange.mock.calls).toEqual([['week'], ['day'], ['list'], ['month']]);
    expect(find('[role="status"]').textContent).toBe('Showing February 2026');
  });

  test('lets the app control the view', async () => {
    const onViewChange = vi.fn();
    const { getByRole, rerender } = await render(<Scheduler view="week" currentDate={february} onViewChange={onViewChange} />);
    await userEvent.click(getByRole('button', { name: 'Day', exact: true }));
    expect(onViewChange).toHaveBeenCalledExactlyOnceWith('day');
    expect(document.querySelectorAll('.beez-scheduler__timeline-day').length).toBe(7);
    await rerender(<Scheduler view="day" currentDate={february} onViewChange={onViewChange} />);
    expect(document.querySelectorAll('.beez-scheduler__timeline-day').length).toBe(1);
  });

  test('tells the app which time was chosen, with the length of a new event', async () => {
    const onDateSelect = vi.fn();
    await render(<Scheduler defaultView="week" defaultDate={visit.start} options={{ defaultEventDuration: 60 }} onDateSelect={onDateSelect} />);
    await userEvent.dblClick(find('[data-slot="2026-02-18-20"]'));
    const selection = { start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11) };
    expect(onDateSelect).toHaveBeenCalledExactlyOnceWith(selection);
    expect(find('[role="status"]').textContent).toBe('Selected Wednesday, February 18, 2026, 10:00 AM');
    await userEvent.keyboard(' ');
    expect(onDateSelect.mock.calls).toEqual([[selection], [selection]]);
  });

  test('keeps the weekday and time when the toolbar changes the week, and starts at business hours', async () => {
    const { getByRole } = await render(
      <Scheduler defaultView="week" defaultDate={visit.start} options={{ businessHours: { daysOfWeek: [3], startTime: '08:00', endTime: '09:00' } }} />
    );
    const tabStop = () => find('[role="gridcell"][tabindex="0"]').dataset['slot'];
    expect(tabStop()).toBe('2026-02-15-16');
    expect(document.querySelectorAll('.beez-scheduler__slot--business').length).toBe(2);
    await focus(find('[data-slot="2026-02-18-20"]'));
    await userEvent.click(getByRole('button', { name: 'Next: Feb 22' }));
    expect(tabStop()).toBe('2026-02-25-20');
  });

  test('draws events that overlap side by side, as long as they take', async () => {
    const overlap = { ...review, start: new Date(2026, 1, 18, 10, 30), end: new Date(2026, 1, 18, 12) };
    await render(<Scheduler defaultView="day" defaultDate={visit.start} events={[visit, overlap]} />);
    const [a, b] = [event('visit').getBoundingClientRect(), event('review').getBoundingClientRect()];
    expect(a.right).toBeLessThanOrEqual(b.left);
    expect(Math.abs(a.width - b.width)).toBeLessThan(1);
    expect(b.top - a.top).toBe(60);
    expect(a.height).toBe(116);
    expect(b.height).toBe(176);
  });

  test('opens near the current time', async () => {
    await render(<Scheduler defaultView="day" height={400} />);
    const body = find('.beez-scheduler__timeline-body').getBoundingClientRect();
    const now = find('.beez-scheduler__slot--now').getBoundingClientRect();
    expect(now.top).toBeGreaterThanOrEqual(body.top);
    expect(now.bottom).toBeLessThanOrEqual(body.bottom + 1);
  });

  test('lists the week by time, and says when it is empty', async () => {
    const { getByRole } = await render(<Scheduler defaultView="list" defaultDate={visit.start} events={[review, visit]} />);
    expect(Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]'), e => e.dataset['eventId'])).toEqual(['visit', 'review']);
    await userEvent.click(getByRole('button', { name: 'Next: Feb 22' }));
    expect(find('.beez-scheduler__list-events').textContent).toBe('No events this week');
  });
});

describe('Scheduler, look', () => {
  test('brings its theme once, and an app can change a colour', async () => {
    await render(
      <>
        <style>{':root { --beez-scheduler-surface: rgb(1, 2, 3); }'}</style>
        <Scheduler />
        <Scheduler />
      </>
    );
    expect(Array.from(document.querySelectorAll('style')).filter(s => s.textContent?.includes('--beez-scheduler-primary:')).length).toBe(1);
    expect(getComputedStyle(find('.beez-scheduler')).backgroundColor).toBe('rgb(1, 2, 3)');
  });

  test('has no light-dark() in its style file, because build tools rewrite it (src/theme.tsx)', () => {
    expect(styles).toContain('.beez-scheduler__month');
    expect(styles).not.toMatch(/light-dark\(/);
  });

  test('takes its height in pixels or as CSS, and the month grows past it', async () => {
    const { rerender } = await render(<Scheduler height={1200} />);
    const content = find('.beez-scheduler__content');
    expect(content.offsetHeight).toBe(1200);
    await rerender(<Scheduler height="100rem" />);
    expect(content.offsetHeight).toBe(1600);
    await rerender(<Scheduler height={100} />);
    expect(content.offsetHeight).toBeGreaterThan(480);
    for (const view of ['week', 'day', 'list'] as const) {
      await rerender(<Scheduler view={view} height={500} />);
      expect(content.offsetHeight).toBe(500);
    }
  });

  test('keeps the days of the week above their times', async () => {
    await render(<div style={{ width: 380 }}><Scheduler defaultView="week" defaultDate={february} height={400} /></div>);
    const left = (selector: string) => Array.from(document.querySelectorAll(selector), e => Math.round(e.getBoundingClientRect().left));
    expect(left('.beez-scheduler__timeline-day')).toEqual(left('.beez-scheduler__time-row:first-child [role="gridcell"]'));
  });

  test('keeps the weekday names above their days in a narrow place, with long titles', async () => {
    const long = { ...visit, title: 'A very long title that does not fit in the column of its day' };
    await render(<div style={{ width: 340 }}><Scheduler defaultDate={february} events={[long]} /></div>);
    const left = (selector: string) => Array.from(document.querySelectorAll(selector), e => Math.round(e.getBoundingClientRect().left));
    expect(left('.beez-scheduler__week:last-child [role="gridcell"]')).toEqual(left('[role="columnheader"]'));
  });

  for (const [scheme, view] of ['light', 'dark'].flatMap(s => (['month', 'week', 'day', 'list'] as const).map(v => [s, v] as const))) {
    test(`has no accessibility problems that axe can find, ${view} in ${scheme}`, async () => {
      document.documentElement.style.colorScheme = scheme;
      const { container } = await render(<Scheduler defaultView={view} defaultDate={visit.start} height={600}
        events={[visit, review, { ...visit, id: 'long', title: 'Contoso conference', allDay: true }]} />);
      expect(getComputedStyle(find('.beez-scheduler')).backgroundColor).toBe(scheme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(24, 24, 27)');
      const { violations } = await axe.run(container);
      expect(violations.map(violation => violation.id)).toEqual([]);
    });
  }
});
