/**
 * Text for screen readers and labels: every framework uses these, so a screen
 * reader hears the same words in Angular and in React. Dates and times are
 * formatted for the locale given (English, US, by default); the words around
 * them are English.
 */
import { isRepeating } from './repeating.js';
import { isSameDay } from './dates.js';
import { EventRange, eventDays, isLongEvent } from './long-events.js';
import { DateRange } from './month-grid.js';
import type { SchedulerView } from './period.js';
import { TimelineView } from './timeline.js';
import { ValidationIssue } from './validation.js';

const DEFAULT_LOCALE = 'en-US';

/** "1 event", "3 events". */
export function countLabel(count: number, noun = 'event'): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** "No events", "1 event", "3 events". */
export function eventCountLabel(count: number): string {
  return count === 0 ? 'No events' : countLabel(count);
}

/** "Tuesday, December 15, 2026". */
export function formatLongDate(date: Date, locale = DEFAULT_LOCALE): string {
  return date.toLocaleDateString(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

/** "December 2026". */
export function formatMonthYear(date: Date, locale = DEFAULT_LOCALE): string {
  return date.toLocaleDateString(locale, { year: 'numeric', month: 'long' });
}

/** "14:30", 24-hour. */
export function formatTime24(date: Date, locale = DEFAULT_LOCALE): string {
  return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
}

/** "2:30 PM" for a time given as minutes since midnight. */
export function formatSlotTime(minutes: number, locale = DEFAULT_LOCALE): string {
  return new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
}

/** "2 PM" on the hour, and an empty string between hours: the timeline's row labels. */
export function formatHourLabel(minutes: number, locale = DEFAULT_LOCALE): string {
  if (minutes % 60 !== 0) {
    return '';
  }
  return new Date(2000, 0, 1, minutes / 60).toLocaleTimeString(locale, { hour: 'numeric' });
}

/** "Tue". */
export function formatWeekdayShort(date: Date, locale = DEFAULT_LOCALE): string {
  return date.toLocaleDateString(locale, { weekday: 'short' });
}

/** A month view day: "Tuesday, December 15, 2026, Today, Selected, 2 events". */
export function dayLabel(
  date: Date,
  state: { isToday?: boolean; isSelected?: boolean; eventCount?: number } = {},
  locale = DEFAULT_LOCALE
): string {
  let label = formatLongDate(date, locale);
  if (state.isToday) {
    label += ', Today';
  }
  if (state.isSelected) {
    label += ', Selected';
  }
  if (state.eventCount) {
    label += `, ${countLabel(state.eventCount)}`;
  }
  return label;
}

/** Said after an event of a series. The sign next to its title is only for the eye. */
function repeats(event: object): string {
  return isRepeating(event) ? ', repeats' : '';
}

/** An event in the month, week and day views: "Event: Team meeting from 09:00 to 10:00". */
export function eventLabel(event: DateRange & { title: string }, locale = DEFAULT_LOCALE): string {
  return `Event: ${event.title} from ${formatTime24(new Date(event.start), locale)} to ${formatTime24(new Date(event.end), locale)}${repeats(event)}`;
}

/** An event in the list, with its day: "Event: Team meeting from 09:00 to 10:00, Tuesday, December 15, 2026". */
export function listEventLabel(event: DateRange & { title: string }, locale = DEFAULT_LOCALE): string {
  return `${eventLabel(event, locale)}, ${formatLongDate(new Date(event.start), locale)}`;
}

/**
 * A long event above the hours, with its days: "Event: Conference, all day, Tuesday, February 9, 2027
 * to Thursday, February 11, 2027", or with its times.
 */
export function longEventLabel(event: EventRange & { title: string }, locale = DEFAULT_LOCALE): string {
  const start = new Date(event.start);
  const end = new Date(event.end);
  if (!event.allDay) {
    const moment = (date: Date) => `${formatLongDate(date, locale)}, ${formatTime24(date, locale)}`;
    return `Event: ${event.title} from ${moment(start)} to ${moment(end)}${repeats(event)}`;
  }
  const { first, last } = eventDays(event);
  const until = isSameDay(first, last) ? '' : ` to ${formatLongDate(last, locale)}`;
  return `Event: ${event.title}, all day, ${formatLongDate(first, locale)}${until}${repeats(event)}`;
}

/** The times written on a long event's bar, "14:00" and "until Wed 11:00": only what is in the days shown. */
export function longEventTimes(
  event: EventRange, bar: { continuesBefore: boolean; continuesAfter: boolean }, locale = DEFAULT_LOCALE
): { start: string; end: string } {
  const end = new Date(event.end);
  return {
    start: event.allDay || bar.continuesBefore ? '' : formatTime24(new Date(event.start), locale),
    end: event.allDay || bar.continuesAfter ? '' : `until ${formatWeekdayShort(end, locale)} ${formatTime24(end, locale)}`,
  };
}

/** The label of the row of long events, with how to use it. */
export function longEventsLabel(count: number): string {
  return `${count} all-day or long ${count === 1 ? 'event' : 'events'}. Use the arrow keys to move between events, Enter to open one, M to move one.`;
}

/** The list view's label, with how to use it. */
export function eventListLabel(periodLabel: string): string {
  return `Events, ${periodLabel}. Use Up and Down to move between events, Enter to open one.`;
}

/** A timeline slot: "Tuesday, December 15, 2026, 2:30 PM, 1 event starts: Team meeting". */
export function slotLabel(day: Date, slotStartMinutes: number, startingTitles: readonly string[] = [], locale = DEFAULT_LOCALE): string {
  const label = `${formatLongDate(day, locale)}, ${formatSlotTime(slotStartMinutes, locale)}`;
  if (startingTitles.length === 0) {
    return label;
  }
  const starts = startingTitles.length === 1 ? '1 event starts' : `${startingTitles.length} events start`;
  return `${label}, ${starts}: ${startingTitles.join(', ')}`;
}

/** The month grid's label, with how to use it. */
export function monthGridLabel(date: Date, locale = DEFAULT_LOCALE): string {
  return `${formatMonthYear(date, locale)}. Use arrow keys to move between days, Enter to add an event, Tab to go to the events of a day, Enter to open one and M to move one, Space to select, Page Up and Page Down to change month.`;
}

/** The week or day timeline's label, with how to use it. */
export function timelineGridLabel(view: TimelineView): string {
  const scope = view === 'day' ? 'Day' : 'Week';
  return `${scope} timeline. Use arrow keys to move between time slots and days, Enter to add an event, Tab to go to the events that start at a time, Enter to open one and M to move one, Space to select, Page Up and Page Down to change ${scope.toLowerCase()}.`;
}

// Announcements

/** "Showing January 2027". */
export function showingAnnouncement(periodLabel: string): string {
  return `Showing ${periodLabel}`;
}

/** "Selected Tuesday, December 15, 2026, 2 events". */
export function selectionAnnouncement(dayDescription: string, eventCount: number): string {
  return `Selected ${dayDescription}, ${eventCount === 0 ? 'no events' : countLabel(eventCount)}`;
}

/** "Selected Tuesday, December 15, 2026, 2:30 PM". */
export function slotSelectionAnnouncement(day: Date, slotStartMinutes: number, locale = DEFAULT_LOCALE): string {
  return `Selected ${slotLabel(day, slotStartMinutes, [], locale)}`;
}

/** 'Event "Team meeting" created on Tuesday, December 15, 2026'. */
export function eventChangeAnnouncement(
  change: 'created' | 'updated' | 'deleted',
  title: string,
  date?: Date,
  locale = DEFAULT_LOCALE
): string {
  const message = `Event "${title}" ${change}`;
  return change === 'created' && date ? `${message} on ${formatLongDate(date, locale)}` : message;
}

/** The message after an event was saved or deleted: "Event Created Successfully", 'Event "Team meeting" has been created'. */
export function eventChangeMessage(change: 'created' | 'updated' | 'deleted', title: string): { summary: string; detail: string } {
  const summary = { created: 'Event Created Successfully', updated: 'Event Updated Successfully', deleted: 'Event Deleted Successfully' };
  return { summary: summary[change], detail: `Event "${title}" has been ${change === 'deleted' ? 'removed' : change}` };
}

/** "Form has 2 validation errors. Title is required. End date must be after start date". */
export function validationAnnouncement(issues: readonly Pick<ValidationIssue, 'message'>[]): string {
  if (issues.length === 0) {
    return '';
  }
  return `Form has ${issues.length} validation ${issues.length === 1 ? 'error' : 'errors'}. ${issues.map(issue => issue.message).join('. ')}`;
}

// Moving

/** Where an event is, or goes to: "Tuesday, January 5, 2027, 10:00 to 12:00", or its days when it is long. */
export function eventPlaceLabel(event: EventRange, locale = DEFAULT_LOCALE): string {
  const start = new Date(event.start);
  const end = new Date(event.end);
  if (event.allDay) {
    const { first, last } = eventDays(event);
    return isSameDay(first, last) ? formatLongDate(first, locale) : `${formatLongDate(first, locale)} to ${formatLongDate(last, locale)}`;
  }
  const until = isSameDay(start, end) || !isLongEvent(event) ? '' : `${formatLongDate(end, locale)}, `;
  return `${formatLongDate(start, locale)}, ${formatTime24(start, locale)} to ${until}${formatTime24(end, locale)}`;
}

/** When M is pressed: 'Moving "Site visit"', and which keys do what. */
export function moveStartAnnouncement(title: string, view: SchedulerView): string {
  const length = view === 'month' ? '' : ', Shift with an arrow key to make it longer or shorter';
  return `Moving "${title}". Use the arrow keys to move it${length}, Enter to save, Escape to stop.`;
}

/** The new place, after each step. With the app's reason when the event may not go there. */
export function movePlaceAnnouncement(event: EventRange, refusal: string | null = null, locale = DEFAULT_LOCALE): string {
  const place = eventPlaceLabel(event, locale);
  return refusal ? `${place}. ${refusal}` : place;
}

/** 'Stopped. "Site visit" has not changed'. */
export function moveStopAnnouncement(title: string): string {
  return `Stopped. "${title}" has not changed`;
}

/** '"Board meeting" is locked and can not be moved'. */
export function lockedAnnouncement(title: string): string {
  return `"${title}" is locked and can not be moved`;
}

/** The message after a move: "Event Moved", '"Site visit" is now Tuesday, January 5, 2027, 10:00 to 12:00'. */
export function moveMessage(
  change: 'moved' | 'resized' | 'undone', event: EventRange & { title: string }, locale = DEFAULT_LOCALE
): { summary: string; detail: string } {
  const summary = { moved: 'Event Moved', resized: 'Event Length Changed', undone: 'Change Undone' };
  return { summary: summary[change], detail: `"${event.title}" is ${change === 'undone' ? 'back at' : 'now'} ${eventPlaceLabel(event, locale)}` };
}

/** The message when a move is refused, or could not be saved. */
export function moveFailedMessage(title: string, reason?: string): { summary: string; detail: string } {
  return { summary: 'Event Not Changed', detail: `"${title}" stays where it was. ${reason || 'Please try again.'}` };
}

/** The message when a change of a series can't be taken back. */
export function undoFailedMessage(title: string): { summary: string; detail: string } {
  return { summary: 'Change Not Undone', detail: `"${title}" was changed again in the meantime. Please change it by hand.` };
}

/** The message when the app refuses a new event where it was drawn. */
export function addRefusedMessage(reason: string): { summary: string; detail: string } {
  return { summary: 'Event Not Added', detail: reason };
}

// Errors

const ERROR_TITLES: Readonly<Record<string, string>> = {
  network: 'Connection Error',
  validation: 'Validation Error',
  permission: 'Access Denied',
  configuration: 'Configuration Error',
  component: 'Component Error',
  data: 'Data Error',
};

/**
 * The title shown for an error, inline and in a toast: it names the kind of
 * error. The severity does not change it, and errors are always shown in the
 * error colour (decision 17).
 */
export function errorTitle(type: string | undefined): string {
  return (type && ERROR_TITLES[type]) || 'System Error';
}
