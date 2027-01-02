'use client';

import {
  buildMonthGrid, dateKey, dayLabel, eventCountLabel, eventLabel, formatTime24, isDayCovered, isSameDay, isSameMonth,
  itemsOnDay, monthFocusAfterChange, monthGridLabel, nextMonthFocus, selectionAnnouncement, startOfDay, weekdayNames,
  type WeekStart,
} from '@beez365/scheduler-core';
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from 'react';
import { onGridEventKeyDown } from './event-keys.js';
import { EventTitle, eventClass, moveShortcut, type MoveState } from './moving.js';
import type { Chosen, SchedulerEvent } from './types.js';

export interface MonthViewProps {
  /** Any date in the month shown. */
  date: Date;
  events: readonly SchedulerEvent[];
  weekStart: WeekStart;
  /** The keyboard moved to a day in another month: show that month. */
  onNavigate: (date: Date) => void;
  /** A day was chosen: one click, or Space. */
  onDaySelect: (date: Date) => void;
  /** Add an event on a day: Enter, or a double-click. */
  onDayAdd: (date: Date) => void;
  /** The view keeps the day in the Tab order here, for the "Add event" button. */
  chosen: RefObject<Chosen | null>;
  /** An event was opened: one click, or Enter or Space. */
  onEventOpen: (event: SchedulerEvent) => void;
  moves: MoveState;
  announce: (message: string) => void;
}

/**
 * The month view: a WAI-ARIA date grid. One day is in the Tab order, with its
 * events. What the keys do comes from the core, so it is the same in Angular.
 */
export function MonthView({ date, events, weekStart, onNavigate, onDaySelect, onDayAdd, chosen, onEventOpen, moves, announce }: MonthViewProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  /** True when browser focus should move to the focused day once it is on the page. */
  const pendingFocus = useRef(false);
  const [selected, setSelected] = useState<Date | null>(null);
  const [focused, setFocused] = useState(() => monthFocusAfterChange(new Date(), date));

  // Another month is shown, for example from the toolbar: the Tab stop moves along.
  const month = date.getFullYear() * 12 + date.getMonth();
  const [monthShown, setMonthShown] = useState(month);
  if (month !== monthShown) {
    setMonthShown(month);
    setFocused(monthFocusAfterChange(focused, date));
  }

  const today = dateKey(new Date());
  const weeks = useMemo(
    () => buildMonthGrid(new Date(Math.floor(month / 12), month % 12, 1), { weekStart }).map(week =>
      week.map(day => ({ ...day, events: itemsOnDay(events, day.date) }))
    ),
    [month, weekStart, events, today]
  );

  // An app that controls the date can refuse another month. The Tab stop then stays in this one.
  const isShown = weeks.some(week => week.some(day => isSameDay(day.date, focused)));
  const tabStop = isShown ? focused : monthFocusAfterChange(focused, date);

  useLayoutEffect(() => {
    chosen.current = { day: tabStop };
  });

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!pendingFocus.current || !grid || !isSameMonth(focused, date)) {
      return;
    }
    pendingFocus.current = false;
    // Only when focus is still here (or was on a day that is gone), never away from another place.
    const active = grid.ownerDocument.activeElement;
    if (!active || active === grid.ownerDocument.body || grid.contains(active)) {
      grid.querySelector<HTMLElement>(`[data-date="${dateKey(focused)}"]`)?.focus();
    }
  }, [focused, date]);

  function selectDay(day: Date, eventCount: number): void {
    setSelected(day);
    const label = dayLabel(day, { isToday: dateKey(day) === today });
    announce(selectionAnnouncement(label, eventCount));
    onDaySelect(day);
  }

  function onDayClick(day: Date, eventCount: number, mouse: MouseEvent): void {
    // The second click of a double-click is not another choice.
    if (mouse.detail <= 1) {
      selectDay(day, eventCount);
    }
  }

  function onDayKeyDown(day: Date, eventCount: number, key: KeyboardEvent<HTMLElement>): void {
    if (key.target !== key.currentTarget) {
      return; // From one of its events.
    }
    const move = nextMonthFocus(day, date, key, weekStart);
    if (move) {
      key.preventDefault();
      pendingFocus.current = true;
      setFocused(move.date);
      if (move.periodChanged) {
        onNavigate(move.date);
      }
    } else if (key.key === 'Enter' && !key.repeat) {
      key.preventDefault();
      onDayAdd(day);
    } else if (key.key === ' ') {
      key.preventDefault();
      selectDay(day, eventCount);
    }
  }

  return (
    <div className="beez-scheduler__month" role="grid" ref={gridRef}
      aria-label={monthGridLabel(date)} aria-rowcount={weeks.length + 1} aria-colcount={7}>
      <div className="beez-scheduler__weekdays" role="rowgroup">
        <div className="beez-scheduler__weekdays-row" role="row" aria-rowindex={1}>
          {weekdayNames(weekStart).map(name => (
            <div key={name} className="beez-scheduler__weekday" role="columnheader">{name}</div>
          ))}
        </div>
      </div>
      <div className="beez-scheduler__weeks" role="rowgroup">
        {weeks.map((week, weekIndex) => (
          <div key={dateKey(week[0].date)} className="beez-scheduler__week" role="row" aria-rowindex={weekIndex + 2}>
            {week.map((day, dayIndex) => {
              const key = dateKey(day.date);
              const isToday = key === today;
              const isSelected = !!selected && isSameDay(selected, day.date);
              const tabIndex = isSameDay(day.date, tabStop) ? 0 : -1;
              const isTarget = !!moves.moving && isDayCovered(moves.moving.event, day.date);
              const className = ['beez-scheduler__day']
                .concat(day.isCurrentMonth ? [] : 'beez-scheduler__day--other-month')
                .concat(isToday ? 'beez-scheduler__day--today' : [])
                .concat(isSelected ? 'beez-scheduler__day--selected' : [])
                .concat(isTarget ? 'beez-scheduler__day--target' : [])
                .concat(isTarget && moves.moving?.refusal ? 'beez-scheduler__day--refused' : [])
                .join(' ');
              return (
                <div key={key} className={className} role="gridcell" data-date={key} tabIndex={tabIndex}
                  aria-label={dayLabel(day.date, { isToday, isSelected, eventCount: day.events.length })}
                  aria-selected={isSelected} aria-current={isToday ? 'date' : undefined}
                  aria-rowindex={weekIndex + 2} aria-colindex={dayIndex + 1}
                  // React's onFocus also hears its events, so the Tab stop follows them too.
                  onFocus={() => setFocused(startOfDay(day.date))}
                  onClick={mouse => onDayClick(day.date, day.events.length, mouse)}
                  onDoubleClick={() => onDayAdd(day.date)}
                  onKeyDown={press => onDayKeyDown(day.date, day.events.length, press)}>
                  <div className="beez-scheduler__day-number">{day.date.getDate()}</div>
                  <div className="beez-scheduler__day-events" role="group" aria-label={eventCountLabel(day.events.length)}>
                    {day.events.map(event => (
                      <div key={event.id} className={eventClass('beez-scheduler__month-event', event, moves)} role="button" tabIndex={tabIndex}
                        aria-keyshortcuts={moveShortcut(event, moves)}
                        data-event-id={event.id} aria-label={eventLabel(event)}
                        style={{ backgroundColor: event.backgroundColor, color: event.textColor }}
                        onClick={mouse => {
                          mouse.stopPropagation();
                          onEventOpen(event);
                        }}
                        onDoubleClick={mouse => mouse.stopPropagation()}
                        onKeyDown={press => onGridEventKeyDown(press, () => onEventOpen(event))}>
                        <span className="beez-scheduler__month-event-title"><EventTitle event={event} /></span>
                        {!event.allDay && <span className="beez-scheduler__month-event-time">{formatTime24(event.start)}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
