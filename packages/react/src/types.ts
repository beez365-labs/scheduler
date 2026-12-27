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
}

/** The day or time that is in the Tab order of a view. Only inside the package. */
export interface Chosen {
  day: Date;
  /** Minutes since midnight, in the week and day views. */
  minutes?: number;
}
