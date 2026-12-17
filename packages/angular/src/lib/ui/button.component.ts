import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';

export type BeezButtonVariant = 'primary' | 'secondary' | 'outlined' | 'text' | 'danger';

/**
 * The scheduler's button (decision 18): a native `<button>`, so it keeps every
 * browser behaviour (focus, Enter and Space, form submit, disabled), styled with
 * the theme variables. Usage: `<button beezButton variant="outlined">Today</button>`.
 */
@Component({
  selector: 'button[beezButton]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'beez-btn',
    '[class.beez-btn--primary]': 'variant() === "primary"',
    '[class.beez-btn--secondary]': 'variant() === "secondary"',
    '[class.beez-btn--outlined]': 'variant() === "outlined"',
    '[class.beez-btn--text]': 'variant() === "text"',
    '[class.beez-btn--danger]': 'variant() === "danger"',
    '[class.beez-btn--small]': 'size() === "small"',
    '[class.beez-btn--icon-only]': 'iconOnly()',
    '[attr.type]': 'type()',
  },
  template: `<ng-content />`,
  styles: [`
    .beez-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 2.25rem;
      padding: 0.5rem 0.875rem;
      border: 1px solid transparent;
      border-radius: 6px;
      font: inherit;
      font-size: 0.875rem;
      font-weight: 500;
      line-height: 1.2;
      cursor: pointer;
      user-select: none;
      transition: background-color 0.15s, border-color 0.15s, color 0.15s;
    }
    .beez-btn:focus-visible {
      outline: 2px solid var(--beez-scheduler-focus-ring);
      outline-offset: 2px;
    }
    .beez-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .beez-btn--small { min-height: 2rem; padding: 0.375rem 0.75rem; font-size: 0.8125rem; }
    .beez-btn--icon-only { padding: 0.5rem; aspect-ratio: 1; }

    .beez-btn--primary {
      background: var(--beez-scheduler-primary);
      border-color: var(--beez-scheduler-primary);
      color: var(--beez-scheduler-primary-contrast);
    }
    .beez-btn--primary:hover:not(:disabled) {
      background: var(--beez-scheduler-primary-hover);
      border-color: var(--beez-scheduler-primary-hover);
    }
    .beez-btn--secondary {
      background: var(--beez-scheduler-surface-muted);
      border-color: var(--beez-scheduler-border);
      color: var(--beez-scheduler-text);
    }
    .beez-btn--secondary:hover:not(:disabled) { background: var(--beez-scheduler-border); }
    .beez-btn--outlined {
      background: var(--beez-scheduler-surface);
      border-color: var(--beez-scheduler-border);
      color: var(--beez-scheduler-text);
    }
    .beez-btn--outlined:hover:not(:disabled) { background: var(--beez-scheduler-surface-muted); }
    .beez-btn--text {
      background: transparent;
      color: var(--beez-scheduler-primary);
    }
    .beez-btn--text:hover:not(:disabled) { background: var(--beez-scheduler-primary-soft); }
    .beez-btn--danger {
      background: var(--beez-scheduler-error);
      border-color: var(--beez-scheduler-error);
      color: var(--beez-scheduler-error-contrast);
    }
    .beez-btn--danger:hover:not(:disabled) {
      background: color-mix(in srgb, var(--beez-scheduler-error) 85%, var(--beez-scheduler-text));
    }
  `],
})
export class BeezButtonComponent {
  readonly variant = input<BeezButtonVariant>('outlined');
  readonly size = input<'normal' | 'small'>('normal');
  /** A square button with only an icon. Give it an `aria-label`. */
  readonly iconOnly = input(false);
  /** Defaults to `button`, so it never submits a form by accident. */
  readonly type = input<'button' | 'submit' | 'reset'>('button');
}
