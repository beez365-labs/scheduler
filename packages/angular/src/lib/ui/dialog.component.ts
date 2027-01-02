import {
  AfterViewInit, ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, OnDestroy, ViewEncapsulation,
  effect, inject, input, model, output, viewChild,
} from '@angular/core';
import { BeezIconComponent } from './icon.component';

let nextId = 0;

/**
 * The scheduler's modal dialog (decision 18), on the browser's native `<dialog>`:
 * it opens in the top layer, makes the rest of the page inert, closes on Escape,
 * and returns focus to the element that opened it.
 *
 * Usage:
 * ```html
 * <beez-dialog [(visible)]="open" header="Edit Event">
 *   …content…
 *   <div beezDialogFooter>…buttons…</div>
 * </beez-dialog>
 * ```
 */
@Component({
  selector: 'beez-dialog',
  standalone: true,
  imports: [BeezIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <dialog #dialog class="beez-dialog" [attr.aria-labelledby]="titleId" [attr.aria-describedby]="describedBy() || null"
      [style.width]="width()" (cancel)="onCancel($event)" (close)="onNativeClose()">
      <header class="beez-dialog__header">
        <h2 class="beez-dialog__title" [id]="titleId">{{ header() }}</h2>
        @if (closable()) {
          <button type="button" class="beez-dialog__close" (click)="close()" aria-label="Close">
            <beez-icon name="close" />
          </button>
        }
      </header>
      <div class="beez-dialog__content">
        <ng-content />
      </div>
      <footer class="beez-dialog__footer">
        <ng-content select="[beezDialogFooter]" />
      </footer>
    </dialog>
  `,
  styles: [`
    .beez-dialog {
      display: none;
      flex-direction: column;
      max-width: min(90vw, 100%);
      max-height: 90vh;
      padding: 0;
      border: 1px solid var(--beez-scheduler-border);
      border-radius: 10px;
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-text);
      box-shadow: 0 12px 32px color-mix(in srgb, var(--beez-scheduler-shadow-color) 25%, transparent);
      font-family: inherit;
    }
    .beez-dialog[open] { display: flex; }
    .beez-dialog::backdrop { background: var(--beez-scheduler-backdrop); }
    .beez-dialog__header {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--beez-scheduler-border);
    }
    .beez-dialog__title { flex: 1; margin: 0; font-size: 1.125rem; font-weight: 600; }
    .beez-dialog__close {
      display: inline-flex;
      padding: 0.375rem;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--beez-scheduler-text-muted);
      font-size: 1.125rem;
      cursor: pointer;
    }
    .beez-dialog__close:hover { background: var(--beez-scheduler-surface-muted); color: var(--beez-scheduler-text); }
    .beez-dialog__close:focus-visible { outline: 2px solid var(--beez-scheduler-focus-ring); outline-offset: 2px; }
    .beez-dialog__content { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 1.25rem; }
    .beez-dialog__footer:empty { display: none; }
    .beez-dialog__footer {
      flex-shrink: 0;
      padding: 0.875rem 1.25rem;
      border-top: 1px solid var(--beez-scheduler-border);
    }
  `],
})
export class BeezDialogComponent implements AfterViewInit, OnDestroy {
  /** Shows or hides the dialog. Two-way: `[(visible)]`. */
  readonly visible = model(false);
  readonly header = input('');
  readonly width = input('550px');
  readonly closable = input(true);
  /** The id of an element that describes the dialog, such as a list of errors. */
  readonly describedBy = input<string | null>(null);
  /** Emitted after the dialog opens. */
  readonly opened = output<void>();
  /** Emitted when the dialog is closed by the user: Escape or the close button. */
  readonly closed = output<void>();

  readonly titleId = `beez-dialog-title-${nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly document = inject(DOCUMENT);
  private opener: HTMLElement | null = null;
  private viewReady = false;

  constructor() {
    effect(() => {
      const visible = this.visible();
      if (this.viewReady) {
        this.sync(visible);
      }
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.sync(this.visible());
  }

  ngOnDestroy(): void {
    if (this.dialog().nativeElement.open) {
      this.dialog().nativeElement.close();
    }
  }

  close(): void {
    this.visible.set(false);
    this.closed.emit();
  }

  protected onCancel(event: Event): void {
    // Escape: close through our state, so [(visible)] stays in step.
    event.preventDefault();
    if (this.closable()) {
      this.close();
    }
  }

  protected onNativeClose(): void {
    // The event comes late: the dialog can be open again by then.
    if (this.visible() && !this.dialog().nativeElement.open) {
      this.visible.set(false);
    }
  }

  private sync(visible: boolean): void {
    const dialog = this.dialog().nativeElement;
    if (visible && !dialog.open) {
      const active = this.document.activeElement;
      this.opener = active instanceof HTMLElement && active !== this.document.body ? active : null;
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      this.opened.emit();
    } else if (!visible && dialog.open) {
      dialog.close();
      // Return focus to what opened the dialog, if it is still on the page.
      const opener = this.opener;
      this.opener = null;
      if (opener?.isConnected) {
        opener.focus();
      }
    }
  }
}
