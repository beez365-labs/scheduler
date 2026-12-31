import { dragEndTo, dragTo, edgeScroll, isDrag, isSamePeriod, timeAtPoint, type GridTime, type HoursGrid, type Period, type Point } from '@beez365/scheduler-core';
import { useEffect, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import type { SchedulerEvent } from './types.js';

export interface MouseMoveOptions {
  /** The days with hours that are shown, or none. */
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
  taken: GridTime;
  /** Its lower edge was taken: that changes the end. */
  isResizing: boolean;
  body: HTMLElement;
  period: Period;
  /** `pressed` until the mouse moves, and `stopped` after Escape, until it is released. */
  state: 'pressed' | 'dragging' | 'stopped';
  end: () => void;
}

/** Measured again for each step, because the hours can scroll. */
function measure(body: HTMLElement, days: readonly Date[]): HoursGrid {
  const { top, height } = body.querySelector('[role="grid"]')!.getBoundingClientRect();
  const columns = Array.from(body.querySelectorAll('[data-slot$="-0"]'), cell => cell.getBoundingClientRect());
  return { days, columns, top, height };
}

/**
 * Moves events between the hours with the mouse, and makes them longer or shorter by their lower edge. A finger scrolls the page, so touch is left alone.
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
    const { days, step, onDrag } = latest.current;
    const period = (current.isResizing ? dragEndTo : dragTo)(current.event, current.taken, timeAtPoint(current.now, measure(current.body, days)), step);
    if (!isSamePeriod(period, current.period)) {
      current.period = period;
      onDrag(current.event, period, current.isResizing);
    }
  }

  function cancel(): void {
    if (drag.current?.state === 'dragging') {
      drag.current.state = 'stopped';
      latest.current.onCancel(drag.current.event);
    }
  }

  function onPointerDown(press: PointerEvent<HTMLElement>): void {
    // Ctrl and a click open a menu on a Mac.
    if (press.pointerType !== 'mouse' || press.button !== 0 || press.ctrlKey || drag.current) {
      return;
    }
    const element = (press.target as HTMLElement).closest<HTMLElement>('.beez-scheduler__timeline-event');
    const body = element?.closest<HTMLElement>('.beez-scheduler__timeline-body');
    const event = element && latest.current.findMovable(element.dataset['eventId'] ?? '');
    const page = body?.ownerDocument.defaultView;
    if (!body || !event || !page) {
      return;
    }
    const from = { x: press.clientX, y: press.clientY };
    const isResizing = !!(press.target as HTMLElement).closest('.beez-scheduler__resize-handle');
    let frame = 0;

    const scroll = () => {
      const current = drag.current;
      if (current?.state !== 'dragging') {
        return;
      }
      const { top, bottom } = body.getBoundingClientRect();
      const distance = edgeScroll(current.now.y, top, bottom);
      if (distance) {
        body.scrollBy({ top: distance, behavior: 'instant' });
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
    const taken = timeAtPoint(from, measure(body, latest.current.days));
    drag.current = { event, from, now: from, taken, isResizing, body, period: { start: event.start, end: event.end }, state: 'pressed', end };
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
