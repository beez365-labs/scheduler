import {
  DayBox, HoursGrid, Period, Point, DRAW_DISTANCE, dayAtPoint, dragEndTo, dragEndToDay, dragTo, dragToDay, drawDays, drawTimes, edgeScroll, isDrag, isSamePeriod, timeAtPoint
} from '@beez365/scheduler-core';
import { MouseAction, SchedulerEvent } from '../../models/event.model';

export interface MouseMoveOptions {
  /** The days that are shown. */
  days: () => readonly Date[];
  step: () => number | undefined;
  /** The event with this id, when it may be moved now. */
  findMovable: (id: string) => SchedulerEvent | undefined;
  /** The event would go to another place, or get another length. */
  onDrag: (event: SchedulerEvent, period: Period, action: MouseAction) => void;
  /** The mouse was released. */
  onDrop: (event: SchedulerEvent, period: Period, action: MouseAction) => void;
  /** Stopped, for example with Escape. */
  onCancel: (event: SchedulerEvent, action: MouseAction) => void;
  /** A new event without a title, when people may add one. */
  newEvent: (period: Period, allDay: boolean) => SchedulerEvent | undefined;
}

interface Drag {
  pointerId: number;
  event: SchedulerEvent;
  from: Point;
  now: Point;
  action: MouseAction;
  /** The new start and end when the mouse is at a point. `null` when that is not enough to draw an event. */
  periodAt: (point: Point) => Period | null;
  /** The hours, which scroll near their edges. */
  hours: HTMLElement | null;
  period: Period;
  /** `pressed` until the mouse moves, and `stopped` after Escape, until it is released. */
  state: 'pressed' | 'dragging' | 'stopped';
}

/**
 * Moves events with the mouse, makes them longer or shorter by their edge, and draws new ones. A finger scrolls the page, so touch is left alone.
 * What a movement means comes from the core; here is only what needs the page.
 */
export class MouseMove {
  private drag: Drag | null = null;
  private frame = 0;
  private ignoreClick = false;
  private readonly page: Window;

  constructor(private readonly host: HTMLElement, private readonly options: MouseMoveOptions) {
    this.page = host.ownerDocument.defaultView!;
    host.addEventListener('pointerdown', this.onDown);
    host.addEventListener('click', this.onClick, true);
  }

  destroy(): void {
    this.end();
    this.host.removeEventListener('pointerdown', this.onDown);
    this.host.removeEventListener('click', this.onClick, true);
  }

  cancel(): void {
    if (this.drag?.state === 'dragging') {
      this.drag.state = 'stopped';
      this.options.onCancel(this.drag.event, this.drag.action);
    }
  }

  private readonly onDown = (press: PointerEvent): void => {
    // Ctrl and a click open a menu on a Mac.
    if (press.pointerType !== 'mouse' || press.button !== 0 || press.ctrlKey || this.drag) {
      return;
    }
    const taken = (press.target as HTMLElement).closest<HTMLElement>('[data-event-id]');
    const element = taken ?? (press.target as HTMLElement).closest<HTMLElement>('[data-slot], [data-date]');
    const found = taken ? this.options.findMovable(taken.dataset['eventId'] ?? '') : null;
    if (!element || found === undefined) {
      return; // Nothing here, or an event that stays where it is.
    }
    const from = { x: press.clientX, y: press.clientY };
    const isResizing = !!(press.target as HTMLElement).closest('.resize-handle');
    const hours = element.closest<HTMLElement>('.timeline-body');
    const periodAt = this.planFor(hours, element.closest<HTMLElement>('.calendar-grid, .long-events-bars'), found, from, isResizing);
    if (!periodAt) {
      return; // In the list nothing moves.
    }
    const first = this.options.days()[0];
    const event = found ?? this.options.newEvent(periodAt(from) ?? { start: first, end: first }, !hours);
    if (!event) {
      return;
    }
    this.drag = {
      pointerId: press.pointerId, event, from, now: from, action: !found ? 'draw' : isResizing ? 'resize' : 'move', periodAt, hours,
      period: { start: event.start, end: event.end }, state: 'pressed',
    };
    this.page.addEventListener('pointermove', this.onMove);
    this.page.addEventListener('pointerup', this.onUp);
    this.page.addEventListener('pointercancel', this.onLost);
  };

  private readonly onMove = (move: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || move.pointerId !== drag.pointerId) {
      return;
    }
    if (!(move.buttons & 1)) {
      this.onLost(); // Released where the page could not see it.
      return;
    }
    drag.now = { x: move.clientX, y: move.clientY };
    // Over days, drawing starts on the second one.
    if (drag.state === 'pressed' && isDrag(drag.from, drag.now, drag.action === 'draw' ? DRAW_DISTANCE : undefined) && drag.periodAt(drag.now)) {
      drag.state = 'dragging';
      this.options.onDrag(drag.event, drag.period, drag.action);
      this.frame = this.page.requestAnimationFrame(this.scroll);
    }
    if (drag.state === 'dragging') {
      this.update(drag);
    }
  };

  private readonly onUp = (up: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || up.pointerId !== drag.pointerId) {
      return;
    }
    this.end();
    if (drag.state === 'pressed') {
      return; // A click: it opens the event, or chooses the day or time.
    }
    this.ignoreClick = true;
    setTimeout(() => { this.ignoreClick = false; }, 50);
    if (drag.state === 'dragging') {
      this.options.onDrop(drag.event, drag.period, drag.action);
    }
  };

  private readonly onLost = (): void => {
    this.cancel();
    this.end();
  };

  /** The click that comes after a drag opens and chooses nothing. One in a dialog is never that click. */
  private readonly onClick = (click: MouseEvent): void => {
    if (this.ignoreClick && !(click.target as HTMLElement).closest('dialog, [role="dialog"]')) {
      click.stopPropagation();
      click.preventDefault();
    }
  };

  /** Near the upper or lower edge, the hours scroll by themselves. */
  private readonly scroll = (): void => {
    const drag = this.drag;
    if (drag?.state !== 'dragging') {
      return;
    }
    if (drag.hours) {
      const { top, bottom } = drag.hours.getBoundingClientRect();
      const distance = edgeScroll(drag.now.y, top, bottom);
      if (distance) {
        drag.hours.scrollBy({ top: distance, behavior: 'instant' });
      }
    }
    this.update(drag); // The user can scroll too, with the wheel.
    this.frame = this.page.requestAnimationFrame(this.scroll);
  };

  private update(drag: Drag): void {
    const period = drag.periodAt(drag.now);
    if (period && !isSamePeriod(period, drag.period)) {
      drag.period = period;
      this.options.onDrag(drag.event, period, drag.action);
    }
  }

  /** What a place of the mouse means: a time between the hours, and a day everywhere else. Without an event, a new one is drawn. */
  private planFor(
    hours: HTMLElement | null, days: HTMLElement | null, event: SchedulerEvent | null, from: Point, isResizing: boolean
  ): ((point: Point) => Period | null) | null {
    if (hours) {
      const timeAt = (point: Point) => timeAtPoint(point, this.measureHours(hours));
      const taken = timeAt(from);
      if (!event) {
        return point => drawTimes(taken, timeAt(point), this.options.step());
      }
      return point => (isResizing ? dragEndTo : dragTo)(event, taken, timeAt(point), this.options.step());
    }
    if (days) {
      const dayAt = (point: Point) => dayAtPoint(point, this.measureDays(days));
      const taken = dayAt(from);
      if (!event) {
        return point => drawDays(taken, dayAt(point));
      }
      return point => (isResizing ? dragEndToDay : dragToDay)(event, taken, dayAt(point));
    }
    return null;
  }

  // Measured again for each step, because the page and the hours can scroll.

  /** The days of the month are boxes on the page. The long events are in one box for all days, each as wide. */
  private measureDays(element: HTMLElement): DayBox[] {
    const days = this.options.days();
    if (element.matches('.calendar-grid')) {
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

  private measureHours(body: HTMLElement): HoursGrid {
    const { top, height } = body.querySelector('[role="grid"]')!.getBoundingClientRect();
    const columns = Array.from(body.querySelectorAll('[data-slot$="-0"]'), cell => cell.getBoundingClientRect());
    return { days: this.options.days(), columns, top, height };
  }

  private end(): void {
    this.page.cancelAnimationFrame(this.frame);
    this.page.removeEventListener('pointermove', this.onMove);
    this.page.removeEventListener('pointerup', this.onUp);
    this.page.removeEventListener('pointercancel', this.onLost);
    this.drag = null;
  }
}
