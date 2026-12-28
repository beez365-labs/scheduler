import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { BeezButtonComponent } from './button.component';
import { BeezIconComponent, BeezIconName } from './icon.component';
import { SchedulerToastService, ToastSeverity } from './toast.service';

const ICON: Record<ToastSeverity, BeezIconName> = {
  success: 'check-circle',
  info: 'info',
  warn: 'warning',
  error: 'error-circle',
};

/**
 * The scheduler's toast region. The scheduler includes it, so apps add nothing.
 * It is visual only: the announcer reads each message to screen readers.
 */
@Component({
  selector: 'beez-scheduler-toasts',
  standalone: true,
  imports: [BeezButtonComponent, BeezIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'beez-toasts' },
  template: `
    @if (service.showBuiltIn()) {
      @for (toast of service.toasts(); track toast.id) {
        <div class="beez-toast" [class]="'beez-toast beez-toast--' + toast.severity"
          (mouseenter)="service.hold(toast.id)" (mouseleave)="service.release(toast.id)"
          (focusin)="service.hold(toast.id)" (focusout)="service.release(toast.id)">
          <beez-icon class="beez-toast__icon" [name]="icon[toast.severity]" />
          <div class="beez-toast__text">
            <div class="beez-toast__summary">{{ toast.summary }}</div>
            @if (toast.detail) {
              <div class="beez-toast__detail">{{ toast.detail }}</div>
            }
          </div>
          @if (toast.action; as action) {
            <button beezButton size="small" (click)="service.dismiss(toast.id); action.action()">{{ action.label }}</button>
          }
          <button type="button" class="beez-toast__close" (click)="service.dismiss(toast.id)" aria-label="Dismiss message">
            <beez-icon name="close" />
          </button>
        </div>
      }
    }
  `,
  styles: [`
    .beez-toasts {
      position: fixed;
      top: 1rem;
      right: 1rem;
      z-index: 1100;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      width: min(24rem, calc(100vw - 2rem));
      pointer-events: none;
    }
    .beez-toast {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.875rem 1rem;
      border: 1px solid var(--beez-scheduler-border);
      border-left-width: 4px;
      border-radius: 8px;
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-text);
      box-shadow: 0 6px 20px color-mix(in srgb, var(--beez-scheduler-shadow-color) 18%, transparent);
      pointer-events: auto;
    }
    .beez-toast--error { border-left-color: var(--beez-scheduler-error); background: var(--beez-scheduler-error-soft); }
    .beez-toast--error .beez-toast__icon, .beez-toast--error .beez-toast__summary { color: var(--beez-scheduler-error); }
    .beez-toast--warn { border-left-color: var(--beez-scheduler-warning); background: var(--beez-scheduler-warning-soft); }
    .beez-toast--success { border-left-color: var(--beez-scheduler-success); background: var(--beez-scheduler-success-soft); }
    .beez-toast--info { border-left-color: var(--beez-scheduler-info); }
    .beez-toast__icon { font-size: 1.25rem; margin-top: 0.0625rem; }
    .beez-toast__text { flex: 1; min-width: 0; }
    .beez-toast__summary { font-weight: 600; font-size: 0.9375rem; }
    .beez-toast__detail { margin-top: 0.25rem; font-size: 0.875rem; }
    .beez-toast__close {
      display: inline-flex;
      padding: 0.25rem;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--beez-scheduler-text-muted);
      cursor: pointer;
    }
    .beez-toast__close:hover { color: var(--beez-scheduler-text); }
    .beez-toast__close:focus-visible { outline: 2px solid var(--beez-scheduler-focus-ring); outline-offset: 2px; }
  `],
})
export class SchedulerToastsComponent {
  protected readonly service = inject(SchedulerToastService);
  protected readonly icon = ICON;
}
