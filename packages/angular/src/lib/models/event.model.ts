import type { RepeatRule, SeriesChange as CoreSeriesChange } from '@beez365/scheduler-core';

export { applySeriesChange } from '@beez365/scheduler-core';
export type { RepeatRule, RepeatUnit, SeriesScope } from '@beez365/scheduler-core';

export interface SchedulerEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  description?: string;
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  allDay?: boolean;
  /** `false` locks this event: people can open it, but not move, change or delete it. */
  editable?: boolean;
  /**
   * It repeats: give the scheduler one event with this rule, and it shows all of them. `start` and
   * `end` are those of the first one. People can change them when the app listens to `seriesChange`.
   */
  repeat?: RepeatRule;
  /** On an event of a series, in `eventClick`: the `id` of the event with the rule. */
  seriesId?: string;
  /** On an event of a series: the start that the rule gives it. */
  occurrence?: Date;
  /** @deprecated It never did anything. Use `repeat`. */
  recurring?: boolean;
  /** @deprecated It never did anything. Use `repeat`. */
  recurrencePattern?: RecurrencePattern;
  data?: any;
}

/** An event that was moved, or got another length. */
export interface EventMove {
  /** The event as it is now. */
  event: SchedulerEvent;
  /** The event as it was before. */
  previous: SchedulerEvent;
}

/** The event that moves, in the place it would get. */
export interface MovingEvent {
  event: SchedulerEvent;
  /** Why the app doesn't allow this place, or `null`. */
  refusal: string | null;
  by: 'keyboard' | 'mouse';
  /** What the mouse does with it. */
  action?: MouseAction;
}

/** What the mouse does: carry an event, pull its edge, or draw a new one on empty times or days. */
export type MouseAction = 'move' | 'resize' | 'draw';

/** @deprecated It never did anything. Use `RepeatRule`. */
export interface RecurrencePattern {
  type: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  daysOfWeek?: number[];
  endDate?: Date;
  occurrences?: number;
}

/**
 * What to save after a change of a series, all of it or nothing: events to change, to add and to delete.
 * `applySeriesChange(events, change)` gives your new list.
 */
export type SeriesChange = CoreSeriesChange<SchedulerEvent>;
