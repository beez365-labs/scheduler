import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy, Component, Directive, ElementRef, OnDestroy, ViewEncapsulation, inject, input, signal,
} from '@angular/core';

let nextId = 0;

@Component({
  selector: 'beez-tooltip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { role: 'tooltip', class: 'beez-tooltip', '[id]': 'id' },
  template: `{{ text() }}`,
  styles: [`
    .beez-tooltip {
      display: block;
      max-width: 18rem;
      padding: 0.375rem 0.625rem;
      border-radius: 6px;
      background: var(--beez-scheduler-text);
      color: var(--beez-scheduler-surface);
      font-size: 0.8125rem;
      line-height: 1.3;
      pointer-events: none;
      box-shadow: var(--beez-scheduler-shadow);
    }
  `],
})
export class BeezTooltipComponent {
  readonly text = signal('');
  id = '';
}

/**
 * A small tooltip (decision 18) on the CDK overlay. It shows on hover and on
 * keyboard focus, hides on Escape, and is linked with `aria-describedby`, so
 * screen readers read it after the element's own label.
 * Usage: `<button beezButton [beezTooltip]="'Go to current date'">Today</button>`.
 */
@Directive({
  selector: '[beezTooltip]',
  standalone: true,
  host: {
    '(mouseenter)': 'show()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'show()',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'hide()',
    '[attr.aria-describedby]': 'shown() ? id : null',
  },
})
export class BeezTooltipDirective implements OnDestroy {
  readonly beezTooltip = input('');
  protected readonly id = `beez-tooltip-${nextId++}`;
  protected readonly shown = signal(false);
  private readonly overlay = inject(Overlay);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private overlayRef: OverlayRef | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  show(): void {
    if (!this.beezTooltip() || this.overlayRef) {
      return;
    }
    this.clearTimer();
    this.timer = setTimeout(() => this.open(), 400);
  }

  hide(): void {
    this.clearTimer();
    this.overlayRef?.dispose();
    this.overlayRef = null;
    this.shown.set(false);
  }

  ngOnDestroy(): void {
    this.hide();
  }

  private open(): void {
    this.timer = null;
    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(this.host)
      .withPositions([
        { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 8 },
        { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -8 },
      ]);
    this.overlayRef = this.overlay.create({ positionStrategy, scrollStrategy: this.overlay.scrollStrategies.close() });
    const ref = this.overlayRef.attach(new ComponentPortal(BeezTooltipComponent));
    ref.instance.id = this.id;
    ref.instance.text.set(this.beezTooltip());
    ref.changeDetectorRef.detectChanges();
    this.shown.set(true);
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
