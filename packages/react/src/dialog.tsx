'use client';

import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon } from './icon.js';

export interface DialogProps {
  title: string;
  width: string;
  /** The id of an element that describes the dialog, such as a list of errors. */
  describedBy?: string;
  /** While true, the dialog can't be closed. */
  busy?: boolean;
  /** The user closed it, with Escape or the close button. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * A modal dialog on the browser's own `<dialog>` (decisions 18 and 27): the rest of the
 * page can't be used, and Escape closes it. It is open for as long as it is rendered.
 * Focus starts on the element with `data-autofocus`, and goes back to what opened it.
 */
export function Dialog({ title, width, describedBy, busy = false, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    const opener = dialog.ownerDocument.activeElement;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    };
  }, []);

  return (
    <dialog ref={ref} className="beez-scheduler__dialog" style={{ width }} aria-labelledby={titleId} aria-describedby={describedBy}
      aria-busy={busy || undefined}
      onCancel={cancel => {
        // Close through our own state only.
        cancel.preventDefault();
        if (!busy) {
          onClose();
        }
      }}
      onClose={() => {
        // The event comes late: Strict Mode has closed and opened the dialog by then.
        const dialog = ref.current;
        if (!dialog?.isConnected || dialog.open) {
          return;
        }
        // Browsers can close it on a second Escape without asking.
        if (busy) {
          dialog.showModal();
        } else {
          onClose();
        }
      }}>
      <header className="beez-scheduler__dialog-header">
        <h2 className="beez-scheduler__dialog-title" id={titleId}>{title}</h2>
        <button type="button" className="beez-scheduler__close" aria-label="Close" aria-disabled={busy || undefined}
          onClick={() => !busy && onClose()}>
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
