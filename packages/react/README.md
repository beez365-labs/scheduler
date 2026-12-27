# Scheduler for React

> **Not released yet.** This package is being built. It has the month, week, day and list views, and a dialog to add, change and delete events. It is not on npm yet.

The same scheduler as [`@beez365/scheduler-angular`](https://github.com/beez365-labs/scheduler/tree/main/packages/angular#readme), for React 19, on the same core: `@beez365/scheduler-core`. It needs no UI kit. It is part of beez365 UI.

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

The scheduler adds its theme's colours to the page itself. With a strict Content Security Policy, pass your `nonce`.

What comes next is in the [roadmap](https://github.com/beez365-labs/scheduler/blob/main/docs/planning/PROJECT_ROADMAP.md).

## Licence

MIT, copyright BEEZ365 Pty Ltd. The theme's colours come from Aura (MIT): see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
