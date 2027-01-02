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
  recurring?: boolean;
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

export interface RecurrencePattern {
  type: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  daysOfWeek?: number[];
  endDate?: Date;
  occurrences?: number;
}
