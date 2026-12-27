'use client';

import {
  daySelection, eventChangeMessage, periodStepLabel, periodTitle, schedulerReducer, showingAnnouncement, slotSelection,
  type DateSelection, type SchedulerAction, type SchedulerView,
} from '@beez365/scheduler-core';
import { useEffect, useRef, useState } from 'react';
import { Button } from './button.js';
import { EventDialog } from './event-dialog.js';
import { dayAtCurrentTime, newEvent } from './event-draft.js';
import { Icon } from './icon.js';
import { ListView } from './list-view.js';
import { Message, type MessageMode, type SchedulerMessage } from './message.js';
import { MonthView } from './month-view.js';
import { Theme } from './theme.js';
import { TimelineView } from './timeline-view.js';
import type { BusinessHours, Chosen, SchedulerEvent, SchedulerOptions } from './types.js';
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
  /**
   * `false` stops people adding, changing and deleting events. `onEventClick` and
   * `onDateSelect` still work, so an app can show its own form.
   */
  editable?: boolean;
  /** `false` switches `onDateSelect` off. */
  selectable?: boolean;
  /** Where messages such as "Event Created Successfully" are shown. Above the toolbar by default. */
  messages?: MessageMode;
  /** For apps with a strict Content Security Policy: the nonce of the style element with the theme's colours. */
  nonce?: string;
  /** An event was opened: with one click, or with Enter or Space. */
  onEventClick?: (event: SchedulerEvent) => void;
  /**
   * The user saved a new event. Add it to `events`; its `id` is already set. Return a promise
   * to let the dialog wait, for example for your server. If it fails, the dialog stays open
   * and shows the message of the error. The same for a change and a deletion.
   *
   * Without `onEventCreate`, people can't add events. The same for the other two.
   */
  onEventCreate?: (event: SchedulerEvent) => void | Promise<unknown>;
  /** The user saved a changed event. */
  onEventUpdate?: (event: SchedulerEvent) => void | Promise<unknown>;
  /** The user deleted an event. */
  onEventDelete?: (id: string) => void | Promise<unknown>;
  /** A message for the user, also with `messages="none"`: for an app that shows it in its own way. */
  onMessage?: (message: SchedulerMessage) => void;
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

/** The scheduler: month, week, day and list, with a dialog to add, change and delete events. */
export function Scheduler({
  events = NO_EVENTS, view: viewProp, defaultView = 'month', currentDate, defaultDate, options, height = 'auto',
  editable = true, selectable = true, messages = 'inline', nonce,
  onEventClick, onEventCreate, onEventUpdate, onEventDelete, onMessage, onDateSelect, onViewChange, onDateChange,
}: SchedulerProps) {
  const weekStart = options?.firstDayOfWeek ?? 0;
  const duration = options?.defaultEventDuration ?? 30;
  const canAdd = editable && !!onEventCreate;
  const [view, setView] = useControlled(viewProp, () => defaultView, onViewChange);
  const [date, setDate] = useControlled(currentDate, () => defaultDate ?? new Date(), onDateChange);
  const [editing, setEditing] = useState<{ event: SchedulerEvent; isNew: boolean } | null>(null);
  const [message, setMessage] = useState<SchedulerMessage | null>(null);
  const [announcement, setAnnouncement] = useState({ id: 0, text: '' });
  const rootRef = useRef<HTMLDivElement>(null);
  const chosen = useRef<Chosen | null>(null);
  /** The event whose dialog has just closed: focus stays with it, or with its day or time when it is gone. */
  const returnTo = useRef<string | null>(null);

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

  function move(action: SchedulerAction): void {
    show(schedulerReducer({ view, date }, action).date);
  }

  function select(selection: DateSelection): void {
    if (selectable) {
      onDateSelect?.(selection);
    }
  }

  function openEvent(event: SchedulerEvent): void {
    onEventClick?.(event);
    if (editable && (onEventUpdate || onEventDelete)) {
      setEditing({ event, isNew: false });
    }
  }

  function add(start: Date): void {
    if (canAdd) {
      setEditing({ event: newEvent(start, duration), isNew: true });
    }
  }

  const addAt = (day: Date, minutes: number) => add(slotSelection(day, minutes, duration).start);

  /** The "Add event" button: on the day or time that is chosen in the view. */
  function addAtChosen(): void {
    const at = view === 'list' ? null : chosen.current;
    if (at?.minutes !== undefined) {
      addAt(at.day, at.minutes);
    } else {
      add(dayAtCurrentTime(at?.day ?? date));
    }
  }

  function closeDialog(eventId: string): void {
    returnTo.current = eventId;
    setEditing(null);
  }

  /** After the app has answered. */
  function finish(change: 'created' | 'updated' | 'deleted', event: SchedulerEvent): void {
    const next: SchedulerMessage = { type: 'success', ...eventChangeMessage(change, event.title) };
    setMessage(next);
    announce(`${next.summary}. ${next.detail}`);
    onMessage?.(next);
    closeDialog(event.id);
  }

  // The dialog gives the focus back to what opened it. When that is gone, because the event was
  // moved or deleted, it goes to the event in its new place, or to the day or time it was in.
  useEffect(() => {
    const root = rootRef.current;
    const id = returnTo.current;
    if (!root || editing || id === null) {
      return;
    }
    const active = root.ownerDocument.activeElement;
    if (active && active !== root.ownerDocument.body && active.checkVisibility()) {
      return;
    }
    returnTo.current = null;
    const event = Array.from(root.querySelectorAll<HTMLElement>('[data-event-id]')).find(element => element.dataset['eventId'] === id);
    (event
      ?? root.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
      ?? root.querySelector<HTMLElement>('[data-event-id][tabindex="0"]'))?.focus();
  }, [editing, events]);

  const previousLabel = periodStepLabel(date, view, -1, { weekStart });
  const nextLabel = periodStepLabel(date, view, 1, { weekStart });
  const isTimeline = view === 'week' || view === 'day';
  const contentClass = [
    'beez-scheduler__content',
    height === 'auto' ? '' : 'beez-scheduler__content--sized',
    isTimeline ? 'beez-scheduler__content--timeline' : '',
  ].filter(Boolean).join(' ');
  const contentStyle = height === 'auto' ? undefined : view === 'month' ? { minHeight: height } : { height };

  return (
    <div className="beez-scheduler" ref={rootRef}
      onFocus={focus => {
        // The user went on to something else.
        if (!editing && (focus.target as HTMLElement).dataset['eventId'] !== returnTo.current) {
          returnTo.current = null;
        }
      }}>
      <Theme nonce={nonce} />
      {message && messages !== 'none' && <Message message={message} mode={messages} onClose={() => setMessage(null)} />}
      <div className="beez-scheduler__toolbar">
        <div className="beez-scheduler__toolbar-start">
          <Button tip="Go to current date" onClick={() => move({ type: 'today' })}>
            <Icon name="calendar" />
            Today
          </Button>
        </div>
        <div className="beez-scheduler__views" role="group" aria-label="View">
          {VIEWS.map(({ id, label }) => (
            <Button key={id} size="small" variant={id === view ? 'primary' : 'outlined'} aria-pressed={id === view}
              tip={`Switch to ${label.toLowerCase()} view`} onClick={() => changeView(id)}>
              {label}
            </Button>
          ))}
        </div>
        {canAdd && (
          <Button tip="Add an event" onClick={addAtChosen}>
            <Icon name="plus" />
            Add event
          </Button>
        )}
      </div>
      <div className={contentClass} style={contentStyle}>
        <div className="beez-scheduler__period">
          <Button size="round" aria-label={`Previous: ${previousLabel}`} tip={`Navigate to ${previousLabel}`} onClick={() => move({ type: 'previous' })}>
            <Icon name="chevron-left" />
          </Button>
          <h3 className="beez-scheduler__title">{periodTitle(date, view, { weekStart })}</h3>
          <Button size="round" aria-label={`Next: ${nextLabel}`} tip={`Navigate to ${nextLabel}`} onClick={() => move({ type: 'next' })}>
            <Icon name="chevron-right" />
          </Button>
        </div>
        {view === 'month' && (
          <MonthView date={date} events={events} weekStart={weekStart} announce={announce} chosen={chosen} onNavigate={show}
            onDaySelect={day => select(daySelection(day))} onDayAdd={day => add(dayAtCurrentTime(day))} onEventOpen={openEvent} />
        )}
        {(view === 'week' || view === 'day') && (
          <TimelineView key={view} view={view} date={date} events={events} weekStart={weekStart} announce={announce} chosen={chosen}
            businessHours={options?.businessHours ?? BUSINESS_HOURS} onNavigate={show}
            onSlotSelect={(day, minutes) => select(slotSelection(day, minutes, duration))} onSlotAdd={addAt} onEventOpen={openEvent} />
        )}
        {view === 'list' && <ListView date={date} events={events} weekStart={weekStart} onEventOpen={openEvent} />}
      </div>
      {editing && (
        <EventDialog key={editing.event.id} event={editing.event} isNew={editing.isNew} duration={duration}
          onClose={() => closeDialog(editing.event.id)}
          onSave={editing.isNew
            ? onEventCreate && (async event => {
              await onEventCreate(event);
              finish('created', event);
            })
            : onEventUpdate && (async event => {
              await onEventUpdate(event);
              finish('updated', event);
            })}
          onDelete={onEventDelete && (async event => {
            await onEventDelete(event.id);
            finish('deleted', event);
          })} />
      )}
      <div className="beez-scheduler__visually-hidden" role="status">
        <span key={announcement.id}>{announcement.text}</span>
      </div>
    </div>
  );
}
