import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { SchedulerEvent } from '../../models/event.model';
import { installSchedulerTheme } from '../../theme/scheduler-theme';
import { BeezButtonComponent, BeezDialogComponent, BeezIconComponent } from '../../ui';

@Component({
  selector: 'lib-confirmation-dialog',
  standalone: true,
  imports: [BeezDialogComponent, BeezButtonComponent, BeezIconComponent],
  template: `
    <beez-dialog [visible]="visible" [header]="title" width="450px" (closed)="onCancel()">
      <div class="confirmation-content">
        @if (eventData) {
          <div class="event-info-card">
            <div class="event-header">
              <beez-icon name="trash" class="event-header__icon" />
              <h3>Delete Event: {{ eventData.title }}</h3>
            </div>
            <div class="event-details">
              <div class="detail-row">
                <beez-icon name="calendar" />
                <span>{{ formatDate(eventData.start) }}</span>
              </div>
              <div class="detail-row">
                <beez-icon name="clock" />
                <span>{{ formatTime(eventData) }}</span>
              </div>
              @if (eventData.description) {
                <div class="detail-row">
                  <beez-icon name="edit" />
                  <span [title]="eventData.description">{{ formatDescription(eventData.description) }}</span>
                </div>
              }
            </div>
          </div>
        }

        <div class="warning-section">
          <div class="warning-header">
            <beez-icon name="warning" />
            <strong>This action cannot be undone</strong>
          </div>
          <p>{{ message }}</p>
        </div>
      </div>

      <div beezDialogFooter class="dialog-footer">
        <!-- Cancel gets the focus: the safe choice for an action that cannot be undone -->
        <button beezButton variant="outlined" (click)="onCancel()" autofocus>
          <beez-icon name="close" />
          Cancel
        </button>
        <button beezButton variant="danger" (click)="onConfirm()">
          <beez-icon name="trash" />
          Yes, Delete Event
        </button>
      </div>
    </beez-dialog>
    `,
  styles: [`
    .confirmation-content {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .event-info-card {
      padding: 1.25rem;
      border-left: 4px solid var(--beez-scheduler-primary);
      border-radius: 8px;
      background: var(--beez-scheduler-surface-muted);
    }

    .event-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }

    .event-header__icon {
      color: var(--beez-scheduler-error);
      font-size: 1.25rem;
    }

    .event-header h3 {
      margin: 0;
      color: var(--beez-scheduler-primary);
      font-size: 1.1rem;
      font-weight: 600;
    }

    .event-details {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .detail-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      color: var(--beez-scheduler-text);
      font-size: 0.9rem;
    }

    .detail-row beez-icon {
      color: var(--beez-scheduler-text-muted);
    }

    .detail-row span {
      line-height: 1.4;
      word-break: break-word;
    }

    .detail-row span[title] {
      cursor: help;
      border-bottom: 1px dotted var(--beez-scheduler-text-muted);
    }

    .warning-section {
      padding: 1rem;
      border: 1px solid var(--beez-scheduler-warning-border);
      border-radius: 6px;
      background: var(--beez-scheduler-warning-soft);
    }

    .warning-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.5rem;
      color: var(--beez-scheduler-text);
    }

    .warning-header beez-icon {
      color: var(--beez-scheduler-warning);
      font-size: 1.1rem;
    }

    .warning-section p {
      margin: 0;
      color: var(--beez-scheduler-text);
      font-size: 0.9rem;
    }

    .dialog-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
    }

    @media (max-width: 768px) {
      .dialog-footer {
        flex-direction: column-reverse;
        gap: 0.5rem;
      }

      .dialog-footer button {
        width: 100%;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConfirmationDialogComponent {
  /** Adds the theme variables to the page once (decisions 17 and 19). */
  private readonly themeInstalled = installSchedulerTheme();

  @Input() visible: boolean = false;
  @Input() title: string = 'Confirm Action';
  @Input() message: string = 'Are you sure you want to proceed?';
  @Input() eventData: SchedulerEvent | null = null;

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  onConfirm(): void {
    this.confirm.emit();
  }

  onCancel(): void {
    this.cancel.emit();
  }

  formatDescription(description: string): string {
    if (!description) return '';
    
    const maxLength = 50;
    if (description.length <= maxLength) {
      return description;
    }
    
    return description.substring(0, maxLength).trim() + '...';
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(date));
  }

  formatTime(event: SchedulerEvent): string {
    if (event.allDay) {
      return 'All Day';
    }
    
    const timeFormatter = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    
    const startTime = timeFormatter.format(new Date(event.start));
    const endTime = timeFormatter.format(new Date(event.end));
    
    return `${startTime} - ${endTime}`;
  }
}
