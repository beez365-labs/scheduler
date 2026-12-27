# Scheduler for React

> **Not released yet.** This package is being built. So far it has the month, week, day and list views, without adding or changing events, and it is not on npm.

The same scheduler as [`@beez365/scheduler-angular`](https://github.com/beez365-labs/scheduler/tree/main/packages/angular#readme), for React 19, on the same core: `@beez365/scheduler-core`. It needs no UI kit. It is part of beez365 UI.

```tsx
import { Scheduler, type SchedulerEvent } from '@beez365/scheduler-react';
import '@beez365/scheduler-react/styles.css';

const events: SchedulerEvent[] = [
  { id: '1', title: 'Site inspection', start: new Date(2027, 1, 3, 10, 0), end: new Date(2027, 1, 3, 11, 30) },
];

export function Calendar() {
  return (
    <Scheduler
      events={events}
      defaultView="week"
      options={{ firstDayOfWeek: 1 }}
      height={600}
      onEventClick={event => console.log(event.title)}
      onDateSelect={({ start }) => console.log(start)}
    />
  );
}
```

The scheduler adds its theme's colours to the page itself. With a strict Content Security Policy, pass your `nonce`.

What comes next is in the [roadmap](https://github.com/beez365-labs/scheduler/blob/main/docs/planning/PROJECT_ROADMAP.md).

## Licence

MIT, copyright BEEZ365 Pty Ltd. The theme's colours come from Aura (MIT): see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
