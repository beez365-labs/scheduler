/** The fields of an event that the user fills in. */
export interface EventDraft {
  title?: string | null;
  start?: Date | string | number | null;
  end?: Date | string | number | null;
}

export type EventField = 'title' | 'start' | 'end';

export interface ValidationIssue {
  /** A stable code, for tests and for translating the message. */
  code: 'title-required' | 'start-required' | 'end-required' | 'end-before-start' | 'missing';
  /** The fields the issue is about, for marking them invalid. */
  fields: EventField[];
  /** The message shown and read out, in English. */
  message: string;
}

/** True for a date that is filled in and can be read. */
function isDate(value: EventDraft['start']): value is Date | string | number {
  return !!value && !Number.isNaN(new Date(value).getTime());
}

/** Checks an event before it is saved. Returns no issues when it can be saved. */
export function validateEvent(draft: EventDraft | null | undefined): ValidationIssue[] {
  if (!draft) {
    return [{ code: 'missing', fields: [], message: 'Event data is required' }];
  }
  const issues: ValidationIssue[] = [];
  if (!draft.title || draft.title.trim() === '') {
    issues.push({ code: 'title-required', fields: ['title'], message: 'Title is required' });
  }
  if (!isDate(draft.start)) {
    issues.push({ code: 'start-required', fields: ['start'], message: 'Start date is required' });
  }
  if (!isDate(draft.end)) {
    issues.push({ code: 'end-required', fields: ['end'], message: 'End date is required' });
  }
  if (isDate(draft.start) && isDate(draft.end) && new Date(draft.start) >= new Date(draft.end)) {
    issues.push({ code: 'end-before-start', fields: ['start', 'end'], message: 'End date must be after start date' });
  }
  return issues;
}

/** True when the event can be saved. */
export function isEventValid(draft: EventDraft | null | undefined): boolean {
  return validateEvent(draft).length === 0;
}
