import type { WeekStart } from '@beez365/scheduler-core';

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
  /** The app's own data. The scheduler gives it back and never reads it. */
  data?: unknown;
}

export interface SchedulerOptions {
  /** The day a week starts on: 0 is Sunday (the default), 1 is Monday, and so on. */
  firstDayOfWeek?: WeekStart;
}
