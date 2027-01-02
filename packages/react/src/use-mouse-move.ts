import {
  dayAtPoint, dragEndTo, dragEndToDay, dragTo, dragToDay, edgeScroll, isDrag, isSamePeriod, timeAtPoint,
  type DayBox, type HoursGrid, type Period, type Point,
} from '@beez365/scheduler-core';
import { useEffect, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import type { SchedulerEvent } from './types.js';

export interface MouseMoveOptions {
  /** The days that are shown. */
  days: readonly Date[];
  step: number | undefined;
  /** The event with this id, when it may be moved now. */
  findMovable: (id: string) => SchedulerEvent | undefined;
  /** The event would go to another place, or get another length. */
  onDrag: (event: SchedulerEvent, period: Period, isResizing: boolean) => void;
  /** The mouse was released. */
  onDrop: (event: SchedulerEvent, period: Period) => void;
  /** Stopped, for example with Escape. */
  onCancel: (event: SchedulerEvent) => void;
}

interface Drag {
  event: SchedulerEvent;
  from: Point;
  now: Point;
  /** Its lower or right edge was taken: that changes the end. */
  isResizing: boolean;
  /** The new start and end when the mouse is at a point. */
  periodAt: (point: Point) => Period;
  period: Period;
  /** `pressed` until the mouse moves, and `stopped` after Escape, until it is released. */
  state: 'pressed' | 'dragging' | 'stopped';
  end: () => void;
}

// Measured again for each step, because the page and the hours can scroll.

function measureHours(body: HTMLElement, days: readonly Date[]): HoursGrid {
  const { top, height } = body.querySelector('[role="grid"]')!.getBoundingClientRect();
  const columns = Array.from(body.querySelectorAll('[data-slot$="-0"]'), cell => cell.getBoundingClientRect());
  return { days, columns, top, height };
}

/** The days of the month are boxes on the page. The long events are in one box for all days, each as wide. */
function measureDays(element: HTMLElement, days: readonly Date[]): DayBox[] {
  if (element.matches('.beez-scheduler__month')) {
    return Array.from(element.querySelectorAll('[data-date]'), (cell, index) => {
      const { left, right, top, bottom } = cell.getBoundingClientRect();
      return { day: days[index], left, right, top, bottom };
    });
  }
  const { left, width, top, bottom } = element.getBoundingClientRect();
  return days.map((day, index) => ({
    day, left: left + (width * index) / days.length, right: left + (width * (index + 1)) / days.length, top, bottom,
  }));
}

/**
 * Moves events with the mouse, and makes them longer or shorter by their edge. A finger scrolls the page, so touch is left alone.
 * What a movement means comes from the core; here is only what needs the page.
 */
export function useMouseMove(options: MouseMoveOptions) {
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  const drag = useRef<Drag | null>(null);
  const ignoreClick = useRef(false);
  useEffect(() => () => drag.current?.end(), []);

  function update(current: Drag): void {
    const period = current.periodAt(current.now);
    if (!isSamePeriod(period, current.period)) {
      current.period = period;
      latest.current.onDrag(current.event, period, current.isResizing);
    }
  }

  function cancel(): void {
    if (drag.current?.state === 'dragging') {
      drag.current.state = 'stopped';
      latest.current.onCancel(drag.current.event);
    }
  }

  /** What a place of the mouse means for an event: a time between the hours, and a day everywhere else. */
  function planFor(hours: HTMLElement | null | undefined, daysElement: HTMLElement | null | undefined, event: SchedulerEvent, from: Point, isResizing: boolean) {
    if (hours) {
      const timeAt = (point: Point) => timeAtPoint(point, measureHours(hours, latest.current.days));
      const taken = timeAt(from);
      return (point: Point) => (isResizing ? dragEndTo : dragTo)(event, taken, timeAt(point), latest.current.step);
    }
    if (daysElement) {
      const dayAt = (point: Point) => dayAtPoint(point, measureDays(daysElement, latest.current.days));
      const taken = dayAt(from);
      return (point: Point) => (isResizing ? dragEndToDay : dragToDay)(event, taken, dayAt(point));
    }
    return null;
  }

  function onPointerDown(press: PointerEvent<HTMLElement>): void {
    // Ctrl and a click open a menu on a Mac.
    if (press.pointerType !== 'mouse' || press.button !== 0 || press.ctrlKey || drag.current) {
      return;
    }
    const element = (press.target as HTMLElement).closest<HTMLElement>('[data-event-id]');
    const hours = element?.closest<HTMLElement>('.beez-scheduler__timeline-body');
    const days = element?.closest<HTMLElement>('.beez-scheduler__month, .beez-scheduler__long-events-bars');
    const event = element && latest.current.findMovable(element.dataset['eventId'] ?? '');
    const page = element?.ownerDocument.defaultView;
    if (!event || !page) {
      return;
    }
    const from = { x: press.clientX, y: press.clientY };
    const isResizing = !!(press.target as HTMLElement).closest('.beez-scheduler__resize-handle');
    const periodAt = planFor(hours, days, event, from, isResizing);
    if (!periodAt) {
      return; // In the list nothing moves.
    }
    let frame = 0;

    const scroll = () => {
      const current = drag.current;
      if (current?.state !== 'dragging') {
        return;
      }
      if (hours) {
        const { top, bottom } = hours.getBoundingClientRect();
        const distance = edgeScroll(current.now.y, top, bottom);
        if (distance) {
          hours.scrollBy({ top: distance, behavior: 'instant' });
        }
      }
      update(current); // The user can scroll too, with the wheel.
      frame = page.requestAnimationFrame(scroll);
    };
    const onMove = (move: globalThis.PointerEvent) => {
      const current = drag.current;
      if (!current || move.pointerId !== press.pointerId) {
        return;
      }
      if (!(move.buttons & 1)) {
        // Released where the page could not see it.
        cancel();
        end();
        return;
      }
      current.now = { x: move.clientX, y: move.clientY };
      if (current.state === 'pressed' && isDrag(from, current.now)) {
        current.state = 'dragging';
        latest.current.onDrag(event, current.period, isResizing);
        frame = page.requestAnimationFrame(scroll);
      }
      if (current.state === 'dragging') {
        update(current);
      }
    };
    const onUp = (up: globalThis.PointerEvent) => {
      const current = drag.current;
      if (!current || up.pointerId !== press.pointerId) {
        return;
      }
      end();
      if (current.state === 'pressed') {
        return; // A click: it opens the event.
      }
      ignoreClick.current = true;
      setTimeout(() => { ignoreClick.current = false; }, 50);
      if (current.state === 'dragging') {
        latest.current.onDrop(event, current.period);
      }
    };
    const onLost = () => {
      cancel();
      end();
    };
    const end = () => {
      page.cancelAnimationFrame(frame);
      page.removeEventListener('pointermove', onMove);
      page.removeEventListener('pointerup', onUp);
      page.removeEventListener('pointercancel', onLost);
      drag.current = null;
    };
    page.addEventListener('pointermove', onMove);
    page.addEventListener('pointerup', onUp);
    page.addEventListener('pointercancel', onLost);
    drag.current = { event, from, now: from, isResizing, periodAt, period: { start: event.start, end: event.end }, state: 'pressed', end };
  }

  /** The click that comes after a drag opens and chooses nothing. */
  function onClickCapture(click: MouseEvent<HTMLElement>): void {
    if (ignoreClick.current) {
      click.stopPropagation();
      click.preventDefault();
    }
  }

  return { onPointerDown, onClickCapture, cancel };
}
