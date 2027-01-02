import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { SeriesScope, eventPlaceLabel, seriesScopes } from '@beez365/scheduler-core';
import { SchedulerEvent } from '../../models/event.model';
import { BeezButtonComponent, BeezDialogComponent, BeezIconComponent } from '../../ui';

/** Asks what is changed or deleted: only this event of a series, this one and all after it, or all of them. */
@Component({
  selector: 'app-series-dialog',
  standalone: true,
  imports: [BeezDialogComponent, BeezButtonComponent, BeezIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <beez-dialog [visible]="visible" [header]="changed ? 'Change Event' : 'Delete Event'" width="450px" (closed)="cancel.emit()">
      @if (visible && event) {
        <div class="summary">
          <h3><beez-icon name="repeat" /> {{ event.title }}</h3>
          <div><beez-icon name="clock" /> {{ place }}</div>
        </div>
        <fieldset>
          <legend>This event repeats. What do you want to {{ changed ? 'change' : 'delete' }}?</legend>
          @for (choice of choices; track choice.scope) {
            <label>
              <input type="radio" name="seriesScope" [value]="choice.scope" [checked]="choice.scope === scope" [attr.autofocus]="$first ? '' : null"
                (change)="scope = choice.scope" />
              {{ choice.label }}
            </label>
          }
        </fieldset>
        @if (!changed) {
          <p class="warning"><beez-icon name="warning" /> <strong>This action cannot be undone</strong></p>
        }
      }
      <div beezDialogFooter class="actions">
        <button beezButton variant="outlined" (click)="cancel.emit()">
          <beez-icon name="close" />
          Cancel
        </button>
        <button beezButton [variant]="changed ? 'primary' : 'danger'" (click)="confirm.emit(scope)">
          <beez-icon [name]="changed ? 'check' : 'trash'" />
          {{ changed ? 'Save' : 'Delete' }}
        </button>
      </div>
    </beez-dialog>
  `,
  styles: [`
    .summary {
      padding: 1rem;
      border-left: 4px solid var(--beez-scheduler-primary);
      border-radius: 6px;
      background: var(--beez-scheduler-surface-muted);
      color: var(--beez-scheduler-text);
      font-size: 0.875rem;
    }

    h3 {
      margin: 0 0 0.5rem;
      font-size: 1rem;
    }

    beez-icon {
      vertical-align: -0.125em;
    }

    fieldset {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      min-width: 0;
      margin: 1.25rem 0 0;
      padding: 0;
      border: none;
      color: var(--beez-scheduler-text);
      font-size: 0.875rem;
    }

    legend {
      margin-bottom: 0.5rem;
      padding: 0;
      font-weight: 600;
    }

    label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      min-height: 2rem;
    }

    .warning beez-icon {
      margin-right: 0.375rem;
    }

    .warning {
      margin: 1rem 0 0;
      padding: 0.75rem 1rem;
      border: 1px solid var(--beez-scheduler-warning-border);
      border-radius: 6px;
      background: var(--beez-scheduler-warning-soft);
      color: var(--beez-scheduler-text);
      font-size: 0.875rem;
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
    }
  `],
})
export class SeriesDialogComponent implements OnChanges {
  @Input() visible = false;
  @Input() series: SchedulerEvent | null = null;
  /** The event that was opened. */
  @Input() event: SchedulerEvent | null = null;
  /** The event as the user changed it. Without it, the event is deleted. */
  @Input() changed: SchedulerEvent | null = null;
  @Output() confirm = new EventEmitter<SeriesScope>();
  @Output() cancel = new EventEmitter<void>();

  choices: ReturnType<typeof seriesScopes> = [];
  scope: SeriesScope = 'one';

  ngOnChanges(): void {
    if (this.visible && this.series?.repeat && this.event?.occurrence) {
      this.choices = seriesScopes(this.series, this.event.occurrence, this.changed ?? undefined);
      this.scope = this.choices[0].scope;
    }
  }

  get place(): string {
    return this.event ? eventPlaceLabel(this.event) : '';
  }
}
