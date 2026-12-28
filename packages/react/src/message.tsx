'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from './button.js';
import { Icon } from './icon.js';

/** A message for the user, after an event was saved, moved or deleted, or could not be moved. */
export interface SchedulerMessage {
  type: 'success' | 'error';
  /** Such as "Event Created Successfully". */
  summary: string;
  /** Such as 'Event "Site visit" has been created'. */
  detail: string;
  /** After a move: puts the event back. */
  undo?: () => void;
}

/** Where messages are shown: above the toolbar, in a corner of the window, or not by the scheduler. */
export type MessageMode = 'inline' | 'toast' | 'none';

/** Closes itself after a while, but not while the mouse or the focus is on it. It is visual only: the scheduler's live region reads it to screen readers. */
export function Message({ message, mode, onClose }: { message: SchedulerMessage; mode: 'inline' | 'toast'; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) {
      return;
    }
    // More time when there is something to press.
    const timer = setTimeout(() => close.current(), message.undo ? 10_000 : 5000);
    return () => clearTimeout(timer);
  }, [message, held]);

  useLayoutEffect(() => {
    if (mode === 'toast') {
      ref.current?.showPopover();
    }
  }, [mode]);

  return (
    <div ref={ref} key={mode} popover={mode === 'toast' ? 'manual' : undefined}
      className={`beez-scheduler__message beez-scheduler__message--${mode} beez-scheduler__message--${message.type}`}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <Icon name={message.type === 'error' ? 'warning' : 'check-circle'} />
      <div className="beez-scheduler__message-text">
        <div className="beez-scheduler__message-summary">{message.summary}</div>
        <div>{message.detail}</div>
      </div>
      {message.undo && <Button size="small" onClick={message.undo}>Undo</Button>}
      <button type="button" className="beez-scheduler__close" aria-label="Dismiss message" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}
