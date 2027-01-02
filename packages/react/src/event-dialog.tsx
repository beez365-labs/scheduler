'use client';

import {
  changeSeries, eventPlaceLabel, formatLongDate, formatSlotTime, fromRepeatDraft, minutesOfDay, repeatSentence, toRepeatDraft, validateEvent, validateRepeat,
  type EventField, type SeriesScope, type WeekStart,
} from '@beez365/scheduler-core';
import { useId, useLayoutEffect, useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { Button } from './button.js';
import { Dialog } from './dialog.js';
import { draftRange, fromDraft, toDraft, withAllDay, type EventDraft } from './event-draft.js';
import { Icon } from './icon.js';
import { RepeatFields } from './repeat-fields.js';
import { SeriesDialog } from './series-dialog.js';
import type { SchedulerEvent } from './types.js';

type Answer = void | Promise<unknown>;

export interface EventDialogProps {
  event: SchedulerEvent;
  isNew: boolean;
  /** Length of a new event, in minutes. */
  duration: number;
  weekStart: WeekStart;
  /** Saves the event. The dialog stays open until it has answered. Left out: it can't be changed. */
  onSave?: (event: SchedulerEvent) => Answer;
  /** Deletes the event. Left out: there is no delete button. */
  onDelete?: (event: SchedulerEvent) => Answer;
  /** The event with the rule, when `event` is one of its series: then people choose what they change. */
  series?: SchedulerEvent;
  onSeriesSave?: (event: SchedulerEvent, scope: SeriesScope) => Answer;
  onSeriesDelete?: (scope: SeriesScope) => Answer;
  onClose: () => void;
}

const FALLBACK_ERROR = 'This did not work. Please try again.';

/** Adds an event, or changes or deletes one. */
export function EventDialog({ event, isNew, duration, weekStart, onSave, onDelete, series, onSeriesSave, onSeriesDelete, onClose }: EventDialogProps) {
  const id = useId();
  const errorsId = `${id}-errors`;
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() => toDraft(event));
  const [repeat, setRepeat] = useState(() => (series ? toRepeatDraft(series.repeat, series.start) : toRepeatDraft(event.repeat)));
  /** True after the first try to save: from then on, the errors follow what is typed. */
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  /** An event of a series as it was changed, while the user chooses what to change. */
  const [changing, setChanging] = useState<SchedulerEvent | null>(null);
  const themeColours = useThemeColours(formRef);

  const range = draftRange(draft);
  const issues = checked ? validateEvent({ title: draft.title, ...range }) : [];
  // The rule is that of the series, which begins with its first event.
  const ruleStart = series ? series.start : range.start;
  const repeatIssues = validateRepeat(repeat, ruleStart);
  const shownRepeatIssues = checked ? repeatIssues : [];
  const errors = [...issues, ...shownRepeatIssues].map(issue => issue.message).concat(failure ?? []);
  const sentence = range.start && range.end && !repeatIssues.length ? sentenceFor(range.start, range.end) : '';

  /** The rule in words. For a series: as it is when all of it is changed. */
  function sentenceFor(start: Date, end: Date): string {
    const changed = { ...event, start, end, allDay: draft.allDay, repeat: fromRepeatDraft(repeat, ruleStart ?? start, event.repeat) };
    return repeatSentence(series ? changeSeries(series, changed, 'all', '').update[0] : changed);
  }

  const change = (changes: Partial<EventDraft>) => setDraft(last => ({ ...last, ...changes }));

  /** The attributes of a field that can be wrong. */
  function field(name: EventField): InputHTMLAttributes<HTMLInputElement> {
    const invalid = issues.some(issue => issue.fields.includes(name));
    return { 'aria-required': true, 'aria-invalid': invalid, 'aria-describedby': invalid ? errorsId : undefined };
  }

  /** Asks the app, and waits. It closes the dialog itself when all went well; an error keeps everything that was typed. */
  async function ask(kind: 'save' | 'delete', action: () => Answer): Promise<void> {
    setFailure(null);
    setBusy(kind);
    try {
      await action();
    } catch (error) {
      setFailure((error instanceof Error ? error.message : typeof error === 'string' ? error : '') || FALLBACK_ERROR);
      setBusy(null);
    }
  }

  function save(submit: FormEvent): void {
    submit.preventDefault();
    if (busy || !(series ? onSeriesSave : onSave)) {
      return;
    }
    setChecked(true);
    const [first] = validateEvent({ title: draft.title, ...range });
    if (first) {
      const wrong = first.fields.includes('title') ? 'title' : first.fields.includes('end') ? 'endDate' : 'startDate';
      formRef.current?.querySelector<HTMLElement>(`[name="${wrong}"]`)?.focus();
      return;
    }
    if (repeatIssues.length) {
      formRef.current?.querySelector<HTMLElement>(`[name="${repeatIssues[0].field === 'days' ? 'day' : repeatIssues[0].field}"]`)?.focus();
      return;
    }
    const { repeat: previous, ...changed } = fromDraft(event, draft, { start: range.start!, end: range.end! });
    const rule = fromRepeatDraft(repeat, ruleStart ?? changed.start, previous);
    const next = rule ? { ...changed, repeat: rule } : changed;
    if (series) {
      setChanging(next);
    } else {
      void ask('save', () => onSave!(next));
    }
  }

  const dateInput = (name: 'startDate' | 'endDate', label: string) => (
    <input className="beez-scheduler__input" type="date" name={name} id={`${id}-${name}`} aria-label={label} value={draft[name]}
      {...field(name === 'startDate' ? 'start' : 'end')} onChange={input => change({ [name]: input.target.value })} />
  );
  const timeInput = (name: 'startTime' | 'endTime', label: string) => (
    <input className="beez-scheduler__input" type="time" name={name} aria-label={label} value={draft[name]}
      {...field(name === 'startTime' ? 'start' : 'end')} onChange={input => change({ [name]: input.target.value })} />
  );

  return (
    <>
      <Dialog title={isNew ? 'Create Event' : 'Edit Event'} width="550px" describedBy={errors.length ? errorsId : undefined}
        busy={!!busy} onClose={onClose}>
        <form ref={formRef} className="beez-scheduler__form" noValidate onSubmit={save}>
          <div className="beez-scheduler__dialog-content">
            <div className="beez-scheduler__section">
              <label className="beez-scheduler__field">
                Title *
                <input className="beez-scheduler__input" name="title" data-autofocus placeholder="Event title" value={draft.title}
                  {...field('title')} onChange={input => change({ title: input.target.value })} />
              </label>
              <label className="beez-scheduler__field">
                Description
                <textarea className="beez-scheduler__input" name="description" rows={2} placeholder="Event description"
                  value={draft.description} onChange={input => change({ description: input.target.value })} />
              </label>
            </div>

            <div className="beez-scheduler__section">
              <div className="beez-scheduler__switch" role="group" aria-label="Length">
                <button type="button" aria-pressed={!draft.allDay} onClick={() => setDraft(withAllDay(draft, false, duration))}>
                  <Icon name="clock" /> Timed Event
                </button>
                <button type="button" aria-pressed={draft.allDay} onClick={() => setDraft(withAllDay(draft, true, duration))}>
                  <Icon name="calendar" /> All Day
                </button>
              </div>
              <div className={`beez-scheduler__times${draft.allDay ? ' beez-scheduler__times--all-day' : ''}`}>
                <span aria-hidden="true">Start</span>
                {dateInput('startDate', 'Start date')}
                {!draft.allDay && timeInput('startTime', 'Start time')}
                <span aria-hidden="true">End</span>
                {dateInput('endDate', 'End date')}
                {!draft.allDay && timeInput('endTime', 'End time')}
              </div>
            </div>

            {/* An event that was changed alone does not repeat itself. */}
            {(series || !event.seriesId) && (
              <RepeatFields draft={repeat} start={ruleStart} weekStart={weekStart} issues={shownRepeatIssues} errorsId={errorsId}
                sentence={sentence} onChange={setRepeat} />
            )}

            <div className="beez-scheduler__section">
              <h3 className="beez-scheduler__section-title">Appearance</h3>
              <div className="beez-scheduler__colours">
                <label>
                  Background
                  <input type="color" name="backgroundColor" value={draft.backgroundColor ?? themeColours.background}
                    onChange={input => change({ backgroundColor: input.target.value })} />
                </label>
                <label>
                  Text Color
                  <input type="color" name="textColor" value={draft.textColor ?? themeColours.text}
                    onChange={input => change({ textColor: input.target.value })} />
                </label>
              </div>
              {draft.backgroundColor || draft.textColor ? (
                <div>
                  <Button variant="text" size="small" onClick={() => {
                    change({ backgroundColor: undefined, textColor: undefined });
                    formRef.current?.querySelector<HTMLElement>('[name="backgroundColor"]')?.focus();
                  }}>
                    Use theme colours
                  </Button>
                </div>
              ) : (
                <p className="beez-scheduler__note">Uses the theme's colours. Pick a colour to give this event its own.</p>
              )}
            </div>
          </div>

          {/* Outside the part that scrolls, so it is always visible. */}
          <div role="alert" id={errorsId}>
            {errors.length > 0 && (
              <div className="beez-scheduler__errors">{errors.map(error => <div key={error}>{error}</div>)}</div>
            )}
          </div>

          <footer className="beez-scheduler__dialog-footer">
            {!isNew && (series ? onSeriesDelete : onDelete) && (
              <Button variant="danger" busy={!!busy} onClick={() => setConfirming(true)}>
                <Icon name={busy === 'delete' ? 'spinner' : 'trash'} />
                Delete
              </Button>
            )}
            <div className="beez-scheduler__dialog-actions">
              <Button busy={!!busy} onClick={onClose}>
                <Icon name="close" />
                Cancel
              </Button>
              {(series ? onSeriesSave : onSave) && (
                <Button type="submit" variant="primary" busy={!!busy}>
                  <Icon name={busy === 'save' ? 'spinner' : 'check'} />
                  Save
                </Button>
              )}
            </div>
          </footer>
        </form>
      </Dialog>
      {series && (changing || confirming) && (
        <SeriesDialog series={series} event={event} changed={changing ?? undefined}
          onClose={() => {
            setChanging(null);
            setConfirming(false);
          }}
          onConfirm={scope => {
            setChanging(null);
            setConfirming(false);
            void (changing ? ask('save', () => onSeriesSave!(changing, scope)) : ask('delete', () => onSeriesDelete!(scope)));
          }} />
      )}
      {!series && confirming && onDelete && (
        <DeleteDialog event={event} onClose={() => setConfirming(false)} onConfirm={() => {
          setConfirming(false);
          void ask('delete', () => onDelete(event));
        }} />
      )}
    </>
  );
}

/** An event that the app has locked: people can read it, and nothing else. */
export function LockedDialog({ event, series, onClose }: { event: SchedulerEvent; series?: SchedulerEvent; onClose: () => void }) {
  return (
    <Dialog title="Event" width="450px" onClose={onClose}>
      <div className="beez-scheduler__dialog-content">
        <div className="beez-scheduler__summary">
          <h3>{event.title}</h3>
          <div><Icon name="clock" /> {eventPlaceLabel(event)}</div>
          {series?.repeat && <div><Icon name="repeat" /> {repeatSentence(series)}</div>}
          {event.description && <div><Icon name="edit" /> {event.description}</div>}
        </div>
        <p className="beez-scheduler__note">This event is locked. It can not be changed here.</p>
      </div>
      <footer className="beez-scheduler__dialog-footer">
        <div className="beez-scheduler__dialog-actions">
          <Button data-autofocus onClick={onClose}>Close</Button>
        </div>
      </footer>
    </Dialog>
  );
}

function DeleteDialog({ event, onConfirm, onClose }: { event: SchedulerEvent; onConfirm: () => void; onClose: () => void }) {
  const time = (date: Date) => formatSlotTime(minutesOfDay(date));
  const description = event.description ?? '';
  return (
    <Dialog title="Delete Event" width="450px" onClose={onClose}>
      <div className="beez-scheduler__dialog-content">
        <div className="beez-scheduler__summary">
          <h3><Icon name="trash" /> Delete Event: {event.title}</h3>
          <div><Icon name="calendar" /> {formatLongDate(event.start)}</div>
          <div><Icon name="clock" /> {event.allDay ? 'All Day' : `${time(event.start)} - ${time(event.end)}`}</div>
          {description && <div><Icon name="edit" /> {description.length > 50 ? `${description.slice(0, 50).trim()}...` : description}</div>}
        </div>
        <div className="beez-scheduler__warning">
          <strong><Icon name="warning" /> This action cannot be undone</strong>
          <p>Are you sure you want to delete this event?</p>
        </div>
      </div>
      <footer className="beez-scheduler__dialog-footer">
        <div className="beez-scheduler__dialog-actions">
          {/* Cancel gets the focus: the safe choice for an action that cannot be undone. */}
          <Button data-autofocus onClick={onClose}>
            <Icon name="close" />
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            <Icon name="trash" />
            Yes, Delete Event
          </Button>
        </div>
      </footer>
    </Dialog>
  );
}

/** The theme's event colours as `#rrggbb`, which is all that a colour input takes. */
function useThemeColours(ref: { current: HTMLElement | null }): { background: string; text: string } {
  const [colours, setColours] = useState({ background: '#000000', text: '#000000' }); // theme-check: allow (until the theme is read)
  useLayoutEffect(() => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const probe = document.createElement('span');
    ref.current?.append(probe);
    const resolve = (name: string): string => {
      probe.style.color = `var(--beez-scheduler-event-${name})`;
      if (!canvas) {
        return '#000000'; // theme-check: allow (no canvas)
      }
      // One pixel turns any colour syntax into red, green and blue.
      canvas.fillStyle = getComputedStyle(probe).color;
      canvas.fillRect(0, 0, 1, 1);
      return `#${Array.from(canvas.getImageData(0, 0, 1, 1).data.slice(0, 3), part => part.toString(16).padStart(2, '0')).join('')}`;
    };
    setColours({ background: resolve('background'), text: resolve('text') });
    probe.remove();
  }, []);
  return colours;
}
