'use client';

import { isRepeating } from '@beez365/scheduler-core';
import { Icon } from './icon.js';
import type { SchedulerEvent } from './types.js';
import type { MouseAction } from './use-mouse-move.js';

/** The event that moves, in the place it would get. */
export interface MovingEvent {
  event: SchedulerEvent;
  /** Why the app doesn't allow this place, or `null`. */
  refusal: string | null;
  by: 'keyboard' | 'mouse';
  /** What the mouse does with it. */
  action?: MouseAction;
}

/** What the views need to know about events that move or wait. */
export interface MoveState {
  moving: MovingEvent | null;
  /** Events that wait in their new place for the answer of the app. */
  waiting: readonly SchedulerEvent[];
  /** The user can move events that are not locked. */
  canMove: boolean;
}

/** The classes of an event: it is pale while it moves, in its old place, and while it waits. */
export function eventClass(base: string, event: SchedulerEvent, { moving, waiting }: MoveState): string {
  const isPale = moving?.event.id === event.id || waiting.some(other => other.id === event.id);
  return isPale ? `${base} beez-scheduler__event--pale` : base;
}

/** For screen readers: the key that moves this event. */
export function moveShortcut(event: SchedulerEvent, { canMove }: MoveState): string | undefined {
  return canMove && event.editable !== false && !event.repeat ? 'M' : undefined;
}

/** The title of an event, with the sign of one that repeats. Its label says it in words. */
export function EventTitle({ event }: { event: SchedulerEvent }) {
  return <>{isRepeating(event) && <><Icon name="repeat" /> </>}{event.title}</>;
}

export function ghostClass({ refusal }: MovingEvent): string {
  return `beez-scheduler__ghost${refusal ? ' beez-scheduler__ghost--refused' : ''}`;
}
