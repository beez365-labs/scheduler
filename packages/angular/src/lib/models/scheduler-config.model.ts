import type { SchedulerView, WeekStart } from '@beez365/scheduler-core';

/**
 * Scheduler options. Only options that work are listed; more return when they
 * are built (see the roadmap's backlog).
 */
export interface SchedulerConfig {
  /** Events can be created, edited and deleted. */
  editable: boolean;
  /** Days and time slots can be selected. */
  selectable: boolean;
  /** Height of the scheduler's content area, as CSS (for example '600px' or 'auto'). */
  height: string | number;
  /** Length of a new event, in minutes. */
  defaultEventDuration: number;
  /** Highlighted in the week and day views. */
  businessHours: BusinessHours;
  /** The day a week starts on: 0 is Sunday, 1 is Monday, and so on. */
  firstDayOfWeek: WeekStart;
}

/** The `options` input. `height`, `editable` and `selectable` are inputs of their own. */
export type SchedulerOptions = Pick<SchedulerConfig, 'defaultEventDuration' | 'firstDayOfWeek' | 'businessHours'>;

/** The scheduler's views. */
export type ViewType = SchedulerView;

export interface BusinessHours {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
}

export const DEFAULT_SCHEDULER_CONFIG: SchedulerConfig = {
  editable: true,
  selectable: true,
  height: 'auto',
  defaultEventDuration: 30,
  businessHours: {
    daysOfWeek: [1, 2, 3, 4, 5],
    startTime: '09:00',
    endTime: '17:00'
  },
  firstDayOfWeek: 0
};
