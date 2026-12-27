import { dateKey, parseDateKey, parseTime, roundToNearestMinutes } from '@beez365/scheduler-core';
import type { SchedulerEvent } from './types.js';

/** What the fields of the event dialog hold: text, as the browser's inputs give it. */
export interface EventDraft {
  title: string;
  description: string;
  allDay: boolean;
  /** `yyyy-mm-dd`, or empty. */
  startDate: string;
  /** `HH:mm`, or empty. */
  startTime: string;
  endDate: string;
  endTime: string;
  /** Without one, the event has the theme's colour. */
  backgroundColor?: string;
  textColor?: string;
}

function timeKey(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function toDraft(event: SchedulerEvent): EventDraft {
  return {
    title: event.title,
    description: event.description ?? '',
    allDay: event.allDay ?? false,
    startDate: dateKey(event.start),
    startTime: timeKey(event.start),
    endDate: dateKey(event.end),
    endTime: timeKey(event.end),
    backgroundColor: event.backgroundColor,
    textColor: event.textColor,
  };
}

function toDate(day: string, time: string, seconds = 0): Date | null {
  if (!day || !time) {
    return null;
  }
  const { hours, minutes } = parseTime(time);
  const date = parseDateKey(day);
  date.setHours(hours, minutes, seconds);
  return date;
}

/** The start and end that the fields describe; `null` for one that is not filled in. A whole day ends at 23:59:59. */
export function draftRange(draft: EventDraft): { start: Date | null; end: Date | null } {
  return draft.allDay
    ? { start: toDate(draft.startDate, '00:00'), end: toDate(draft.endDate, '23:59', 59) }
    : { start: toDate(draft.startDate, draft.startTime), end: toDate(draft.endDate, draft.endTime) };
}

/** Switches between a whole day and times. New times start now, or at 9:00 when it is earlier. */
export function withAllDay(draft: EventDraft, allDay: boolean, duration: number, now = new Date()): EventDraft {
  if (allDay === draft.allDay) {
    return draft;
  }
  const start = allDay ? null : toDate(draft.startDate, `${String(Math.max(now.getHours(), 9)).padStart(2, '0')}:00`);
  if (!start) {
    return { ...draft, allDay };
  }
  const end = new Date(start.getTime() + duration * 60_000);
  return { ...draft, allDay, startTime: timeKey(start), endDate: dateKey(end), endTime: timeKey(end) };
}

/** A typed time, to the nearest half hour, as in the Angular version. */
export function roundedTime(time: string): string {
  return time ? timeKey(roundToNearestMinutes(toDate('2000-01-01', time)!)) : time;
}

/** The event with the changes of the dialog. Everything the dialog doesn't show, such as `data`, stays. */
export function fromDraft(event: SchedulerEvent, draft: EventDraft, range: { start: Date; end: Date }): SchedulerEvent {
  const { backgroundColor, textColor, description, allDay, ...rest } = event;
  return {
    ...rest,
    title: draft.title.trim(),
    ...range,
    ...(draft.description || description !== undefined ? { description: draft.description } : {}),
    ...(draft.allDay || allDay !== undefined ? { allDay: draft.allDay } : {}),
    ...(draft.backgroundColor ? { backgroundColor: draft.backgroundColor } : {}),
    ...(draft.textColor ? { textColor: draft.textColor } : {}),
  };
}

/** A new, empty event. The id is unique; an app can save its own instead. */
export function newEvent(start: Date, duration: number): SchedulerEvent {
  return {
    id: `event-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
    title: '',
    start,
    end: new Date(start.getTime() + duration * 60_000),
  };
}

/** A day at the current time, to the nearest half hour: where a new event starts when only the day is known. */
export function dayAtCurrentTime(day: Date, now = new Date()): Date {
  const time = roundToNearestMinutes(now);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes());
}
