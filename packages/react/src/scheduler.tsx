'use client';

import {
  daySelection, periodStepLabel, periodTitle, schedulerReducer, showingAnnouncement, type DateSelection, type SchedulerAction,
} from '@beez365/scheduler-core';
import { useState } from 'react';
import { Icon } from './icon.js';
import { MonthView } from './month-view.js';
import { Theme } from './theme.js';
import type { SchedulerEvent, SchedulerOptions } from './types.js';
import { useControlled } from './use-controlled.js';

export interface SchedulerProps {
  /** The events to show. The app owns them: pass a new array to change what is shown. */
  events?: readonly SchedulerEvent[];
  /** The date shown, controlled by the app: change it in `onDateChange`. */
  currentDate?: Date;
  /** The date to start with, when the app doesn't control it. Today by default. */
  defaultDate?: Date;
  options?: SchedulerOptions;
  /** The least height of the content, as CSS or in pixels. The month grows to show every week. */
  height?: string | number;
  /** `false` switches `onDateSelect` off. */
  selectable?: boolean;
  /** For apps with a strict Content Security Policy: the nonce of the style element with the theme's colours. */
  nonce?: string;
  /** An event was opened: with one click, or with Enter or Space. */
  onEventClick?: (event: SchedulerEvent) => void;
  /** A day was chosen, with one click or Space: from midnight to midnight. It opens nothing. */
  onDateSelect?: (selection: DateSelection) => void;
  /** The user moved to another date, with the toolbar or the keyboard. */
  onDateChange?: (date: Date) => void;
}

const NO_EVENTS: readonly SchedulerEvent[] = [];

/** The scheduler. So far it has the month view. */
export function Scheduler({
  events = NO_EVENTS, currentDate, defaultDate, options, height = 'auto', selectable = true, nonce,
  onEventClick, onDateSelect, onDateChange,
}: SchedulerProps) {
  const view = 'month';
  const weekStart = options?.firstDayOfWeek ?? 0;
  const [date, setDate] = useControlled(currentDate, () => defaultDate ?? new Date(), onDateChange);
  const [announcement, setAnnouncement] = useState({ id: 0, text: '' });

  /** Read by screen readers. A new element each time, so the same words are read again. */
  function announce(text: string): void {
    setAnnouncement(last => ({ id: last.id + 1, text }));
  }

  function show(next: Date): void {
    setDate(next);
    announce(showingAnnouncement(periodTitle(next, view, { weekStart })));
  }

  function move(action: SchedulerAction): void {
    show(schedulerReducer({ view, date }, action).date);
  }

  return (
    <div className="beez-scheduler">
      <Theme nonce={nonce} />
      <div className="beez-scheduler__toolbar">
        <button type="button" className="beez-scheduler__button" onClick={() => move({ type: 'today' })}>
          <Icon name="calendar" />
          Today
        </button>
      </div>
      <div className="beez-scheduler__content" style={{ minHeight: height === 'auto' ? undefined : height }}>
        <div className="beez-scheduler__period">
          <button type="button" className="beez-scheduler__button beez-scheduler__button--round"
            aria-label={`Previous: ${periodStepLabel(date, view, -1, { weekStart })}`} onClick={() => move({ type: 'previous' })}>
            <Icon name="chevron-left" />
          </button>
          <h3 className="beez-scheduler__title">{periodTitle(date, view, { weekStart })}</h3>
          <button type="button" className="beez-scheduler__button beez-scheduler__button--round"
            aria-label={`Next: ${periodStepLabel(date, view, 1, { weekStart })}`} onClick={() => move({ type: 'next' })}>
            <Icon name="chevron-right" />
          </button>
        </div>
        <MonthView date={date} events={events} weekStart={weekStart} announce={announce} onNavigate={show}
          onDaySelect={day => selectable && onDateSelect?.(daySelection(day))}
          onEventOpen={event => onEventClick?.(event)} />
      </div>
      <div className="beez-scheduler__visually-hidden" role="status">
        <span key={announcement.id}>{announcement.text}</span>
      </div>
    </div>
  );
}
