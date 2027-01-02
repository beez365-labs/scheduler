'use client';

import {
  dateKey, daySegments, eventBox, eventLabel, formatHourLabel, formatSlotTime, formatTime24, formatWeekdayShort, isBusinessSlot, isCurrentSlot,
  isDayShown, isSameDay, itemsStartingInSlot, layoutOverlaps, nextTimelineFocus, parseTime, slotIndexAt, slotLabel,
  slotSelectionAnnouncement, startOfDay, timelineDays, timelineFocusAfterChange, timelineGridLabel, timeSlots,
  type TimelineFocus, type TimelineView as TimelineViewName, type WeekStart,
} from '@beez365/scheduler-core';
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from 'react';
import { onGridEventKeyDown } from './event-keys.js';
import { LongEvents } from './long-events.js';
import { EventTitle, eventClass, ghostClass, moveShortcut, type MoveState } from './moving.js';
import type { BusinessHours, Chosen, SchedulerEvent } from './types.js';

const SLOT_MINUTES = 30;
const SLOT_HEIGHT = 60;
const SLOTS = timeSlots(SLOT_MINUTES);

export interface TimelineViewProps {
  view: TimelineViewName;
  /** Any date in the week shown, or the day shown. */
  date: Date;
  events: readonly SchedulerEvent[];
  weekStart: WeekStart;
  businessHours: BusinessHours;
  /** The keyboard moved to a day that is not shown: show its week or day. */
  onNavigate: (date: Date) => void;
  /** A time was chosen: one click, or Space. */
  onSlotSelect: (day: Date, slotStartMinutes: number) => void;
  /** Add an event at a time: Enter, or a double-click. */
  onSlotAdd: (day: Date, slotStartMinutes: number) => void;
  /** The view keeps the time in the Tab order here, for the "Add event" button. */
  chosen: RefObject<Chosen | null>;
  /** An event was opened: one click, or Enter or Space. */
  onEventOpen: (event: SchedulerEvent) => void;
  moves: MoveState;
  announce: (message: string) => void;
}

/** Where the Tab stop starts: at the current time if today is shown, otherwise when business hours start. */
function firstFocus(days: readonly Date[], businessHours: BusinessHours): TimelineFocus {
  const now = new Date();
  if (isDayShown(days, now)) {
    return { date: startOfDay(now), slotIndex: slotIndexAt(now.getHours(), now.getMinutes(), SLOT_MINUTES) };
  }
  const { hours, minutes } = parseTime(businessHours.startTime);
  return { date: days[0], slotIndex: slotIndexAt(hours, minutes, SLOT_MINUTES) };
}

/** Scrolls the hours just enough to show an element, and nothing else on the page. */
function reveal(element: HTMLElement, body: HTMLElement): void {
  const box = element.getBoundingClientRect();
  const bodyBox = body.getBoundingClientRect();
  if (box.top < bodyBox.top) {
    body.scrollTop -= bodyBox.top - box.top;
  } else if (box.bottom > bodyBox.bottom) {
    body.scrollTop += box.bottom - bodyBox.bottom;
  }
}

/**
 * The week and day views: a grid of times. One time is in the Tab order, with the
 * events that start in it. What the keys do comes from the core, as in Angular.
 */
export function TimelineView({
  view, date, events, weekStart, businessHours, onNavigate, onSlotSelect, onSlotAdd, chosen, onEventOpen, moves, announce,
}: TimelineViewProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  /** True when browser focus should move to the focused slot once it is on the page. */
  const pendingFocus = useRef(false);

  const firstDay = dateKey(timelineDays(date, view, weekStart)[0]);
  const days = useMemo(() => timelineDays(date, view, weekStart), [firstDay, view]);
  const [focus, setFocus] = useState(() => firstFocus(days, businessHours));

  // Other days are shown, for example from the toolbar: the Tab stop keeps its weekday and time.
  const [firstDayShown, setFirstDayShown] = useState(firstDay);
  if (firstDay !== firstDayShown) {
    setFirstDayShown(firstDay);
    setFocus(timelineFocusAfterChange(focus, days, SLOTS.length));
  }
  // An app that controls the date can refuse another week. The Tab stop then stays in this one.
  const tabStop = timelineFocusAfterChange(focus, days, SLOTS.length);

  useLayoutEffect(() => {
    chosen.current = { day: tabStop.date, minutes: SLOTS[tabStop.slotIndex].minutes };
  });

  /** For each day, its events between the hours with their place side by side, by the slot they start in. */
  const eventsBySlot = useMemo(() => days.map(day => {
    const placements = layoutOverlaps(daySegments(events, day));
    return SLOTS.map(slot => {
      const starting = itemsStartingInSlot(placements.map(p => p.item), day, slot.minutes, SLOT_MINUTES);
      return placements.filter(p => starting.includes(p.item));
    });
  }), [days, events]);

  const { moving } = moves;
  /** For each day, the part of the moving event that is on it. */
  const ghosts = days.map(day => (moving ? daySegments([moving.event], day) : []));

  // With the keyboard, the new place stays in the part of the hours that is visible. The mouse scrolls by itself.
  useLayoutEffect(() => {
    const ghost = bodyRef.current?.querySelector<HTMLElement>('.beez-scheduler__ghost');
    if (ghost && moving?.by === 'keyboard') {
      reveal(ghost, bodyRef.current!);
    }
  }, [moving]);

  // Open near the current time, with some earlier hours above it.
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (body) {
      const now = new Date();
      body.scrollTop = Math.max(0, slotIndexAt(now.getHours(), now.getMinutes(), SLOT_MINUTES) * SLOT_HEIGHT - body.clientHeight / 3);
    }
  }, []);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!pendingFocus.current || !body || !isDayShown(days, focus.date)) {
      return;
    }
    pendingFocus.current = false;
    // Only when focus is still here (or was on a day that is gone), never away from another place.
    const active = body.ownerDocument.activeElement;
    const slot = body.querySelector<HTMLElement>(`[data-slot="${dateKey(focus.date)}-${focus.slotIndex}"]`);
    if (slot && (!active || active === body.ownerDocument.body || body.contains(active))) {
      slot.focus({ preventScroll: true });
      reveal(slot, body);
    }
  }, [focus, days]);

  function selectSlot(day: Date, minutes: number): void {
    announce(slotSelectionAnnouncement(day, minutes));
    onSlotSelect(day, minutes);
  }

  function onSlotClick(day: Date, minutes: number, mouse: MouseEvent): void {
    // The second click of a double-click is not another choice.
    if (mouse.detail <= 1) {
      selectSlot(day, minutes);
    }
  }

  function onSlotKeyDown(day: Date, slotIndex: number, key: KeyboardEvent<HTMLElement>): void {
    if (key.target !== key.currentTarget) {
      return; // From one of its events.
    }
    const move = nextTimelineFocus({ date: day, slotIndex }, key, { view, days, slotCount: SLOTS.length });
    if (move) {
      key.preventDefault();
      pendingFocus.current = true;
      setFocus({ date: move.date, slotIndex: move.slotIndex });
      if (move.periodChanged) {
        onNavigate(move.date);
      }
    } else if (key.key === 'Enter' && !key.repeat) {
      key.preventDefault();
      onSlotAdd(day, SLOTS[slotIndex].minutes);
    } else if (key.key === ' ') {
      key.preventDefault();
      selectSlot(day, SLOTS[slotIndex].minutes);
    }
  }

  return (
    <div className="beez-scheduler__timeline">
      <div className="beez-scheduler__timeline-header">
        <div className="beez-scheduler__time-column" />
        {days.map(day => (
          <div key={dateKey(day)} className="beez-scheduler__timeline-day">
            <div className="beez-scheduler__timeline-day-name">{formatWeekdayShort(day)}</div>
            <div className="beez-scheduler__timeline-day-number">{day.getDate()}</div>
          </div>
        ))}
      </div>
      <LongEvents days={days} events={events} onEventOpen={onEventOpen} moves={moves} />
      <div className="beez-scheduler__timeline-body" ref={bodyRef}>
        <div role="grid" aria-label={timelineGridLabel(view)}>
          {SLOTS.map((slot, slotIndex) => (
            <div key={slot.time} className="beez-scheduler__time-row" role="row">
              <div className="beez-scheduler__time-column beez-scheduler__time-label" role="rowheader">
                {/* The half hours have no visible label, only one for screen readers. */}
                <span aria-hidden="true">{formatHourLabel(slot.minutes)}</span>
                <span className="beez-scheduler__visually-hidden">{formatSlotTime(slot.minutes)}</span>
              </div>
              {days.map((day, dayIndex) => {
                const starting = eventsBySlot[dayIndex][slotIndex];
                const tabIndex = slotIndex === tabStop.slotIndex && isSameDay(day, tabStop.date) ? 0 : -1;
                const className = ['beez-scheduler__slot']
                  .concat(isBusinessSlot(day, slot.minutes, {
                    start: businessHours.startTime, end: businessHours.endTime, days: businessHours.daysOfWeek,
                  }) ? 'beez-scheduler__slot--business' : [])
                  .concat(isCurrentSlot(day, slot.minutes, SLOT_MINUTES) ? 'beez-scheduler__slot--now' : [])
                  .join(' ');
                return (
                  <div key={dateKey(day)} className={className} role="gridcell" data-slot={`${dateKey(day)}-${slotIndex}`} tabIndex={tabIndex}
                    aria-label={slotLabel(day, slot.minutes, starting.map(p => p.item.item.title))}
                    // React's onFocus also hears its events, so the Tab stop follows them too.
                    onFocus={() => setFocus({ date: day, slotIndex })}
                    onClick={mouse => onSlotClick(day, slot.minutes, mouse)}
                    onDoubleClick={() => onSlotAdd(day, slot.minutes)}
                    onKeyDown={press => onSlotKeyDown(day, slotIndex, press)}>
                    {starting.map(({ item: segment, column, columns }) => {
                      const event = segment.item;
                      return (
                        <div key={event.id} className={eventClass('beez-scheduler__timeline-event', event, moves)} role="button" tabIndex={tabIndex}
                          data-event-id={event.id} aria-keyshortcuts={moveShortcut(event, moves)} aria-label={eventLabel(event)}
                          style={{
                            ...eventBox(segment, slot.minutes, SLOT_MINUTES, { slotHeight: SLOT_HEIGHT }),
                            left: `calc(${(column / columns) * 100}% + 2px)`,
                            width: `calc(${100 / columns}% - 4px)`,
                            backgroundColor: event.backgroundColor,
                            color: event.textColor,
                          }}
                          onClick={mouse => {
                            mouse.stopPropagation();
                            onEventOpen(event);
                          }}
                          onDoubleClick={mouse => mouse.stopPropagation()}
                          onKeyDown={press => onGridEventKeyDown(press, () => onEventOpen(event))}>
                          <div className="beez-scheduler__timeline-event-title"><EventTitle event={event} /></div>
                          <div className="beez-scheduler__timeline-event-time">{formatTime24(event.start)} - {formatTime24(event.end)}</div>
                          {/* Only where the event ends, not on the first day of one that goes past midnight. */}
                          {moveShortcut(event, moves) && segment.end.getTime() === new Date(event.end).getTime() && (
                            <div className="beez-scheduler__resize-handle" aria-hidden="true" />
                          )}
                        </div>
                      );
                    })}
                    {moving && itemsStartingInSlot(ghosts[dayIndex], day, slot.minutes, SLOT_MINUTES).map(segment => (
                      <div key="ghost" className={ghostClass(moving)} aria-hidden="true"
                        style={{ ...eventBox(segment, slot.minutes, SLOT_MINUTES, { slotHeight: SLOT_HEIGHT }) }}>
                        {moving.refusal ?? `${formatTime24(moving.event.start)} - ${formatTime24(moving.event.end)}`}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
