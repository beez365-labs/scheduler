import type { RepeatRule, SeriesChange as CoreSeriesChange, WeekStart } from '@beez365/scheduler-core';

/** An event in the scheduler. The app owns the list; the scheduler never changes it. */
export interface SchedulerEvent {
  /** Unique in the list. */
  id: string;
  title: string;
  start: Date;
  end: Date;
  description?: string;
  allDay?: boolean;
  /** Any CSS colour. Without one, the theme's event colour is used. */
  backgroundColor?: string;
  textColor?: string;
  /** `false` locks this event: people can open it, but not move, change or delete it. */
  editable?: boolean;
  /**
   * It repeats: give the scheduler one event with this rule, and it shows all of them. `start` and
   * `end` are those of the first one. People can change them when the app has `onSeriesChange`.
   */
  repeat?: RepeatRule;
  /** On an event of a series, in `onEventClick`: the `id` of the event with the rule. */
  seriesId?: string;
  /** On an event of a series: the start that the rule gives it. */
  occurrence?: Date;
  /** The app's own data. The scheduler gives it back and never reads it. */
  data?: unknown;
}

/** Highlighted in the week and day views. */
export interface BusinessHours {
  /** Days of the week: 0 is Sunday. */
  daysOfWeek: number[];
  /** `HH:mm` */
  startTime: string;
  /** `HH:mm` */
  endTime: string;
}

export interface SchedulerOptions {
  /** Length of a new event, in minutes: 30 by default. A chosen time gets this length too. */
  defaultEventDuration?: number;
  /** Monday to Friday, 09:00 to 17:00 by default. */
  businessHours?: BusinessHours;
  /** The day a week starts on: 0 is Sunday (the default), 1 is Monday, and so on. */
  firstDayOfWeek?: WeekStart;
  /** `false` switches off dragging, and moving events with the keyboard. People can still use the dialog. */
  dragging?: boolean;
  /** The step for moving and for the length, in minutes: 15 by default. */
  dragStep?: number;
}

/** An event that was moved, or got another length. */
export interface EventMove {
  /** The event as it is now. */
  event: SchedulerEvent;
  /** The event as it was before. */
  previous: SchedulerEvent;
}

/** The day or time that is in the Tab order of a view. Only inside the package. */
export interface Chosen {
  day: Date;
  /** Minutes since midnight, in the week and day views. */
  minutes?: number;
}

/**
 * What to save after a change of a series, all of it or nothing: events to change, to add and to delete.
 * `applySeriesChange(events, change)` gives your new list.
 */
export type SeriesChange = CoreSeriesChange<SchedulerEvent>;
