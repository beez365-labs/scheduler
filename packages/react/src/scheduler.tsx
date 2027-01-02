'use client';

import {
  addRefusedMessage, changedId, changeRefusal, changeSeries, daySelection, daysShown, deleteFromSeries, eventChangeMessage, eventKeyAction,
  expandRepeating, isLongEvent, isMove, isSamePeriod, lockedAnnouncement, moveFailedMessage, moveKeyResult, moveMessage, movePlaceAnnouncement,
  moveStartAnnouncement, moveStopAnnouncement, periodStepLabel, periodTitle, rangeShown, schedulerReducer, showingAnnouncement, slotSelection,
  undoFailedMessage, undoSeriesChange,
  type ChangeAnswer, type DateSelection, type Period, type SchedulerAction, type SchedulerView, type SeriesScope,
} from '@beez365/scheduler-core';
import { useEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Button } from './button.js';
import { EventDialog, LockedDialog } from './event-dialog.js';
import { dayAtCurrentTime, newEvent } from './event-draft.js';
import { Icon } from './icon.js';
import { ListView } from './list-view.js';
import { Message, type MessageMode, type SchedulerMessage } from './message.js';
import { MonthView } from './month-view.js';
import type { MoveState, MovingEvent } from './moving.js';
import { SeriesDialog } from './series-dialog.js';
import { Theme } from './theme.js';
import { TimelineView } from './timeline-view.js';
import type { BusinessHours, Chosen, EventMove, SchedulerEvent, SchedulerOptions, SeriesChange } from './types.js';
import { useMouseMove } from './use-mouse-move.js';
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
  /**
   * The user changed an event: in the dialog, or by moving it. After a move, the event waits in its
   * new place until your promise has an answer. If it fails, the event goes back.
   */
  onEventUpdate?: (event: SchedulerEvent) => void | Promise<unknown>;
  /** After `onEventUpdate`, when an event was moved: where it was before. Save in `onEventUpdate`, not here. */
  onEventDrop?: (move: EventMove) => void;
  /** After `onEventUpdate`, when an event got another length outside the dialog. Save in `onEventUpdate`, not here. */
  onEventResize?: (move: EventMove) => void;
  /**
   * May this event be in this place? Return `false`, or a sentence such as "This is a day off.", to refuse it.
   * Asked at every step while an event moves, so answer at once, and when the dialog saves a new time.
   */
  allowChange?: (event: SchedulerEvent, place: Period) => ChangeAnswer;
  /** The user deleted an event. */
  onEventDelete?: (id: string) => void | Promise<unknown>;
  /**
   * The user changed or deleted events of a series: one, one and all after it, or all. Save everything in it
   * together, or nothing. Without it, people can only read events that repeat.
   */
  onSeriesChange?: (change: SeriesChange) => void | Promise<unknown>;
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

/** For an app that can't save a change of a series: its events open to read. */
function lockSeries(event: SchedulerEvent): SchedulerEvent {
  return event.repeat ? { ...event, editable: false } : event;
}

/** The cursor says what the mouse does. */
function mouseClass({ action, event }: MovingEvent): string {
  return action === 'move' ? 'dragging' : action === 'draw' ? 'drawing' : isLongEvent(event) ? 'resizing-days' : 'resizing';
}

/** The scheduler: month, week, day and list, with a dialog to add, change and delete events. */
export function Scheduler({
  events = NO_EVENTS, view: viewProp, defaultView = 'month', currentDate, defaultDate, options, height = 'auto',
  editable = true, selectable = true, messages = 'inline', nonce,
  onEventClick, onEventCreate, onEventUpdate, onEventDrop, onEventResize, allowChange, onEventDelete, onSeriesChange, onMessage, onDateSelect, onViewChange, onDateChange,
}: SchedulerProps) {
  const weekStart = options?.firstDayOfWeek ?? 0;
  const duration = options?.defaultEventDuration ?? 30;
  const canAdd = editable && !!onEventCreate;
  const [view, setView] = useControlled(viewProp, () => defaultView, onViewChange);
  const [date, setDate] = useControlled(currentDate, () => defaultDate ?? new Date(), onDateChange);
  const [editing, setEditing] = useState<{ event: SchedulerEvent; isNew: boolean } | null>(null);
  /** The event that moves: as it was, and in the place it would get. */
  const [move, setMove] = useState<(MovingEvent & { previous: SchedulerEvent }) | null>(null);
  /** An event of a series in its new place, while the user chooses what to change, and while the app saves it. */
  const [asking, setAsking] = useState<(MovingEvent & { previous: SchedulerEvent; isSaving?: boolean }) | null>(null);
  /** Events in their new place, while the app saves them. */
  const [waiting, setWaiting] = useState<readonly SchedulerEvent[]>([]);
  const [message, setMessage] = useState<SchedulerMessage | null>(null);
  const [announcement, setAnnouncement] = useState({ id: 0, text: '' });
  const rootRef = useRef<HTMLDivElement>(null);
  const chosen = useRef<Chosen | null>(null);
  /** The event whose dialog has just closed: focus stays with it, or with its day or time when it is gone. */
  const returnTo = useRef<string | null>(null);
  /** An event of a series that is being saved: focus on it, in its old place, is not yet somewhere else. */
  const savingId = useRef<string | null>(null);

  const canChangeSeries = !!onSeriesChange;
  const shownEvents = useMemo(() => {
    const { from, to } = rangeShown(date, view, weekStart);
    const placed = waiting.length ? events.map(event => waiting.find(other => other.id === event.id) ?? event) : events;
    return expandRepeating(!canChangeSeries && placed.some(event => event.repeat) ? placed.map(lockSeries) : placed, from, to);
  }, [events, waiting, date, view, weekStart, canChangeSeries]);
  // The app can take an event away while it moves.
  const isThere = ({ previous }: { previous: SchedulerEvent }) => events.some(event => event.id === (previous.repeat ? previous.seriesId : previous.id));
  const moving = move && (move.action === 'draw' || isThere(move)) ? move : null;
  const asked = asking && isThere(asking) ? asking : null;
  const canMove = editable && !!onEventUpdate && options?.dragging !== false;
  const moves: MoveState = { moving: moving ?? asked, waiting, canMove };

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

  function step(action: SchedulerAction): void {
    show(schedulerReducer({ view, date }, action).date);
  }

  function select(selection: DateSelection): void {
    if (selectable) {
      onDateSelect?.(selection);
    }
  }

  const isWaiting = (id: string) => asked?.event.id === id || waiting.some(other => other.id === id);

  function openEvent(event: SchedulerEvent): void {
    if (isWaiting(event.id)) {
      return; // Its new place is being saved.
    }
    setMove(null);
    onEventClick?.(event);
    if (editable && (onEventUpdate || onEventDelete || (event.repeat && canChangeSeries))) {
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

  function tell(next: SchedulerMessage): void {
    setMessage(next);
    announce(`${next.summary}. ${next.detail}`);
    onMessage?.(next);
  }

  /** After the app has answered. */
  function finish(change: 'created' | 'updated' | 'deleted', event: SchedulerEvent): void {
    tell({ type: 'success', ...eventChangeMessage(change, event.title) });
    closeDialog(event.id);
  }

  const refusalFor = (event: SchedulerEvent) => changeRefusal(allowChange?.(event, { start: event.start, end: event.end }));

  /** The dialog shows the error, and stays open. */
  function assertAllowed(event: SchedulerEvent): void {
    const refusal = refusalFor(event);
    if (refusal) {
      throw new Error(refusal);
    }
  }

  /** Asks the app to save a change of a series. The dialog shows the error when it fails. */
  async function saveSeries(change: SeriesChange, event: SchedulerEvent): Promise<void> {
    await onSeriesChange!(change);
    tell({ type: 'success', ...eventChangeMessage(change.action === 'delete' ? 'deleted' : 'updated', event.title) });
    closeDialog(changedId(change, event.start));
  }

  // Moving an event

  /** The event in another place, and why the app doesn't allow it there. */
  function placed(previous: SchedulerEvent, period: Period): { event: SchedulerEvent; previous: SchedulerEvent; refusal: string | null } {
    const event = { ...previous, ...period };
    return { event, previous, refusal: isSamePeriod(event, previous) ? null : refusalFor(event) };
  }

  /** A new event that is drawn. The app is asked about its first place too. */
  function drawn(previous: SchedulerEvent, period: Period): ReturnType<typeof placed> {
    const event = { ...previous, ...period };
    return { event, previous, refusal: refusalFor(event) };
  }

  /** The dialog opens with the start and end that were drawn. */
  function endDraw({ event, refusal }: ReturnType<typeof placed>): void {
    setMove(null);
    if (refusal) {
      tell({ type: 'error', ...addRefusedMessage(refusal) });
    } else {
      setEditing({ event, isNew: true });
    }
  }

  function startMove(event: SchedulerEvent): void {
    if (event.editable === false) {
      announce(lockedAnnouncement(event.title));
    } else if (!isWaiting(event.id)) {
      setMove({ event, previous: event, refusal: null, by: 'keyboard' });
      announce(moveStartAnnouncement(event.title, view));
    }
  }

  function stopMove(event: SchedulerEvent): void {
    setMove(null);
    announce(moveStopAnnouncement(event.title));
  }

  function endMove({ event, previous, refusal }: Pick<NonNullable<typeof move>, 'event' | 'previous' | 'refusal'>): void {
    if (isSamePeriod(event, previous)) {
      stopMove(event);
      return;
    }
    setMove(null);
    if (refusal) {
      tell({ type: 'error', ...moveFailedMessage(event.title, refusal) });
    } else if (event.repeat) {
      // Shown by the mouse or not: here nothing scrolls any more.
      setAsking({ event, previous, refusal: null, by: 'mouse' });
    } else {
      void place(event, previous, isMove(previous, event) ? 'moved' : 'resized');
    }
  }

  /** The user has chosen which events of a series move. The event waits in its new place until the app has answered. */
  async function placeSeries({ event, previous }: NonNullable<typeof asking>, scope: SeriesScope): Promise<void> {
    const series = events.find(other => other.id === event.seriesId);
    if (!series) {
      setAsking(null);
      return;
    }
    const change = changeSeries(series, event, scope, newEvent(event.start, duration).id, events);
    setAsking({ event, previous, refusal: null, by: 'mouse', isSaving: true });
    savingId.current = event.id;
    returnTo.current = changedId(change, event.start);
    try {
      await onSeriesChange!(change);
    } catch (error) {
      returnTo.current = null;
      const reason = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
      tell({ type: 'error', ...moveFailedMessage(event.title, reason) });
      return;
    } finally {
      savingId.current = null;
      setAsking(null);
    }
    tell({
      type: 'success',
      ...moveMessage(isMove(previous, event) ? 'moved' : 'resized', event),
      undo: () => undoSeries.current(change, events, previous),
    });
  }

  /** Shows the event in its new place, and asks the app to save it. Puts it back when that fails. */
  async function place(event: SchedulerEvent, previous: SchedulerEvent, change: 'moved' | 'resized' | 'undone'): Promise<void> {
    const keepFocus = () => {
      // The event is drawn again in another place. Focus goes along, but never away from something else.
      const active = rootRef.current?.ownerDocument.activeElement as HTMLElement | null | undefined;
      if (active?.dataset['eventId'] === event.id) {
        returnTo.current = event.id;
      }
    };
    const stopWaiting = () => setWaiting(last => last.filter(other => other.id !== event.id));
    keepFocus();
    setWaiting(last => [...last.filter(other => other.id !== event.id), event]);
    try {
      await onEventUpdate?.(event);
    } catch (error) {
      keepFocus();
      stopWaiting();
      const reason = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
      tell({ type: 'error', ...moveFailedMessage(event.title, reason) });
      return;
    }
    keepFocus();
    stopWaiting();
    (isMove(previous, event) ? onEventDrop : onEventResize)?.({ event, previous });
    tell({
      type: 'success',
      ...moveMessage(change, event),
      ...(change === 'undone' ? {} : { undo: () => undo.current(event.id, { start: previous.start, end: previous.end }) }),
    });
  }

  const undoSeries = useRef<(change: SeriesChange, before: readonly SchedulerEvent[], previous: SchedulerEvent) => void>(() => {});
  useEffect(() => {
    undoSeries.current = async (change, before, previous) => {
      const back = undoSeriesChange(change, before, events);
      setMessage(null);
      if (!back) {
        tell({ type: 'error', ...undoFailedMessage(previous.title) });
        return;
      }
      returnTo.current = previous.id;
      try {
        await onSeriesChange?.(back);
      } catch (error) {
        tell({ type: 'error', ...moveFailedMessage(previous.title, error instanceof Error ? error.message : '') });
        return;
      }
      tell({ type: 'success', ...moveMessage('undone', previous) });
    };
  });

  /** Always with the newest events and callbacks: the message can be there for a while. */
  const undo = useRef<(id: string, period: Period) => void>(() => {});
  useEffect(() => {
    undo.current = (id, period) => {
      const event = events.find(other => other.id === id);
      if (event && !isWaiting(id)) {
        setMessage(null);
        returnTo.current = id;
        void place({ ...event, ...period }, event, 'undone');
      }
    };
  });

  /** The event with the rule, when one of its series is open. */
  const editingSeries = editing?.event.repeat && events.find(event => event.id === editing.event.seriesId);

  const mouse = useMouseMove({
    days: daysShown(date, view, weekStart),
    step: options?.dragStep,
    findMovable: id => (canMove && !moving && !isWaiting(id) ? shownEvents.find(event => event.id === id && event.editable !== false) : undefined),
    newEvent: ({ start, end }, allDay) => (
      canAdd && options?.dragging !== false ? { ...newEvent(start, duration), end, ...(allDay ? { allDay } : {}) } : undefined
    ),
    onDrag: (event, period, action) => setMove({ ...(action === 'draw' ? drawn(event, period) : placed(event, period)), by: 'mouse', action }),
    onDrop: (event, period, action) => (action === 'draw' ? endDraw(drawn(event, period)) : endMove(placed(event, period))),
    onCancel: (event, action) => (action === 'draw' ? setMove(null) : stopMove(event)),
  });

  /** Before the views see the key. M on an event starts to move it, and then every key belongs to the move. */
  function onKeyDownCapture(key: KeyboardEvent<HTMLElement>): void {
    if (moving?.by === 'mouse') {
      // Only Escape has a meaning while the mouse carries an event.
      key.stopPropagation();
      if (key.key === 'Escape') {
        key.preventDefault();
        mouse.cancel();
      }
      return;
    }
    if (moving) {
      const result = moveKeyResult(moving.event, key, { view, days: daysShown(date, view, weekStart), step: options?.dragStep });
      if (!result) {
        return;
      }
      key.stopPropagation();
      if (key.key !== 'Tab') {
        key.preventDefault();
      }
      if (result.type === 'moved') {
        const { event, refusal } = placed(moving.previous, result.period);
        setMove({ ...moving, event, refusal });
        announce(movePlaceAnnouncement(event, refusal));
      } else if (result.type === 'save') {
        endMove(moving);
      } else if (result.type === 'cancel') {
        stopMove(moving.event);
      }
      return;
    }
    const id = (key.target as HTMLElement).dataset['eventId'];
    const event = canMove && view !== 'list' && eventKeyAction(key) === 'move' && shownEvents.find(other => other.id === id);
    if (event) {
      key.preventDefault();
      key.stopPropagation();
      startMove(event);
    }
  }

  function onBlur(blur: FocusEvent<HTMLElement>): void {
    // The user went on to something else. Not when only the window lost the focus.
    if (moving?.by === 'keyboard' && (blur.target as HTMLElement).dataset['eventId'] === moving.event.id && blur.target.ownerDocument.hasFocus()) {
      stopMove(moving.event);
    }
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
    const event = Array.from(root.querySelectorAll<HTMLElement>('[data-event-id]')).find(element => element.dataset['eventId'] === id || element.dataset['eventId']?.startsWith(`${id}@`));
    (event
      ?? root.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
      ?? root.querySelector<HTMLElement>('[data-event-id][tabindex="0"]'))?.focus();
  }, [editing, events, waiting]);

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
    <div className={`beez-scheduler${moving?.by === 'mouse' ? ` beez-scheduler--${mouseClass(moving)}` : ''}`} ref={rootRef}
      onKeyDownCapture={onKeyDownCapture} onPointerDown={mouse.onPointerDown} onClickCapture={mouse.onClickCapture} onBlur={onBlur}
      onFocus={focus => {
        // The user went on to something else.
        if (!editing && (focus.target as HTMLElement).dataset['eventId'] !== returnTo.current
          && (focus.target as HTMLElement).dataset['eventId'] !== (savingId.current ?? '')) {
          returnTo.current = null;
        }
      }}>
      <Theme nonce={nonce} />
      {message && messages !== 'none' && <Message message={message} mode={messages} onClose={() => setMessage(null)} />}
      <div className="beez-scheduler__toolbar">
        <div className="beez-scheduler__toolbar-start">
          <Button tip="Go to current date" onClick={() => step({ type: 'today' })}>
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
          <Button size="round" aria-label={`Previous: ${previousLabel}`} tip={`Navigate to ${previousLabel}`} onClick={() => step({ type: 'previous' })}>
            <Icon name="chevron-left" />
          </Button>
          <h3 className="beez-scheduler__title">{periodTitle(date, view, { weekStart })}</h3>
          <Button size="round" aria-label={`Next: ${nextLabel}`} tip={`Navigate to ${nextLabel}`} onClick={() => step({ type: 'next' })}>
            <Icon name="chevron-right" />
          </Button>
        </div>
        {view === 'month' && (
          <MonthView date={date} events={shownEvents} moves={moves} weekStart={weekStart} announce={announce} chosen={chosen} onNavigate={show}
            onDaySelect={day => select(daySelection(day))} onDayAdd={day => add(dayAtCurrentTime(day))} onEventOpen={openEvent} />
        )}
        {(view === 'week' || view === 'day') && (
          <TimelineView key={view} view={view} date={date} events={shownEvents} moves={moves} weekStart={weekStart} announce={announce} chosen={chosen}
            businessHours={options?.businessHours ?? BUSINESS_HOURS} onNavigate={show}
            onSlotSelect={(day, minutes) => select(slotSelection(day, minutes, duration))} onSlotAdd={addAt} onEventOpen={openEvent} />
        )}
        {view === 'list' && <ListView date={date} events={shownEvents} weekStart={weekStart} onEventOpen={openEvent} />}
      </div>
      {asked && !asked.isSaving && (
        <SeriesDialog series={events.find(event => event.id === asked.event.seriesId)!} event={asked.previous} changed={asked.event}
          onConfirm={scope => void placeSeries(asked, scope)}
          onClose={() => {
            setAsking(null);
            announce(moveStopAnnouncement(asked.event.title));
          }} />
      )}
      {editing && !editing.isNew && editing.event.editable === false && (
        <LockedDialog event={editing.event} series={editingSeries} onClose={() => closeDialog(editing.event.id)} />
      )}
      {editing && (editing.isNew || editing.event.editable !== false) && (
        <EventDialog key={editing.event.id} event={editing.event} isNew={editing.isNew} duration={duration} weekStart={weekStart}
          onClose={() => closeDialog(editing.event.id)}
          series={editingSeries}
          onSeriesSave={editingSeries && (async (event, scope) => {
            if (!isSamePeriod(event, editing.event)) {
              assertAllowed(event);
            }
            await saveSeries(changeSeries(editingSeries, event, scope, newEvent(event.start, duration).id, events), event);
          })}
          onSeriesDelete={editingSeries && (scope => saveSeries(deleteFromSeries(editingSeries, editing.event.occurrence!, scope, events), editing.event))}
          onSave={editing.isNew
            ? onEventCreate && (async event => {
              assertAllowed(event);
              await onEventCreate(event);
              finish('created', event);
            })
            : onEventUpdate && (async event => {
              if (!isSamePeriod(event, editing.event)) {
                assertAllowed(event);
              }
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
