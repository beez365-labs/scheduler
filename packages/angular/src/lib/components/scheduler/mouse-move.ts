import { GridTime, HoursGrid, Period, Point, dragEndTo, dragTo, edgeScroll, isDrag, isSamePeriod, timeAtPoint } from '@beez365/scheduler-core';
import { SchedulerEvent } from '../../models/event.model';

export interface MouseMoveOptions {
  /** The days with hours that are shown, or none. */
  days: () => readonly Date[];
  step: () => number | undefined;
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
  pointerId: number;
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
}

/**
 * Moves events between the hours with the mouse, and makes them longer or shorter by their lower edge. A finger scrolls the page, so touch is left alone.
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
      this.options.onCancel(this.drag.event);
    }
  }

  private readonly onDown = (press: PointerEvent): void => {
    // Ctrl and a click open a menu on a Mac.
    if (press.pointerType !== 'mouse' || press.button !== 0 || press.ctrlKey || this.drag) {
      return;
    }
    const element = (press.target as HTMLElement).closest<HTMLElement>('.event-block');
    const body = element?.closest<HTMLElement>('.timeline-body');
    const event = element && this.options.findMovable(element.dataset['eventId'] ?? '');
    if (!body || !event) {
      return;
    }
    const from = { x: press.clientX, y: press.clientY };
    const isResizing = !!(press.target as HTMLElement).closest('.resize-handle');
    this.drag = {
      pointerId: press.pointerId, event, from, now: from, taken: timeAtPoint(from, this.measure(body)), isResizing, body,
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
    if (drag.state === 'pressed' && isDrag(drag.from, drag.now)) {
      drag.state = 'dragging';
      this.options.onDrag(drag.event, drag.period, drag.isResizing);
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
      return; // A click: it opens the event.
    }
    this.ignoreClick = true;
    setTimeout(() => { this.ignoreClick = false; }, 50);
    if (drag.state === 'dragging') {
      this.options.onDrop(drag.event, drag.period);
    }
  };

  private readonly onLost = (): void => {
    this.cancel();
    this.end();
  };

  /** The click that comes after a drag opens and chooses nothing. */
  private readonly onClick = (click: MouseEvent): void => {
    if (this.ignoreClick) {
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
    const { top, bottom } = drag.body.getBoundingClientRect();
    const distance = edgeScroll(drag.now.y, top, bottom);
    if (distance) {
      drag.body.scrollBy({ top: distance, behavior: 'instant' });
    }
    this.update(drag); // The user can scroll too, with the wheel.
    this.frame = this.page.requestAnimationFrame(this.scroll);
  };

  private update(drag: Drag): void {
    const period = (drag.isResizing ? dragEndTo : dragTo)(drag.event, drag.taken, timeAtPoint(drag.now, this.measure(drag.body)), this.options.step());
    if (!isSamePeriod(period, drag.period)) {
      drag.period = period;
      this.options.onDrag(drag.event, period, drag.isResizing);
    }
  }

  /** Measured again for each step, because the hours can scroll. */
  private measure(body: HTMLElement): HoursGrid {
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
