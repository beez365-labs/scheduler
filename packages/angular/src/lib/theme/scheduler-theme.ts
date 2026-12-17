import { CSP_NONCE, DOCUMENT, inject } from '@angular/core';
import { THEME_STYLE_ID, themeCss } from '@beez365/scheduler-core';

/**
 * Adds the scheduler's theme variables to the page, once (decisions 17 and 19). Call it from an
 * injection context, such as a component's field initialiser.
 *
 * The rules have no specificity, so any variable the app sets wins. Apps with a
 * strict Content Security Policy get Angular's `CSP_NONCE` on the style element.
 */
export function installSchedulerTheme(): void {
  const document = inject(DOCUMENT);
  if (!document?.head || document.getElementById(THEME_STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = THEME_STYLE_ID;
  const nonce = inject(CSP_NONCE, { optional: true });
  if (nonce) {
    style.setAttribute('nonce', nonce);
  }
  style.textContent = themeCss();
  // First in <head>, so the app's own stylesheets come after it.
  document.head.insertBefore(style, document.head.firstChild);
}
