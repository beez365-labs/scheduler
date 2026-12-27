'use client';

import {
  daySelection, periodStepLabel, periodTitle, schedulerReducer, showingAnnouncement, slotSelection,
  type DateSelection, type SchedulerAction, type SchedulerView,
} from '@beez365/scheduler-core';
import { useState } from 'react';
import { Icon } from './icon.js';
import { ListView } from './list-view.js';
import { MonthView } from './month-view.js';
import { Theme } from './theme.js';
import { TimelineView } from './timeline-view.js';
import type { BusinessHours, SchedulerEvent, SchedulerOptions } from './types.js';
import { useControlled } from './use-controlled.js';

export interface SchedulerProps {
  /** The events to show. The app owns them: pass a new array to change what is shown. */
  events?: readonly SchedulerEvent[];
  /** The view shown, controlled by the app: change it in `onViewChange`. */
  view?: SchedulerView;
  /** The view to start with, when the app doesn't control it. Month by default. */
  defaultView?: SchedulerView;
  /** The date shown, controlled by the app: change it in `onDateChange`. */
  currentDate?: Date;
  /** The date to start with, when the app doesn't control it. Today by default. */
  defaultDate?: Date;
  options?: SchedulerOptions;
  /**
   * Height of the content, as CSS or in pixels. Week, day and list are exactly this high and scroll
   * inside it. For the month it is the least height: it grows to show every week.
   */
  height?: string | number;
  /** `false` switches `onDateSelect` off. */
  selectable?: boolean;
  /** For apps with a strict Content Security Policy: the nonce of the style element with the theme's colours. */
  nonce?: string;
  /** An event was opened: with one click, or with Enter or Space. */
  onEventClick?: (event: SchedulerEvent) => void;
  /**
   * A day or a time was chosen, with one click or Space. A day is from midnight to midnight;
   * a time has the length of a new event. It opens nothing.
   */
  onDateSelect?: (selection: DateSelection) => void;
  /** The user chose another view. */
  onViewChange?: (view: SchedulerView) => void;
  /** The user moved to another date, with the toolbar or the keyboard. */
  onDateChange?: (date: Date) => void;
}

const NO_EVENTS: readonly SchedulerEvent[] = [];
const BUSINESS_HOURS: BusinessHours = { daysOfWeek: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '17:00' };
const VIEWS: ReadonlyArray<{ id: SchedulerView; label: string }> = [
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' },
  { id: 'list', label: 'List' },
];

/** The scheduler: month, week, day and list. */
export function Scheduler({
  events = NO_EVENTS, view: viewProp, defaultView = 'month', currentDate, defaultDate, options, height = 'auto', selectable = true, nonce,
  onEventClick, onDateSelect, onViewChange, onDateChange,
}: SchedulerProps) {
  const weekStart = options?.firstDayOfWeek ?? 0;
  const [view, setView] = useControlled(viewProp, () => defaultView, onViewChange);
  const [date, setDate] = useControlled(currentDate, () => defaultDate ?? new Date(), onDateChange);
  const [announcement, setAnnouncement] = useState({ id: 0, text: '' });

  /** Read by screen readers. A new element each time, so the same words are read again. */
  function announce(text: string): void {
    setAnnouncement(last => ({ id: last.id + 1, text }));
  }

  function announceShown(nextView: SchedulerView, nextDate: Date): void {
    announce(showingAnnouncement(periodTitle(nextDate, nextView, { weekStart })));
  }

  function show(next: Date): void {
    setDate(next);
    announceShown(view, next);
  }

  function changeView(next: SchedulerView): void {
    if (next !== view) {
      setView(next);
      announceShown(next, date);
    }
  }

  function select(selection: DateSelection): void {
    if (selectable) {
      onDateSelect?.(selection);
    }
  }

  const openEvent = (event: SchedulerEvent) => onEventClick?.(event);

  function move(action: SchedulerAction): void {
    show(schedulerReducer({ view, date }, action).date);
  }

  const isTimeline = view === 'week' || view === 'day';
  const contentClass = [
    'beez-scheduler__content',
    height === 'auto' ? '' : 'beez-scheduler__content--sized',
    isTimeline ? 'beez-scheduler__content--timeline' : '',
  ].filter(Boolean).join(' ');
  const contentStyle = height === 'auto' ? undefined : view === 'month' ? { minHeight: height } : { height };

  return (
    <div className="beez-scheduler">
      <Theme nonce={nonce} />
      <div className="beez-scheduler__toolbar">
        <button type="button" className="beez-scheduler__button" onClick={() => move({ type: 'today' })}>
          <Icon name="calendar" />
          Today
        </button>
        <div className="beez-scheduler__views" role="group" aria-label="View">
          {VIEWS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={id === view} onClick={() => changeView(id)}
              className={`beez-scheduler__button beez-scheduler__button--small${id === view ? ' beez-scheduler__button--primary' : ''}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className={contentClass} style={contentStyle}>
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
        {view === 'month' && (
          <MonthView date={date} events={events} weekStart={weekStart} announce={announce} onNavigate={show}
            onDaySelect={day => select(daySelection(day))} onEventOpen={openEvent} />
        )}
        {(view === 'week' || view === 'day') && (
          <TimelineView key={view} view={view} date={date} events={events} weekStart={weekStart} announce={announce} onNavigate={show}
            businessHours={options?.businessHours ?? BUSINESS_HOURS}
            onSlotSelect={(day, minutes) => select(slotSelection(day, minutes, options?.defaultEventDuration ?? 30))}
            onEventOpen={openEvent} />
        )}
        {view === 'list' && <ListView date={date} events={events} weekStart={weekStart} onEventOpen={openEvent} />}
      </div>
      <div className="beez-scheduler__visually-hidden" role="status">
        <span key={announcement.id}>{announcement.text}</span>
      </div>
    </div>
  );
}
