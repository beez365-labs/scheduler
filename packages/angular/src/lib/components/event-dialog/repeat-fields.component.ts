import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import {
  REPEAT_CHOICES, RepeatDraft, RepeatField, RepeatIssue, repeatDayChoices, repeatDays, repeatUnitLabel, toggleRepeatDay
} from '@beez365/scheduler-core';

/** The "Repeat" part of the event dialog. */
@Component({
  selector: 'app-repeat-fields',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="choice">
      Repeat
      <select id="repeat" class="input" (change)="change({ unit: $any($event.target).value })">
        @for (choice of choices; track choice.unit) {
          <option [value]="choice.unit" [selected]="choice.unit === draft.unit">{{ choice.label }}</option>
        }
      </select>
    </label>
    @if (draft.unit !== 'never') {
      <label class="row">
        Every
        <input id="repeatEvery" class="input number" type="number" min="1" max="999" [value]="draft.every"
          [attr.aria-invalid]="isWrong('every')" [attr.aria-describedby]="isWrong('every') ? errorsId : null"
          (input)="change({ every: $any($event.target).value })" />
        {{ unitLabel }}
      </label>
      @if (draft.unit === 'week') {
        <div class="weekdays" role="group" aria-label="Days of the week" [attr.aria-describedby]="isWrong('days') ? errorsId : null">
          @for (choice of dayChoices; track choice.day) {
            <button type="button" class="weekday" [attr.aria-label]="choice.long" [attr.aria-pressed]="isChosen(choice.day)" (click)="toggle(choice.day)">
              {{ choice.short }}
            </button>
          }
        </div>
      }
      <fieldset>
        <legend>Ends</legend>
        <label class="end"><input type="radio" name="repeatEnds" [checked]="draft.ends === 'never'" (change)="change({ ends: 'never' })" /> Never</label>
        <div class="row">
          <label class="end"><input type="radio" name="repeatEnds" [checked]="draft.ends === 'until'" (change)="change({ ends: 'until' })" /> On</label>
          <input id="repeatUntil" class="input" type="date" aria-label="Last day" [value]="draft.until"
            [attr.aria-invalid]="isWrong('until')" [attr.aria-describedby]="isWrong('until') ? errorsId : null"
            (input)="change({ until: $any($event.target).value, ends: 'until' })" />
        </div>
        <div class="row">
          <label class="end"><input type="radio" name="repeatEnds" [checked]="draft.ends === 'count'" (change)="change({ ends: 'count' })" /> After</label>
          <input id="repeatCount" class="input number" type="number" min="1" max="999" aria-label="Number of times" [value]="draft.count"
            [attr.aria-invalid]="isWrong('count')" [attr.aria-describedby]="isWrong('count') ? errorsId : null"
            (input)="change({ count: $any($event.target).value, ends: 'count' })" />
          <span aria-hidden="true">{{ draft.count === '1' ? 'time' : 'times' }}</span>
        </div>
      </fieldset>
    }
    <!-- Always there, so a screen reader reads every change of the rule. -->
    <p class="sentence" [class.empty]="!sentence" role="status">{{ sentence }}</p>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      color: var(--beez-scheduler-text);
      font-size: 0.875rem;
      font-weight: 600;
    }

    .choice {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .row,
    .end {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .end {
      min-width: 5rem;
      font-weight: 400;
    }

    .input {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      padding: 0.75rem;
      border: 1px solid var(--beez-scheduler-border);
      border-radius: 6px;
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-text);
      font: inherit;
      font-weight: 400;
    }

    .row .input {
      width: auto;
    }

    .row .number {
      width: 5.5rem;
    }

    .input:focus {
      outline: 2px solid var(--beez-scheduler-primary);
      outline-offset: -1px;
    }

    .input[aria-invalid="true"] {
      border-color: var(--beez-scheduler-error);
    }

    .weekdays {
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
    }

    .weekday {
      min-width: 3rem;
      min-height: 2.5rem;
      padding: 0.25rem 0.5rem;
      border: 1px solid var(--beez-scheduler-border);
      border-radius: 6px;
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-text);
      font: inherit;
      font-weight: 400;
      cursor: pointer;
    }

    .weekday[aria-pressed="true"] {
      border-color: var(--beez-scheduler-primary);
      background: var(--beez-scheduler-primary);
      color: var(--beez-scheduler-primary-contrast);
      font-weight: 600;
    }

    .weekday:focus-visible {
      outline: 2px solid var(--beez-scheduler-focus-ring);
      outline-offset: 2px;
    }

    fieldset {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      min-width: 0;
      margin: 0;
      padding: 0;
      border: none;
    }

    legend {
      margin-bottom: 0.5rem;
      padding: 0;
    }

    .sentence {
      margin: 0;
      padding: 0.625rem 0.75rem;
      border-left: 3px solid var(--beez-scheduler-primary);
      background: var(--beez-scheduler-surface);
      font-weight: 400;
    }

    .sentence.empty {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      overflow: hidden;
      clip-path: inset(50%);
    }
  `],
})
export class RepeatFieldsComponent {
  @Input({ required: true }) draft!: RepeatDraft;
  /** The start in the dialog. */
  @Input() start: Date | null = null;
  @Input() weekStart: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0;
  @Input() issues: readonly RepeatIssue[] = [];
  /** The element with the messages. */
  @Input() errorsId = '';
  /** The rule in words, or empty. */
  @Input() sentence = '';
  @Output() draftChange = new EventEmitter<RepeatDraft>();

  readonly choices = REPEAT_CHOICES;

  get dayChoices() {
    return repeatDayChoices(this.weekStart);
  }

  get unitLabel(): string {
    return this.draft.unit === 'never' ? '' : repeatUnitLabel(this.draft.unit, this.draft.every);
  }

  isChosen(day: number): boolean {
    return repeatDays(this.draft, this.start).includes(day);
  }

  isWrong(field: RepeatField): boolean {
    return this.issues.some(issue => issue.field === field);
  }

  toggle(day: number): void {
    this.draftChange.emit(toggleRepeatDay(this.draft, this.start, day));
  }

  change(changes: Partial<RepeatDraft>): void {
    this.draftChange.emit({ ...this.draft, ...changes });
  }
}
