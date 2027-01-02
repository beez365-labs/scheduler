/**
 * @beez365/scheduler-react
 *
 * The scheduler for React, on the logic of @beez365/scheduler-core.
 * See docs/architecture/PACKAGE_ARCHITECTURE.md.
 */
export { Scheduler } from './scheduler.js';
export type { SchedulerProps } from './scheduler.js';
export type { MessageMode, SchedulerMessage } from './message.js';
export type { BusinessHours, EventMove, SchedulerEvent, SeriesChange, SchedulerOptions } from './types.js';
export { applySeriesChange } from '@beez365/scheduler-core';
export type { ChangeAnswer, DateSelection, Period, RepeatRule, RepeatUnit, SchedulerView, SeriesScope } from '@beez365/scheduler-core';
