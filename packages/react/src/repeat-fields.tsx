'use client';

import {
  REPEAT_CHOICES, repeatDayChoices, repeatDays, repeatUnitLabel, toggleRepeatDay, type RepeatDraft, type RepeatField, type RepeatIssue, type WeekStart,
} from '@beez365/scheduler-core';
import type { InputHTMLAttributes } from 'react';

export interface RepeatFieldsProps {
  draft: RepeatDraft;
  /** The start in the dialog, or `null` while it is not filled in. */
  start: Date | null;
  weekStart: WeekStart;
  issues: readonly RepeatIssue[];
  /** The element with the messages. */
  errorsId: string;
  /** The rule in words, or empty. */
  sentence: string;
  onChange: (draft: RepeatDraft) => void;
}

/** The "Repeat" part of the event dialog. */
export function RepeatFields({ draft, start, weekStart, issues, errorsId, sentence, onChange }: RepeatFieldsProps) {
  const change = (changes: Partial<RepeatDraft>) => onChange({ ...draft, ...changes });
  const isWrong = (name: RepeatField) => issues.some(issue => issue.field === name);
  const field = (name: RepeatField): InputHTMLAttributes<HTMLElement> =>
    ({ 'aria-invalid': isWrong(name), 'aria-describedby': isWrong(name) ? errorsId : undefined });
  const chosen = repeatDays(draft, start);

  const end = (ends: RepeatDraft['ends'], label: string) => (
    <label className="beez-scheduler__repeat-end">
      <input type="radio" name="ends" checked={draft.ends === ends} onChange={() => change({ ends })} /> {label}
    </label>
  );

  return (
    <div className="beez-scheduler__section">
      <label className="beez-scheduler__field">
        Repeat
        <select className="beez-scheduler__input" name="repeat" value={draft.unit}
          onChange={select => change({ unit: select.target.value as RepeatDraft['unit'] })}>
          {REPEAT_CHOICES.map(({ unit, label }) => <option key={unit} value={unit}>{label}</option>)}
        </select>
      </label>
      {draft.unit !== 'never' && (
        <>
          <label className="beez-scheduler__repeat-row">
            Every
            <input className="beez-scheduler__input beez-scheduler__input--number" type="number" name="every" min={1} max={999} value={draft.every}
              {...field('every')} onChange={input => change({ every: input.target.value })} />
            {repeatUnitLabel(draft.unit, draft.every)}
          </label>
          {draft.unit === 'week' && (
            <div className="beez-scheduler__repeat-days" role="group" aria-label="Days of the week" aria-describedby={isWrong('days') ? errorsId : undefined}>
              {repeatDayChoices(weekStart).map(({ day, short, long }) => (
                <button key={day} type="button" name="day" aria-label={long} aria-pressed={chosen.includes(day)} onClick={() => onChange(toggleRepeatDay(draft, start, day))}>
                  {short}
                </button>
              ))}
            </div>
          )}
          <fieldset className="beez-scheduler__repeat-ends">
            <legend>Ends</legend>
            {end('never', 'Never')}
            <div className="beez-scheduler__repeat-row">
              {end('until', 'On')}
              <input className="beez-scheduler__input" type="date" name="until" aria-label="Last day" value={draft.until}
                {...field('until')} onChange={input => change({ until: input.target.value, ends: 'until' })} />
            </div>
            <div className="beez-scheduler__repeat-row">
              {end('count', 'After')}
              <input className="beez-scheduler__input beez-scheduler__input--number" type="number" name="count" min={1} max={999} aria-label="Number of times"
                value={draft.count} {...field('count')} onChange={input => change({ count: input.target.value, ends: 'count' })} />
              <span aria-hidden="true">{Number(draft.count) === 1 ? 'time' : 'times'}</span>
            </div>
          </fieldset>
        </>
      )}
      {/* Always there, so a screen reader reads every change of the rule. */}
      <p className={sentence ? 'beez-scheduler__repeat-sentence' : 'beez-scheduler__visually-hidden'} role="status">{sentence}</p>
    </div>
  );
}
