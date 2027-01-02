# Scheduler for React

> **Beta (0.6.0).** Ready to be used in an app. Names in the API can still change before 1.0: see the [changelog](https://github.com/beez365-labs/scheduler/blob/main/CHANGELOG.md), and tell us what surprises you in an [issue](https://github.com/beez365-labs/scheduler/issues).

The same scheduler as [`@beez365/scheduler-angular`](https://github.com/beez365-labs/scheduler/tree/main/packages/angular#readme), for React 19, on the same core: `@beez365/scheduler-core`. It needs no UI kit. It is part of beez365 UI.

[Live demo](https://www.beez365.com/tools/scheduler-react/demo/) · [Source](https://github.com/beez365-labs/scheduler) · [Roadmap](https://github.com/beez365-labs/scheduler/blob/main/docs/planning/PROJECT_ROADMAP.md)

```bash
npm install @beez365/scheduler-react
```

```tsx
import { useState } from 'react';
import { Scheduler, type SchedulerEvent } from '@beez365/scheduler-react';
import '@beez365/scheduler-react/styles.css';

const inspections: SchedulerEvent[] = [
  { id: '1', title: 'Site inspection', start: new Date(2027, 1, 3, 10, 0), end: new Date(2027, 1, 3, 11, 30) },
];

export function Calendar() {
  const [events, setEvents] = useState(inspections);
  return (
    <Scheduler
      events={events}
      defaultView="week"
      options={{ firstDayOfWeek: 1 }}
      height={600}
      onEventCreate={event => setEvents([...events, event])}
      onEventUpdate={event => setEvents(events.map(e => (e.id === event.id ? event : e)))}
      onEventDelete={id => setEvents(events.filter(e => e.id !== id))}
    />
  );
}
```

The app owns the events: the scheduler tells it what changed, and shows what is in `events`.

**Saving on a server.** Return a promise, and the dialog waits for it. When it fails, the dialog stays open with everything that was typed, and shows the message of the error, so write that message for your users:

```tsx
onEventCreate={async event => {
  const response = await fetch('/api/events', { method: 'POST', body: JSON.stringify(event) });
  if (!response.ok) {
    throw new Error('The event could not be saved. Please try again.');
  }
  const saved = { ...event, id: await response.text() };
  setEvents(events => [...events, saved]);
}}
```

**Your own form.** Set `editable={false}` and use `onEventClick` and `onDateSelect`.

**Next.js.** The server doesn't know which day it is for the user, so load the scheduler only in the browser:

```tsx
'use client';
import dynamic from 'next/dynamic';

export const Calendar = dynamic(() => import('./calendar').then(m => m.Calendar), { ssr: false });
```

## What it does

- **Four views:** month, week, day and a list of the week.
- **Add, change and delete events** in a dialog, with the mouse, a finger or the keyboard. Drag over empty times or days to add one.
- **Move events:** drag them, pull their edge, or press M on an event and use the arrow keys. With Undo, and your app can refuse a place.
- **Repeating events:** every few days, weeks or months, on chosen days of the week, with an end or without. People change, move or delete only one, one and all after it, or all.
- **Screen readers:** days, times and events have spoken labels, and changes are announced.
- **No other packages:** only React and the scheduler's own core.

The [guide](https://github.com/beez365-labs/scheduler/blob/main/docs/guide/USING_THE_SCHEDULER.md) has every key and what is not there yet.

## API

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `events` | `SchedulerEvent[]` | `[]` | Pass a new array to change what is shown |
| `view`, `defaultView` | `'month' \| 'week' \| 'day' \| 'list'` | `'month'` | With `view`, your app is in charge: change it in `onViewChange`. With `defaultView`, the scheduler starts there and keeps it |
| `currentDate`, `defaultDate` | `Date` | Today | The same for the date, with `onDateChange` |
| `options` | `SchedulerOptions` | `{}` | See below |
| `height` | `string \| number` | `'auto'` | Exact height of week, day and list, which scroll inside it. The month uses it as a minimum |
| `editable` | `boolean` | `true` | `false` stops people adding, changing and deleting events |
| `selectable` | `boolean` | `true` | `false` stops `onDateSelect` |
| `messages` | `'inline' \| 'toast' \| 'none'` | `'inline'` | Where "Event Created Successfully" is shown |
| `allowChange` | `(event, { start, end }) => boolean \| string` | | May this event be in this place? The answer is `true`, `false`, or a sentence that says why not, such as "This is a day off." Asked at every step while an event moves, and when the dialog saves a new time |
| `nonce` | `string` | | For a strict Content Security Policy: the scheduler adds its theme's colours to the page itself |

| Callback | Gets | When |
| --- | --- | --- |
| `onEventCreate` | `SchedulerEvent` | A new event is saved. Its `id` is already set. Without this callback, people can't add events |
| `onEventUpdate` | `SchedulerEvent` | An event is changed, in the dialog or by moving it. Return a promise, and the event waits for it. If it fails, the event goes back |
| `onEventDrop`, `onEventResize` | `{ event, previous }` | After `onEventUpdate`, when an event was moved or got another length outside the dialog. Save in `onEventUpdate`, not here |
| `onEventDelete` | `string` | An event is deleted. Gets its `id` |
| `onSeriesChange` | `SeriesChange` | Events that repeat are changed, moved or deleted. Save everything in `update`, `create` and `delete` together, or use `applySeriesChange(events, change)`. Without it, these events open to read |
| `onEventClick` | `SchedulerEvent` | An event is opened: with one click, or with Enter or Space |
| `onDateSelect` | `{ start: Date; end: Date }` | A day or a time is chosen, with one click or Space. It opens nothing |
| `onViewChange`, `onDateChange` | The view, the date | The user changes it |
| `onMessage` | `{ type, summary, detail, undo }` | After an event is saved, moved or deleted: to show the message in your own way. `undo` is there after a move, and puts the event back |

| Option | Default | |
| --- | --- | --- |
| `defaultEventDuration` | `30` | Length of a new event, in minutes |
| `firstDayOfWeek` | `0` | 0 is Sunday, 1 is Monday |
| `businessHours` | Monday to Friday, `09:00` to `17:00` | `{ daysOfWeek, startTime, endTime }` |
| `dragging` | `true` | `false` switches off dragging, and moving events with the keyboard. People can still use the dialog |
| `dragStep` | `15` | The step for dragging, in minutes |

An event needs `id`, `title`, `start` and `end`. It can also have `description`, `allDay`, `backgroundColor`, `textColor`, `editable`, `repeat` and your own `data`. `editable: false` locks an event: it opens to read, and nothing else. `repeat` is a rule, such as `{ unit: 'week', days: [1, 3], count: 12 }`: see the [guide](https://github.com/beez365-labs/scheduler/blob/main/docs/guide/USING_THE_SCHEDULER.md#repeating-events).

## Colours

It is light or dark with the page's CSS `color-scheme`, and every colour is a variable, such as `--beez-scheduler-primary`.

**Using Mantle UI?** The scheduler doesn't need it, but it can follow its theme. Load one more file, after the theme:

```tsx
import '@mantle-ui/react/resources/themes/lara-light-blue/theme.css';
import '@beez365/scheduler-core/mappings/mantle.css';
```

## Licence

MIT, copyright BEEZ365 Pty Ltd. The theme's colours come from Aura (MIT): see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Made by [BEEZ365](https://www.beez365.com/tools/scheduler-react/?utm_source=npm&utm_medium=referral&utm_campaign=scheduler).
