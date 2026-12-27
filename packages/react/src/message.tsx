'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { Icon } from './icon.js';

/** A message for the user, after an event was saved or deleted. */
export interface SchedulerMessage {
  type: 'success';
  /** Such as "Event Created Successfully". */
  summary: string;
  /** Such as 'Event "Site visit" has been created'. */
  detail: string;
}

/** Where messages are shown: above the toolbar, in a corner of the window, or not by the scheduler. */
export type MessageMode = 'inline' | 'toast' | 'none';

/** Closes itself after a while. It is visual only: the scheduler's live region reads it to screen readers. */
export function Message({ message, mode, onClose }: { message: SchedulerMessage; mode: 'inline' | 'toast'; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const timer = setTimeout(() => close.current(), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  useLayoutEffect(() => {
    if (mode === 'toast') {
      ref.current?.showPopover();
    }
  }, [mode]);

  return (
    <div ref={ref} key={mode} popover={mode === 'toast' ? 'manual' : undefined}
      className={`beez-scheduler__message beez-scheduler__message--${mode}`}>
      <Icon name="check-circle" />
      <div className="beez-scheduler__message-text">
        <div className="beez-scheduler__message-summary">{message.summary}</div>
        <div>{message.detail}</div>
      </div>
      <button type="button" className="beez-scheduler__close" aria-label="Dismiss message" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}
