'use client';

import { eventKeyAction, layoutLongEvents, longEventLabel, longEventsLabel, longEventTimes, nextBarFocus } from '@beez365/scheduler-core';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { EventTitle, eventClass, ghostClass, moveShortcut, type MoveState } from './moving.js';
import type { SchedulerEvent } from './types.js';

export interface LongEventsProps {
  days: readonly Date[];
  events: readonly SchedulerEvent[];
  /** An event was opened: one click, or Enter or Space. */
  onEventOpen: (event: SchedulerEvent) => void;
  moves: MoveState;
}

/**
 * Whole days and events of 24 hours or more, as bars above the hours of the week and day
 * views. One is in the Tab order; the arrows, Home and End move between them.
 */
export function LongEvents({ days, events, onEventOpen, moves }: LongEventsProps) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const bars = useMemo(() => layoutLongEvents(events, days), [events, days]);
  const { moving } = moves;
  const ghost = moving && layoutLongEvents([moving.event], days)[0];
  const tabStop = bars.find(bar => bar.item.id === focusedId) ?? bars[0];

  function onKeyDown(event: SchedulerEvent, index: number, key: KeyboardEvent<HTMLElement>): void {
    if (eventKeyAction(key) === 'open') {
      key.preventDefault();
      onEventOpen(event);
      return;
    }
    const next = nextBarFocus(index, bars.length, key);
    if (next !== null) {
      key.preventDefault();
      key.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[data-event-id]')[next]?.focus();
    }
  }

  if (!bars.length) {
    return null;
  }
  return (
    <div className="beez-scheduler__long-events">
      <div className="beez-scheduler__time-column beez-scheduler__long-events-label" aria-hidden="true">All day</div>
      <div className="beez-scheduler__long-events-bars" role="group" aria-label={longEventsLabel(bars.length)}
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
        {bars.map((bar, index) => {
          const event = bar.item;
          const times = longEventTimes(event, bar);
          const className = [eventClass('beez-scheduler__long-event', event, moves)]
            .concat(bar.continuesBefore ? 'beez-scheduler__long-event--from-before' : [])
            .concat(bar.continuesAfter ? 'beez-scheduler__long-event--goes-on' : [])
            .join(' ');
          return (
            <div key={event.id} className={className} role="button" tabIndex={bar === tabStop ? 0 : -1}
              data-event-id={event.id} aria-label={longEventLabel(event)} aria-keyshortcuts={moveShortcut(event, moves)}
              style={{
                gridColumn: `${bar.column + 1} / span ${bar.span}`,
                gridRow: bar.row + 1,
                backgroundColor: event.backgroundColor,
                color: event.textColor,
              }}
              onFocus={() => setFocusedId(event.id)}
              onClick={() => onEventOpen(event)}
              onKeyDown={press => onKeyDown(event, index, press)}>
              {times.start && <span className="beez-scheduler__long-event-time">{times.start} </span>}
              <EventTitle event={event} />
              {times.end && <span className="beez-scheduler__long-event-time"> {times.end}</span>}
              {moveShortcut(event, moves) && !bar.continuesAfter && <div className="beez-scheduler__resize-handle" aria-hidden="true" />}
            </div>
          );
        })}
        {moving && ghost && (
          <div className={ghostClass(moving)} aria-hidden="true"
            style={{ gridColumn: `${ghost.column + 1} / span ${ghost.span}`, gridRow: (bars.find(bar => bar.item.id === moving.event.id)?.row ?? 0) + 1 }}>
            {moving.refusal ?? moving.event.title}
          </div>
        )}
      </div>
    </div>
  );
}
