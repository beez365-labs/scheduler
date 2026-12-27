import { THEME_STYLE_ID, themeCss } from '@beez365/scheduler-core';

/**
 * The BEEZ theme variables, once on the page however many schedulers there are:
 * React puts a style with `href` and `precedence` in the head and keeps one of each.
 *
 * It is not in styles.css, because build tools rewrite `light-dark()` in CSS files for
 * older browsers. The colours then disappear, unless the app sets `color-scheme` in CSS
 * that goes through the same tool. The Angular version adds its theme at run time too.
 */
export function Theme({ nonce }: { nonce?: string }) {
  return <style href={THEME_STYLE_ID} precedence="beez-scheduler" nonce={nonce}>{themeCss()}</style>;
}
