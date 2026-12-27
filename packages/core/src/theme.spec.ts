import { describe, expect, it } from 'vitest';
import { MANTLE_MAPPING, PRIMENG_MAPPING, THEME_DERIVED, THEME_PALETTE, THEME_TOKENS, mantleMappingCss, primengMappingCss, themeCss, themeVar } from './theme.js';

type Mode = 'light' | 'dark';
type Rgb = [number, number, number];

const hex = (value: string): Rgb => {
  const m = /^#([0-9a-f]{6})$/i.exec(value);
  if (!m) throw new Error(`not #rrggbb: ${value}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** The colour a token resolves to in a mode, following var() and color-mix(… N%, …) as the browser does (sRGB). */
function resolve(token: string, mode: Mode): Rgb {
  const base = THEME_PALETTE[token];
  if (base) return hex(base[mode]);
  const value = THEME_DERIVED[token];
  const alias = /^var\(--beez-scheduler-([a-z-]+)\)$/.exec(value);
  if (alias) return resolve(alias[1], mode);
  const mix = /^color-mix\(in srgb, var\(--beez-scheduler-([a-z-]+)\) (\d+)%, var\(--beez-scheduler-([a-z-]+)\)\)$/.exec(value);
  if (mix) {
    const a = resolve(mix[1], mode), b = resolve(mix[3], mode), p = Number(mix[2]) / 100;
    return [0, 1, 2].map(i => Math.round(a[i] * p + b[i] * (1 - p))) as Rgb;
  }
  throw new Error(`cannot resolve ${token}: ${value}`);
}

function contrast(a: Rgb, b: Rgb): number {
  const lum = (c: Rgb) => {
    const [r, g, bl] = c.map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [text, background, minimum]: 4.5 for text (WCAG AA), 3 for focus rings and large icons.
const PAIRS: [string, string, number][] = [
  ['text', 'surface', 4.5],
  ['text', 'surface-muted', 4.5],
  ['text-muted', 'surface', 4.5],
  ['text-muted', 'surface-muted', 4.5],
  ['primary', 'surface', 4.5],
  ['primary-contrast', 'primary', 4.5],
  ['primary-contrast', 'primary-hover', 4.5],
  ['event-text', 'event-background', 4.5],
  ['today-text', 'today', 4.5],
  ['selected-text', 'selected', 4.5],
  ['text', 'other-month', 4.5],
  ['text', 'current-time', 4.5],
  ['error', 'surface', 4.5],
  ['error', 'error-soft', 4.5],
  ['text', 'error-soft', 4.5],
  ['error-contrast', 'error', 4.5],
  ['text', 'warning-soft', 4.5],
  ['text', 'success-soft', 4.5],
  ['focus-ring', 'surface', 3],
  ['warning', 'surface', 3],
  ['success', 'surface', 3],
  ['info', 'surface', 3],
];

describe('BEEZ theme contrast (WCAG AA)', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const [text, background, minimum] of PAIRS) {
      it(`${mode}: ${text} on ${background} is at least ${minimum}:1`, () => {
        expect(contrast(resolve(text, mode), resolve(background, mode))).toBeGreaterThanOrEqual(minimum);
      });
    }
  }
});

describe('theme', () => {
  it('depends on no UI kit: no PrimeNG or PrimeReact variables in the theme itself', () => {
    for (const value of Object.values(THEME_TOKENS)) {
      expect(value).not.toMatch(/--p-/);
    }
  });

  it('gives every base colour a light and a dark value', () => {
    expect(THEME_TOKENS['surface']).toBe('light-dark(#ffffff, #18181b)');
    expect(THEME_TOKENS['shadow-color']).toBe('#000000');
  });

  it('only refers to theme variables that exist', () => {
    const used = Object.values(THEME_TOKENS).flatMap(v => [...v.matchAll(/--beez-scheduler-([a-z-]+)/g)].map(m => m[1]));
    for (const name of used) {
      expect(Object.keys(THEME_TOKENS)).toContain(name);
    }
  });

  it('writes a stylesheet with no specificity, so apps can override any variable', () => {
    const css = themeCss();
    expect(css).toContain(':where(:root) {');
    expect(css).toContain('--beez-scheduler-primary: light-dark(#7c3aed, #a78bfa);');
    expect(css.match(/--beez-scheduler-[a-z-]+:/g)?.length).toBe(Object.keys(THEME_TOKENS).length);
  });

  it('maps base colours to a PrimeNG theme, keeping the BEEZ value as the fallback', () => {
    const css = primengMappingCss();
    expect(css).toContain('--beez-scheduler-primary: var(--p-primary-color, light-dark(#7c3aed, #a78bfa));');
    for (const name of Object.keys(PRIMENG_MAPPING)) {
      expect(Object.keys(THEME_PALETTE)).toContain(name);
    }
  });

  it('maps base colours to a Mantle UI theme, without anything that depends on the page being light or dark', () => {
    const css = mantleMappingCss();
    expect(css).toContain(':root {\n');
    expect(css).not.toContain(':where');
    expect(css).toContain('--beez-scheduler-surface: var(--surface-card);');
    expect(css).not.toContain('light-dark');
    // Every base colour, except the shadow, which is black in both modes.
    expect(Object.keys(MANTLE_MAPPING).sort()).toEqual(Object.keys(THEME_PALETTE).filter(name => name !== 'shadow-color').sort());
  });

  it('names a variable', () => {
    expect(themeVar('error')).toBe('var(--beez-scheduler-error)');
  });
});
