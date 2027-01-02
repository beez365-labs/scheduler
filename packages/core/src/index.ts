/**
 * @beez365/scheduler-core
 *
 * Framework-free scheduling logic: dates, grids, keyboard navigation, layout,
 * validation and accessibility text. No DOM, no framework, no dependencies.
 * See docs/architecture/PACKAGE_ARCHITECTURE.md.
 */

/** The package version, kept in step with the Angular and React packages. */
export const CORE_VERSION = '0.5.0';

export * from './dates.js';
export * from './month-grid.js';
export * from './timeline.js';
export * from './navigation.js';
export * from './period.js';
export * from './selection.js';
export * from './layout.js';
export * from './long-events.js';
export * from './moving.js';
export * from './moving-keys.js';
export * from './mouse-moving.js';
export * from './repeating.js';
export * from './validation.js';
export * from './labels.js';
export * from './repeat-draft.js';
export * from './series-change.js';
export * from './theme.js';
