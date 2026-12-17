import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SchedulerError } from '../../models/error.model';
import { errorTitle } from '@beez365/scheduler-core';
import { BeezIconComponent } from '../../ui';
import { installSchedulerTheme } from '../../theme/scheduler-theme';

/**
 * Component for displaying user-friendly error messages
 * Integrates with the ErrorHandlerService to show contextual error information
 */
@Component({
  selector: 'beez-scheduler-error-display',
  standalone: true,
  imports: [CommonModule, BeezIconComponent],
  template: `
    @if (error) {
      <div
        class="error-container"
        [class]="'error-' + error.severity"
        role="alert"
        [attr.aria-live]="error.severity === 'critical' ? 'assertive' : 'polite'"
        >
        <div class="error-header">
          <beez-icon class="error-icon" name="error-circle" />
          <span class="error-title">{{ getErrorTitle() }}</span>
          @if (dismissible) {
            <button
              class="error-dismiss"
              (click)="onDismiss()"
              aria-label="Dismiss error"
              type="button"
              >
              ×
            </button>
          }
        </div>
        <div class="error-message">
          {{ error.message }}
        </div>
        @if (showActions) {
          <div class="error-actions">
            @if (error.recoverable && showRetry) {
              <button
                class="error-action-button retry-button"
                (click)="onRetry()"
                type="button"
                >
                Try Again
              </button>
            }
            @if (showDetails) {
              <button
                class="error-action-button details-button"
                (click)="toggleDetails()"
                type="button"
                >
                {{ showingDetails ? 'Hide Details' : 'Show Details' }}
              </button>
            }
          </div>
        }
        @if (showingDetails) {
          <div class="error-details">
            <div class="error-detail-item">
              <strong>Error ID:</strong> {{ error.errorId }}
            </div>
            <div class="error-detail-item">
              <strong>Time:</strong> {{ error.timestamp | date:'medium' }}
            </div>
            @if (error.context?.component) {
              <div class="error-detail-item">
                <strong>Component:</strong> {{ error.context?.component }}
              </div>
            }
            @if (error.context?.action) {
              <div class="error-detail-item">
                <strong>Action:</strong> {{ error.context?.action }}
              </div>
            }
          </div>
        }
      </div>
    }
    `,
  styles: [`
    /* Every error is shown in the error colour, whatever its severity (decision 17). */
    .error-container {
      background-color: var(--beez-scheduler-error-soft);
      border: 1px solid var(--beez-scheduler-error-border);
      border-left: 4px solid var(--beez-scheduler-error);
      color: var(--beez-scheduler-text);
      border-radius: 6px;
      padding: 12px 16px;
      margin: 8px 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.4;
    }

    .error-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .error-icon {
      color: var(--beez-scheduler-error);
      font-size: 18px;
      flex-shrink: 0;
    }

    .error-title {
      color: var(--beez-scheduler-error);
      font-weight: 600;
      flex-grow: 1;
    }

    .error-dismiss {
      background: none;
      border: none;
      font-size: 20px;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      color: inherit;
      opacity: 0.7;
      transition: opacity 0.2s;
    }

    .error-dismiss:hover {
      opacity: 1;
    }

    .error-message {
      margin-bottom: 12px;
    }

    .error-actions {
      display: flex;
      gap: 8px;
      margin-bottom: 8px;
    }

    .error-action-button {
      padding: 6px 12px;
      border: 1px solid currentColor;
      background: transparent;
      color: inherit;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 500;
      transition: background-color 0.2s;
    }

    .error-action-button:hover {
      background-color: color-mix(in srgb, var(--beez-scheduler-shadow-color) 10%, transparent);
    }

    .error-critical .error-action-button:hover {
      background-color: color-mix(in srgb, var(--beez-scheduler-surface) 10%, transparent);
    }

    .error-details {
      border-top: 1px solid color-mix(in srgb, var(--beez-scheduler-shadow-color) 10%, transparent);
      padding-top: 8px;
      font-size: 12px;
      opacity: 0.8;
    }

    .error-critical .error-details {
      border-top-color: color-mix(in srgb, var(--beez-scheduler-surface) 20%, transparent);
    }

    .error-detail-item {
      margin-bottom: 4px;
    }

    .error-detail-item strong {
      margin-right: 8px;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErrorDisplayComponent {
  /** Adds the theme variables to the page once (decisions 17 and 19). */
  private readonly themeInstalled = installSchedulerTheme();

  @Input() error: SchedulerError | null = null;
  @Input() dismissible: boolean = true;
  @Input() showActions: boolean = true;
  @Input() showRetry: boolean = true;
  @Input() showDetails: boolean = false;

  @Output() dismiss = new EventEmitter<void>();
  @Output() retry = new EventEmitter<SchedulerError>();

  showingDetails = false;



  getErrorTitle(): string {
    return this.error ? errorTitle(this.error.type) : '';
  }



  onDismiss(): void {
    this.dismiss.emit();
  }

  onRetry(): void {
    if (this.error) {
      this.retry.emit(this.error);
    }
  }

  toggleDetails(): void {
    this.showingDetails = !this.showingDetails;
  }
}
