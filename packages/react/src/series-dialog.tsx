'use client';

import { eventPlaceLabel, seriesScopes, type SeriesScope } from '@beez365/scheduler-core';
import { useId, useState } from 'react';
import { Button } from './button.js';
import { Dialog } from './dialog.js';
import { Icon } from './icon.js';
import type { SchedulerEvent } from './types.js';

export interface SeriesDialogProps {
  series: SchedulerEvent;
  /** The event that was opened. */
  event: SchedulerEvent;
  /** The event as the user changed it. Left out: it is deleted. */
  changed?: SchedulerEvent;
  onConfirm: (scope: SeriesScope) => void;
  onClose: () => void;
}

/** Asks what is changed or deleted: only this event of a series, this one and all after it, or all of them. */
export function SeriesDialog({ series, event, changed, onConfirm, onClose }: SeriesDialogProps) {
  const id = useId();
  const choices = seriesScopes(series, event.occurrence!, changed);
  const [scope, setScope] = useState(choices[0].scope);
  const question = `This event repeats. What do you want to ${changed ? 'change' : 'delete'}?`;

  return (
    <Dialog title={changed ? 'Change Event' : 'Delete Event'} width="450px" onClose={onClose}>
      <form noValidate onSubmit={submit => {
        submit.preventDefault();
        // The dialog is inside another form for React, not for the browser.
        submit.stopPropagation();
        onConfirm(scope);
      }}>
        <div className="beez-scheduler__dialog-content">
          <div className="beez-scheduler__summary beez-scheduler__summary--series">
            <h3><Icon name="repeat" /> {event.title}</h3>
            <div><Icon name="clock" /> {eventPlaceLabel(event)}</div>
          </div>
          <fieldset className="beez-scheduler__scopes">
            <legend>{question}</legend>
            {choices.map(({ scope: choice, label }) => (
              <label key={choice}>
                <input type="radio" name={`${id}-scope`} value={choice} checked={scope === choice} data-autofocus={scope === choice || undefined}
                  onChange={() => setScope(choice)} />
                {label}
              </label>
            ))}
          </fieldset>
          {!changed && (
            <div className="beez-scheduler__warning">
              <strong><Icon name="warning" /> This action cannot be undone</strong>
            </div>
          )}
        </div>
        <footer className="beez-scheduler__dialog-footer">
          <div className="beez-scheduler__dialog-actions">
            <Button onClick={onClose}>
              <Icon name="close" />
              Cancel
            </Button>
            <Button type="submit" variant={changed ? 'primary' : 'danger'}>
              <Icon name={changed ? 'check' : 'trash'} />
              {changed ? 'Save' : 'Delete'}
            </Button>
          </div>
        </footer>
      </form>
    </Dialog>
  );
}
