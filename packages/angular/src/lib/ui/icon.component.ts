import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * The scheduler's icons, as inline SVG: no icon font for apps to install
 * (decision 18). Drawn for the scheduler on a 24 by 24 grid, stroked in
 * `currentColor`, so they take the colour of the text around them.
 */
const ICONS = {
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  'chevron-left': '<path d="M15 5l-7 7 7 7"/>',
  'chevron-right': '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  edit: '<path d="M14.5 5.5l4 4L9 19H5v-4z"/><path d="M12.5 7.5l4 4"/>',
  warning: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  'error-circle': '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
  'check-circle': '<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.3l2.6 2.6 5-5.2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.3"/>',
  repeat: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.5M20 4.5v5h-5"/>',
  spinner: '<path d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5"/>',
} as const;

export type BeezIconName = keyof typeof ICONS;

@Component({
  selector: 'beez-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'beez-icon',
    '[class.beez-icon--spin]': 'name() === "spinner"',
    'aria-hidden': 'true',
  },
  template: `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false" [innerHTML]="paths()"></svg>`,
  styles: [`
    :host { display: inline-flex; line-height: 0; flex-shrink: 0; }
    :host(.beez-icon--spin) svg { animation: beez-icon-spin 0.8s linear infinite; }
    @keyframes beez-icon-spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { :host(.beez-icon--spin) svg { animation-duration: 2.4s; } }
  `],
})
export class BeezIconComponent {
  /** Which icon to show. Icons are decorative: give the button or link its own label. */
  readonly name = input.required<BeezIconName>();
  private readonly sanitizer = inject(DomSanitizer);
  // The shapes are fixed constants of this file, never user input, so they are safe to trust.
  protected readonly paths = computed(() => this.sanitizer.bypassSecurityTrustHtml(ICONS[this.name()]));
}
