import { describe, expect, it } from 'vitest';
import { isEventValid, validateEvent } from './validation.js';

const start = new Date(2026, 1, 18, 10);
const end = new Date(2026, 1, 18, 11);

describe('validateEvent', () => {
  it('accepts a complete event', () => {
    expect(validateEvent({ title: 'Inspection', start, end })).toEqual([]);
    expect(isEventValid({ title: 'Inspection', start, end })).toBe(true);
  });

  it('needs a title that is not only spaces', () => {
    expect(validateEvent({ title: '   ', start, end }).map(i => i.code)).toEqual(['title-required']);
  });

  it('needs a start and an end, with the end after the start', () => {
    expect(validateEvent({ title: 'A' }).map(i => i.code)).toEqual(['start-required', 'end-required']);
    const issues = validateEvent({ title: 'A', start: end, end: start });
    expect(issues.map(i => i.code)).toEqual(['end-before-start']);
    expect(issues[0].fields).toEqual(['start', 'end']);
    expect(isEventValid({ title: 'A', start, end: start })).toBe(false);
  });

  it('takes a date that is not complete as missing', () => {
    const unfinished = new Date('2026-02-18T');
    expect(validateEvent({ title: 'A', start: unfinished, end }).map(i => i.code)).toEqual(['start-required']);
    expect(validateEvent({ title: 'A', start, end: unfinished }).map(i => i.code)).toEqual(['end-required']);
  });

  it('reports missing event data', () => {
    expect(validateEvent(null).map(i => i.code)).toEqual(['missing']);
  });
});
