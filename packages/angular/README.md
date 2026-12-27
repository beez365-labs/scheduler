# Scheduler for Angular

A free, MIT-licensed scheduler component for Angular 22: month, week, day and list views, create, edit and delete dialogs, and light and dark themes. It brings its own controls, so it needs no UI kit.

An early version used PrimeNG. We decided not to rely on it, so the scheduler no longer uses or needs it.

> **Alpha.** It works, and the API may still change before 1.0. See the [changelog](https://github.com/beez365-labs/scheduler/blob/main/CHANGELOG.md), and tell us what surprises you in an [issue](https://github.com/beez365-labs/scheduler/issues).

[Live demo](https://www.beez365.com/tools/scheduler/demo/) · [Source](https://github.com/beez365-labs/scheduler) · [Roadmap](https://github.com/beez365-labs/scheduler/blob/main/docs/planning/PROJECT_ROADMAP.md)

## Install

```bash
npm install @beez365/scheduler-angular @angular/cdk
```

It needs Angular 22 (`core`, `common`, `forms` and `platform-browser`) and `@angular/cdk` 22. `@beez365/scheduler-core`, the framework-free logic, is installed with it.

## Example

```typescript
import { Component } from '@angular/core';
import { SchedulerComponent, SchedulerConfig, SchedulerEvent } from '@beez365/scheduler-angular';

@Component({
  selector: 'app-calendar',
  imports: [SchedulerComponent],
  template: `
    <beez-scheduler
      [events]="events"
      [config]="config"
      height="600px"
      (eventCreate)="onCreate($event)"
      (eventUpdate)="onUpdate($event)"
      (eventDelete)="onDelete($event)">
    </beez-scheduler>
  `,
})
export class CalendarComponent {
  config: Partial<SchedulerConfig> = { firstDayOfWeek: 1, defaultEventDuration: 60 };

  events: SchedulerEvent[] = [
    {
      id: '1',
      title: 'Site inspection',
      start: new Date(2027, 1, 3, 10, 0),
      end: new Date(2027, 1, 3, 11, 30),
    },
  ];

  onCreate(event: SchedulerEvent) {
    this.events = [...this.events, event];
  }

  onUpdate(event: SchedulerEvent) {
    this.events = this.events.map(e => (e.id === event.id ? event : e));
  }

  onDelete(id: string) {
    this.events = this.events.filter(e => e.id !== id);
  }
}
```

The scheduler doesn't save anything. It tells your app what changed, and your app decides what to store.

## What it does

- **Four views:** month, week, day and a list of the week, with previous, next and today.
- **Create and edit:** double-click a day or a time to add an event, and click an event to change or delete it. Events that overlap sit side by side.
- **Keyboard:** in the month, week and day views, arrow keys, Home and End, Page Up and Page Down move between days and times, and Enter adds an event. Tab goes to the events of that day or time, Enter opens one and Escape goes back. In the list, Up and Down move between events and Enter opens one.
- **Screen readers:** days, times and events have spoken labels, and changes are announced.
- **Light and dark:** follows the page's CSS `color-scheme`. The theme's text and background colours are tested for WCAG AA contrast.

## What it doesn't do yet

- Drag and drop, or resizing an event with the mouse
- Adding an event with the keyboard in the list view
- Repeating events. `SchedulerEvent` has `recurring` and `recurrencePattern`, but the views don't use them
- Rows for people, rooms or equipment
- Time zones other than the browser's, or languages other than English

Drag and drop is on the [roadmap](https://github.com/beez365-labs/scheduler/blob/main/docs/planning/PROJECT_ROADMAP.md).

## API

| Input | Type | Default | |
| --- | --- | --- | --- |
| `events` | `SchedulerEvent[]` | `[]` | Pass a new array to change what is shown |
| `config` | `Partial<SchedulerConfig>` | `{}` | See the options below |
| `height` | `string \| number` | `'auto'` | Exact height of the week, day and list views, which scroll inside it. The month view uses it as a minimum |
| `editable` | `boolean` | `true` | `false` stops people creating, changing and deleting events |

| Output | Sends | When |
| --- | --- | --- |
| `eventClick` | `SchedulerEvent` | An event is opened: with one click, or with Enter or Space |
| `eventCreate` | `SchedulerEvent` | A new event is saved. Its `id` is already set |
| `eventUpdate` | `SchedulerEvent` | A changed event is saved |
| `eventDelete` | `string` | An event is deleted. Sends its `id` |
| `viewChange` | `'month' \| 'week' \| 'day' \| 'list'` | The view changes |
| `dateChange` | `Date` | The date shown changes |

| Option in `config` | Default | |
| --- | --- | --- |
| `defaultEventDuration` | `30` | Length of a new event, in minutes |
| `firstDayOfWeek` | `0` | 0 is Sunday, 1 is Monday |
| `businessHours` | Monday to Friday, `09:00` to `17:00` | Highlighted in the week and day views: `{ daysOfWeek, startTime, endTime }` |

An event needs `id`, `title`, `start` and `end`. It can also have `description`, `allDay`, `backgroundColor`, `textColor` and your own `data`.

## Theme

Set `color-scheme` once for your app, and change a colour by setting its variable:

```css
:root {
  color-scheme: light dark;            /* follow the device; or light, or dark */
  --beez-scheduler-primary: #0f766e;
}
```

**Using PrimeNG 21 or Optimus UI?** They are not required, but the scheduler can follow their theme. Add the mapping after your own styles in `angular.json`:

```json
"styles": ["src/styles.scss", "node_modules/@beez365/scheduler-core/dist/mappings/primeng.css"]
```

## Contributing

To build and test the library, see the [repository README](https://github.com/beez365-labs/scheduler#angular) and [CONTRIBUTING.md](https://github.com/beez365-labs/scheduler/blob/main/CONTRIBUTING.md).

## Licence

MIT, copyright BEEZ365 Pty Ltd. Provided as is, without warranty of any kind. Use it at your own risk.

Made by [BEEZ365](https://www.beez365.com/tools/scheduler/?utm_source=npm&utm_medium=referral&utm_campaign=scheduler).
