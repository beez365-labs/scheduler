/**
 * The BEEZ theme (decisions 17 and 19). Every colour the scheduler's components
 * use is a `--beez-scheduler-*` CSS variable defined here, with a light and a
 * dark value. The page's standard `color-scheme` picks the mode: `light`,
 * `dark`, or `light dark` to follow the device.
 *
 * The values come from the Aura preset of @primeuix/themes 2.0.3 (MIT,
 * copyright PrimeTek; see THIRD_PARTY_NOTICES.md), with the BEEZ violet as the
 * primary colour.
 *
 * Apps can change any variable; the rules are wrapped in `:where(:root)`,
 * which has no specificity, so the app's own rules always win.
 */

/** A colour with its light-mode and dark-mode values. */
export interface ModeColour {
  light: string;
  dark: string;
}

/** The base colours, by mode. Every text and background pair is checked for WCAG AA contrast in the tests. */
export const THEME_PALETTE: Readonly<Record<string, ModeColour>> = {
  // Surfaces and text (Aura: slate in light mode, zinc in dark mode)
  'surface': { light: '#ffffff', dark: '#18181b' },
  'surface-muted': { light: '#f1f5f9', dark: '#27272a' },
  'border': { light: '#e2e8f0', dark: '#3f3f46' },
  'text': { light: '#334155', dark: '#ffffff' },
  'text-muted': { light: '#475569', dark: '#a1a1aa' }, // slate-600: Aura's slate-500 is below AA on surface-muted
  'shadow-color': { light: '#000000', dark: '#000000' },
  'backdrop': { light: 'rgba(0, 0, 0, 0.4)', dark: 'rgba(0, 0, 0, 0.6)' },

  // Primary: the BEEZ violet (Aura's violet palette)
  'primary': { light: '#7c3aed', dark: '#a78bfa' },
  'primary-hover': { light: '#6d28d9', dark: '#c4b5fd' },
  'primary-contrast': { light: '#ffffff', dark: '#18181b' },

  // Messages (Aura's red, amber, green and sky palettes)
  'error': { light: '#b91c1c', dark: '#f87171' }, // red-700: red-600 is below AA on error-soft
  'error-contrast': { light: '#ffffff', dark: '#18181b' },
  'warning': { light: '#d97706', dark: '#fbbf24' },
  'success': { light: '#16a34a', dark: '#4ade80' },
  'info': { light: '#0284c7', dark: '#38bdf8' },
};

/** Colours made from the base ones, so they follow the mode on their own. */
export const THEME_DERIVED: Readonly<Record<string, string>> = {
  'shadow': '0 2px 8px color-mix(in srgb, var(--beez-scheduler-shadow-color) 15%, transparent)',
  'primary-soft': 'color-mix(in srgb, var(--beez-scheduler-primary) 12%, var(--beez-scheduler-surface))',
  'focus-ring': 'var(--beez-scheduler-primary)',

  // Calendar
  'today': 'var(--beez-scheduler-primary-soft)',
  'today-text': 'var(--beez-scheduler-primary)',
  'selected': 'color-mix(in srgb, var(--beez-scheduler-primary) 18%, var(--beez-scheduler-surface))',
  'selected-text': 'var(--beez-scheduler-text)',
  'other-month': 'var(--beez-scheduler-surface-muted)',
  'business-hours': 'color-mix(in srgb, var(--beez-scheduler-primary) 4%, var(--beez-scheduler-surface))',
  'current-time': 'color-mix(in srgb, var(--beez-scheduler-primary) 14%, var(--beez-scheduler-surface))',
  'event-background': 'var(--beez-scheduler-primary)',
  'event-text': 'var(--beez-scheduler-primary-contrast)',

  // Messages: errors are always shown in the error colour, whatever their severity.
  'error-soft': 'color-mix(in srgb, var(--beez-scheduler-error) 10%, var(--beez-scheduler-surface))',
  'error-border': 'color-mix(in srgb, var(--beez-scheduler-error) 40%, var(--beez-scheduler-surface))',
  'warning-soft': 'color-mix(in srgb, var(--beez-scheduler-warning) 14%, var(--beez-scheduler-surface))',
  'warning-border': 'color-mix(in srgb, var(--beez-scheduler-warning) 45%, var(--beez-scheduler-surface))',
  'success-soft': 'color-mix(in srgb, var(--beez-scheduler-success) 12%, var(--beez-scheduler-surface))',
};

/** Every theme variable and its CSS value: base colours as `light-dark(light, dark)`. */
export const THEME_TOKENS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries(THEME_PALETTE).map(([name, c]) => [name, c.light === c.dark ? c.light : `light-dark(${c.light}, ${c.dark})`])),
  ...THEME_DERIVED,
};

/** The CSS variable for a theme token, for example `var(--beez-scheduler-primary)`. */
export function themeVar(token: string): string {
  return `var(--beez-scheduler-${token})`;
}

/** The stylesheet that defines every theme variable: `theme.css`, or added at runtime by the framework packages. */
export function themeCss(): string {
  const lines = Object.entries(THEME_TOKENS).map(([name, value]) => `  --beez-scheduler-${name}: ${value};`);
  return `/* @beez365/scheduler: the BEEZ theme, light and dark. Colours from Aura, @primeuix/themes 2.0.3 (MIT). */\n:where(:root) {\n${lines.join('\n')}\n}\n`;
}

/** The base colours the PrimeNG mapping points at the app's PrimeNG theme (decision 20). */
export const PRIMENG_MAPPING: Readonly<Record<string, string>> = {
  'surface': '--p-content-background',
  'surface-muted': '--p-content-hover-background',
  'border': '--p-content-border-color',
  'text': '--p-text-color',
  'text-muted': '--p-text-muted-color',
  'backdrop': '--p-mask-background',
  'primary': '--p-primary-color',
  'primary-hover': '--p-primary-hover-color',
  'primary-contrast': '--p-primary-contrast-color',
  'error': '--p-red-500',
  'warning': '--p-amber-500',
  'success': '--p-green-500',
  'info': '--p-sky-500',
};

/**
 * `primeng.css`: for apps with a PrimeNG 21 or Optimus UI theme. Include it after
 * the app's theme, and the scheduler follows the app's preset and dark mode.
 * Each variable keeps the BEEZ value as its fallback.
 */
export function primengMappingCss(): string {
  const lines = Object.entries(PRIMENG_MAPPING).map(([name, p]) => `  --beez-scheduler-${name}: var(${p}, ${THEME_TOKENS[name]});`);
  return `/* @beez365/scheduler: follow a PrimeNG 21 or Optimus UI theme (decision 20). Include after the app's theme. */\n:where(:root) {\n${lines.join('\n')}\n}\n`;
}

/**
 * The variables the Mantle UI mapping points at the app's Mantle UI theme (decision 35).
 *
 * Some Mantle UI themes have see-through colours for text and hover, and some dark ones don't
 * say that they are dark. So the muted surface is mixed from the card and the text, and the
 * message colours are mixed with the text: darker in a light theme, lighter in a dark one.
 */
export const MANTLE_MAPPING: Readonly<Record<string, string>> = {
  'surface': 'var(--surface-card)',
  'surface-muted': 'color-mix(in srgb, var(--text-color) 5%, var(--surface-card))',
  'border': 'var(--surface-border)',
  'text': 'var(--text-color)',
  'text-muted': 'var(--text-color-secondary)',
  'backdrop': 'rgba(0, 0, 0, 0.5)',
  'primary': 'var(--primary-color)',
  'primary-hover': 'color-mix(in srgb, var(--primary-color) 85%, var(--text-color))',
  'primary-contrast': 'var(--primary-color-text)',
  'error': 'color-mix(in srgb, var(--red-500) 55%, var(--text-color))',
  'error-contrast': 'var(--surface-card)',
  'warning': 'var(--orange-500)',
  'success': 'color-mix(in srgb, var(--green-500) 75%, var(--text-color))',
  'info': 'var(--blue-500)',
};

/**
 * `mantle.css`: for apps with a Mantle UI 10 theme. The scheduler follows it, light or dark.
 * It uses `:root`, so it wins over the BEEZ theme wherever that is in the page.
 */
export function mantleMappingCss(): string {
  const lines = Object.entries(MANTLE_MAPPING).map(([name, value]) => `  --beez-scheduler-${name}: ${value};`);
  return `/* @beez365/scheduler: follow a Mantle UI 10 theme (decision 35). Needs a Mantle UI theme in the page. */\n:root {\n${lines.join('\n')}\n}\n`;
}

/** The id of the `<style>` element the framework packages add once to the page. */
export const THEME_STYLE_ID = 'beez-scheduler-theme';
