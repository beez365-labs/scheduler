'use client';

import {
  eventKeyAction, eventListLabel, formatTime24, itemsInPeriod, listEventLabel, nextListFocus, periodRange, periodTitle, type WeekStart,
} from '@beez365/scheduler-core';
import { useState, type KeyboardEvent } from 'react';
import { EventTitle } from './moving.js';
import type { SchedulerEvent } from './types.js';

export interface ListViewProps {
  /** Any date in the week listed. */
  date: Date;
  events: readonly SchedulerEvent[];
  weekStart: WeekStart;
  /** An event was opened: one click, or Enter or Space. */
  onEventOpen: (event: SchedulerEvent) => void;
}

/** The list view: the events of a week, by time. One is in the Tab order; Up, Down, Home and End move between them. */
export function ListView({ date, events, weekStart, onEventOpen }: ListViewProps) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const listed = itemsInPeriod(events, periodRange(date, 'list', weekStart));
  const tabStop = listed.find(event => event.id === focusedId) ?? listed[0];
  const title = periodTitle(date, 'list', { weekStart });

  function onKeyDown(event: SchedulerEvent, index: number, key: KeyboardEvent<HTMLElement>): void {
    if (eventKeyAction(key) === 'open') {
      key.preventDefault();
      onEventOpen(event);
      return;
    }
    const next = nextListFocus(index, listed.length, key);
    if (next !== null) {
      key.preventDefault();
      key.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[data-event-id]')[next]?.focus();
    }
  }

  return (
    <div className="beez-scheduler__list">
      <h4 className="beez-scheduler__list-title">Events for {title}</h4>
      <div className="beez-scheduler__list-events" role="group" aria-label={eventListLabel(title)}>
        {listed.map((event, index) => (
          <div key={event.id} className="beez-scheduler__list-event" role="button" tabIndex={event === tabStop ? 0 : -1}
            data-event-id={event.id} aria-label={listEventLabel(event)}
            onFocus={() => setFocusedId(event.id)}
            onClick={() => onEventOpen(event)}
            onKeyDown={press => onKeyDown(event, index, press)}>
            <div className="beez-scheduler__list-event-time">
              <span>{formatTime24(event.start)}</span>
              {!event.allDay && <span> - {formatTime24(event.end)}</span>}
            </div>
            <div className="beez-scheduler__list-event-details">
              <div className="beez-scheduler__list-event-title"><EventTitle event={event} /></div>
              {event.description && <div className="beez-scheduler__list-event-description">{event.description}</div>}
            </div>
          </div>
        ))}
        {listed.length === 0 && <div className="beez-scheduler__list-empty">No events this week</div>}
      </div>
    </div>
  );
}
