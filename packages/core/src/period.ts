import { addDays, addMonths, startOfDay, startOfWeek, WeekStart } from './dates.js';

/** The views of the scheduler. */
export type SchedulerView = 'month' | 'week' | 'day' | 'list';

/** Moves one period back (-1) or forward (1): a month, a week, or a day. Month steps keep the day where they can. */
export function stepPeriod(date: Date, view: SchedulerView, step: -1 | 1): Date {
  switch (view) {
    case 'month':
      return addMonths(date, step);
    case 'day':
      return addDays(startOfDay(date), step);
    case 'week':
    case 'list':
      return addDays(startOfDay(date), step * 7);
  }
}

/** The days a view covers: `start` is the first day, `end` the day after the last. */
export interface PeriodRange {
  start: Date;
  end: Date;
}

export function periodRange(date: Date, view: SchedulerView, weekStart: WeekStart = 0): PeriodRange {
  switch (view) {
    case 'month': {
      const start = new Date(date.getFullYear(), date.getMonth(), 1);
      return { start, end: new Date(date.getFullYear(), date.getMonth() + 1, 1) };
    }
    case 'day': {
      const start = startOfDay(date);
      return { start, end: addDays(start, 1) };
    }
    case 'week':
    case 'list': {
      const start = startOfWeek(date, weekStart);
      return { start, end: addDays(start, 7) };
    }
  }
}

export interface PeriodFormatOptions {
  weekStart?: WeekStart;
  locale?: string;
}

/**
 * The toolbar title for a view: "December 2026", "Dec 13 - Dec 19, 2026",
 * "Tuesday, December 15, 2026" or "Week of December 13, 2026".
 */
export function periodTitle(date: Date, view: SchedulerView, options: PeriodFormatOptions = {}): string {
  const locale = options.locale ?? 'en-US';
  const { start, end } = periodRange(date, view, options.weekStart);
  switch (view) {
    case 'month':
      return start.toLocaleDateString(locale, { year: 'numeric', month: 'long' });
    case 'day':
      return start.toLocaleDateString(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    case 'week':
      return `${start.toLocaleDateString(locale, { month: 'short', day: 'numeric' })} - ${addDays(end, -1).toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })}`;
    case 'list':
      return `Week of ${start.toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' })}`;
  }
}

/** A short name for the previous or next period, for the toolbar buttons: "November", "Dec 6", "Mon, Dec 14". */
export function periodStepLabel(date: Date, view: SchedulerView, step: -1 | 1, options: PeriodFormatOptions = {}): string {
  const locale = options.locale ?? 'en-US';
  const target = stepPeriod(date, view, step);
  switch (view) {
    case 'month':
      return target.toLocaleDateString(locale, { month: 'long' });
    case 'day':
      return target.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' });
    case 'week':
    case 'list':
      return startOfWeek(target, options.weekStart ?? 0).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
  }
}

// Scheduler state

export interface SchedulerState {
  view: SchedulerView;
  /** Any date in the period shown. */
  date: Date;
}

export type SchedulerAction =
  | { type: 'setView'; view: SchedulerView }
  | { type: 'goToDate'; date: Date }
  | { type: 'today'; today?: Date }
  | { type: 'previous' }
  | { type: 'next' };

/**
 * The scheduler's view and date as a pure reducer: Angular holds the state in a
 * service, React in `useReducer`, and both change it the same way.
 */
export function schedulerReducer(state: SchedulerState, action: SchedulerAction): SchedulerState {
  switch (action.type) {
    case 'setView':
      return action.view === state.view ? state : { ...state, view: action.view };
    case 'goToDate':
      return { ...state, date: new Date(action.date) };
    case 'today':
      return { ...state, date: startOfDay(action.today ?? new Date()) };
    case 'previous':
      return { ...state, date: stepPeriod(state.date, state.view, -1) };
    case 'next':
      return { ...state, date: stepPeriod(state.date, state.view, 1) };
  }
}
