# Scheduler for Angular

A free, MIT-licensed scheduler component for Angular 22: month, week, day and list views, create, edit and delete dialogs, and light and dark themes. It brings its own controls, so it needs no UI kit.

An early version used PrimeNG. We decided not to rely on it, so the scheduler no longer uses or needs it.

> **Beta.** Ready to be used in an app. Names in the API can still change before 1.0: see the [changelog](https://github.com/beez365-labs/scheduler/blob/main/CHANGELOG.md), and tell us what surprises you in an [issue](https://github.com/beez365-labs/scheduler/issues).

[Live demo](https://www.beez365.com/tools/scheduler-angular/demo/) · [Source](https://github.com/beez365-labs/scheduler) · [Roadmap](https://github.com/beez365-labs/scheduler/blob/main/docs/planning/PROJECT_ROADMAP.md)

## Install

```bash
npm install @beez365/scheduler-angular @angular/cdk
```

It needs Angular 22 (`core`, `common`, `forms` and `platform-browser`) and `@angular/cdk` 22. `@beez365/scheduler-core`, the framework-free logic, is installed with it.

## Example

```typescript
import { Component } from '@angular/core';
import { SchedulerComponent, SchedulerEvent, SchedulerOptions } from '@beez365/scheduler-angular';

@Component({
  selector: 'app-calendar',
  imports: [SchedulerComponent],
  template: `
    <beez-scheduler
      [events]="events"
      [options]="options"
      height="600px"
      (eventCreate)="onCreate($event)"
      (eventUpdate)="onUpdate($event)"
      (eventDelete)="onDelete($event)">
    </beez-scheduler>
  `,
})
export class CalendarComponent {
  options: Partial<SchedulerOptions> = { firstDayOfWeek: 1, defaultEventDuration: 60 };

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
- **Create and edit:** use the "Add event" button, double-click a day or a time, or drag over empty times or days, to add an event, and click an event to change or delete it. Events that overlap sit side by side.
- **Keyboard:** in the month, week and day views, arrow keys, Home and End, Page Up and Page Down move between days and times, and Enter adds an event. Tab goes to the events of that day or time, Enter opens one and Escape goes back. In the list, Up and Down move between events and Enter opens one.
- **Long events:** in week and day, whole-day events and events of 24 hours or more are bars above the hours, over all their days. Tab reaches them before the hours, and the arrow keys move between them.
- **Move events:** drag them, pull their edge, or press M on an event and use the arrow keys. With Undo, and your app can refuse a place.
- **Repeating events:** every few days, weeks or months, on chosen days of the week, with an end or without. People change, move or delete only one, one and all after it, or all.
- **Every key** is in the [guide](https://github.com/beez365-labs/scheduler/blob/main/docs/guide/USING_THE_SCHEDULER.md).
- **Screen readers:** days, times and events have spoken labels, and changes are announced.
- **Light and dark:** follows the page's CSS `color-scheme`. The theme's text and background colours are tested for WCAG AA contrast.

## What it doesn't do yet

- Two schedulers on one page that show different things: they share the date, view and events
- Rows for people, rooms or equipment
- Time zones other than the browser's, or languages other than English

What comes next is on the [roadmap](https://github.com/beez365-labs/scheduler/blob/main/docs/planning/PROJECT_ROADMAP.md).

## API

| Input | Type | Default | |
| --- | --- | --- | --- |
| `events` | `SchedulerEvent[]` | `[]` | Pass a new array to change what is shown |
| `view` | `'month' \| 'week' \| 'day' \| 'list'` | `'month'` | The view to show. People can still change it |
| `currentDate` | `Date` | Today | The date to show. People can still move on |
| `options` | `Partial<SchedulerOptions>` | `{}` | See the options below |
| `height` | `string \| number` | `'auto'` | Exact height of the week, day and list views, which scroll inside it. The month view uses it as a minimum |
| `editable` | `boolean` | `true` | `false` stops people creating, changing and deleting events. `eventClick` and `dateSelect` still work, so you can show your own form |
| `selectable` | `boolean` | `true` | `false` stops `dateSelect` |
| `allowChange` | `(event, { start, end }) => boolean \| string` | | May this event be in this place? The answer is `true`, `false`, or a sentence that says why not, such as "This is a day off." Asked at every step while an event moves, and when the dialog saves a new time |

`config` is the old name of `options`. It works until 1.0.

| Output | Sends | When |
| --- | --- | --- |
| `eventClick` | `SchedulerEvent` | An event is opened: with one click, or with Enter or Space |
| `eventCreate` | `SchedulerEvent` | A new event is saved. Its `id` is already set |
| `eventUpdate` | `SchedulerEvent` | An event is changed, in the dialog or by moving it |
| `eventDrop`, `eventResize` | `{ event, previous }` | After `eventUpdate`, when an event was moved or got another length outside the dialog. Save in `eventUpdate`, not here. `previous` is the event before, to put it back when saving fails |
| `eventDelete` | `string` | An event is deleted. Sends its `id` |
| `seriesChange` | `SeriesChange` | Events that repeat are changed, moved or deleted. Save everything in `update`, `create` and `delete` together, or use `applySeriesChange(events, change)`. Without it, these events open to read |
| `dateSelect` | `{ start: Date; end: Date }` | A day or a time is chosen, with one click or Space. A day is from midnight to midnight; a time has the length of a new event. It opens nothing |
| `viewChange` | `'month' \| 'week' \| 'day' \| 'list'` | The view changes |
| `dateChange` | `Date` | The date shown changes |

| Option in `options` | Default | |
| --- | --- | --- |
| `defaultEventDuration` | `30` | Length of a new event, in minutes |
| `firstDayOfWeek` | `0` | 0 is Sunday, 1 is Monday |
| `businessHours` | Monday to Friday, `09:00` to `17:00` | Highlighted in the week and day views: `{ daysOfWeek, startTime, endTime }` |
| `dragging` | `true` | `false` switches off dragging, and moving events with the keyboard. People can still use the dialog |
| `dragStep` | `15` | The step for dragging, in minutes |

An event needs `id`, `title`, `start` and `end`. It can also have `description`, `allDay`, `backgroundColor`, `textColor`, `editable`, `repeat` and your own `data`. `editable: false` locks an event: it opens to read, and nothing else. `repeat` is a rule, such as `{ unit: 'week', days: [1, 3], count: 12 }`: see the [guide](https://github.com/beez365-labs/scheduler/blob/main/docs/guide/USING_THE_SCHEDULER.md#repeating-events).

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

Made by [BEEZ365](https://www.beez365.com/tools/scheduler-angular/?utm_source=npm&utm_medium=referral&utm_campaign=scheduler).
