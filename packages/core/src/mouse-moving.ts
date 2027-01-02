/**
 * Moving an event with the mouse, in numbers only: which day or time the mouse points at, and
 * where the event goes. The packages measure the screen and draw; nothing here touches the page.
 */
import { addDays, isSameDay, startOfDay } from './dates.js';
import { minutesOfDay } from './layout.js';
import type { EventRange } from './long-events.js';
import { DEFAULT_DRAG_STEP, moveByDays, moveToTime, Period, daysBetween, resizeByDays, resizeToTime, timesBetween } from './moving.js';

export interface Point {
  x: number;
  y: number;
}

/** Where the days and hours are on the screen, in the same pixels as the mouse. */
export interface HoursGrid {
  days: readonly Date[];
  /** The left and right edge of each day. */
  columns: readonly { left: number; right: number }[];
  /** Midnight at the start of the day. It can be above the visible part. */
  top: number;
  /** The height of 24 hours. */
  height: number;
}

/** A time that the mouse points at: minutes since midnight, not on a step. */
export interface GridTime {
  day: Date;
  minutes: number;
}

/** The day and time at a point. Outside the hours, the nearest one. */
export function timeAtPoint({ x, y }: Point, { days, columns, top, height }: HoursGrid): GridTime {
  const distances = columns.map(({ left, right }) => Math.max(left - x, x - right, 0));
  const nearest = distances.indexOf(Math.min(...distances));
  const minutes = ((y - top) / height) * 24 * 60;
  return { day: days[nearest], minutes: Math.max(0, Math.min(24 * 60, minutes)) };
}

/** The mouse moved far enough to be a drag. Less is a click by a hand that isn't quite still. */
export function isDrag(from: Point, to: Point, distance = 5): boolean {
  return Math.hypot(to.x - from.x, to.y - from.y) >= distance;
}

/** Drawing a new event needs a longer way, in pixels: it opens a dialog, and a click between the hours must stay a click. */
export const DRAW_DISTANCE = 10;

/** Calendar days from one day to another, also when the clocks change in between. */
function daysFrom(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / (24 * 60 * 60_000));
}

/** Where an event goes when it is taken at one time and carried to another: the mouse keeps its place on the event. */
export function dragTo(event: EventRange, taken: GridTime, now: GridTime, step = DEFAULT_DRAG_STEP): Period {
  const start = new Date(event.start);
  const day = addDays(startOfDay(start), daysFrom(taken.day, now.day));
  return moveToTime(event, day, minutesOfDay(start) + now.minutes - taken.minutes, step);
}

/**
 * Where an event ends when its lower edge is taken at one time and pulled to another. It stays on the
 * day where the edge was taken, also when the mouse goes to the side.
 */
export function dragEndTo(event: EventRange, taken: GridTime, now: GridTime, step = DEFAULT_DRAG_STEP): Period {
  const end = new Date(event.end);
  // Midnight is the end of the day before.
  const minutes = isSameDay(end, taken.day) ? minutesOfDay(end) : 24 * 60;
  return resizeToTime(event, taken.day, Math.max(0, Math.min(24 * 60, minutes + now.minutes - taken.minutes)), step);
}

/** Where a day is on the screen, in the same pixels as the mouse. */
export interface DayBox {
  day: Date;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The day at a point, in the month or in the row of long events. Outside them, the nearest one. */
export function dayAtPoint({ x, y }: Point, boxes: readonly DayBox[]): Date {
  const distances = boxes.map(box => Math.hypot(Math.max(box.left - x, x - box.right, 0), Math.max(box.top - y, y - box.bottom, 0)));
  return boxes[distances.indexOf(Math.min(...distances))].day;
}

/** Where an event goes when it is taken on one day and carried to another. It keeps its time of day. */
export function dragToDay(event: EventRange, taken: Date, now: Date): Period {
  return moveByDays(event, daysFrom(taken, now));
}

/** Where a long event ends when its last day is taken and pulled to another day. */
export function dragEndToDay(event: EventRange, taken: Date, now: Date): Period {
  return resizeByDays(event, daysFrom(taken, now));
}

/** The start and end of a new event that is drawn between the hours. It stays on the day where it began. */
export function drawTimes(from: GridTime, now: GridTime, step = DEFAULT_DRAG_STEP): Period {
  return timesBetween(from.day, from.minutes, now.minutes, step);
}

/** The start and end of a new whole-day event that is drawn over days, or `null` while it is only one: that is a click. */
export function drawDays(from: Date, now: Date): Period | null {
  return isSameDay(from, now) ? null : daysBetween(from, now);
}

/** How far the hours scroll in one frame, in pixels, when the mouse is near their upper (negative) or lower edge. */
export function edgeScroll(y: number, top: number, bottom: number): number {
  // Less in a low window, so there is always a part in the middle that is still.
  const zone = Math.min(40, (bottom - top) / 4);
  const depth = y < top + zone ? y - (top + zone) : y > bottom - zone ? y - (bottom - zone) : 0;
  return zone > 0 ? Math.max(-1, Math.min(1, depth / zone)) * 12 : 0;
}
