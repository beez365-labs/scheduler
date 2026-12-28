import { eventKeyAction } from '@beez365/scheduler-core';
import type { KeyboardEvent } from 'react';

/** Keys on a focused event in a grid: Enter and Space open it, Escape goes back to its day or time. */
export function onGridEventKeyDown(key: KeyboardEvent<HTMLElement>, open: () => void): void {
  const action = eventKeyAction(key);
  // M is for the scheduler itself, which knows if the event can move.
  if (!action || action === 'move') {
    return;
  }
  key.preventDefault();
  key.stopPropagation();
  if (action === 'open') {
    open();
  } else {
    key.currentTarget.closest<HTMLElement>('[role="gridcell"]')?.focus();
  }
}
