# Using the scheduler

What people can do with it, and how to give it your colours. It is the same for [Angular](../../packages/angular/README.md) and [React](../../packages/react/README.md); how to add it to your app is on those pages.

## The four views

| View | What it shows |
| --- | --- |
| Month | Every day of the month, with its events |
| Week and day | The hours, from midnight to midnight. They open near the current time. Business hours are highlighted, and events at the same time are side by side |
| List | The events of a week, by time |

**Long events.** In week and day, whole-day events and events of 24 hours or more are bars in a row above the hours, over all their days. After three rows it scrolls. A shorter event that goes past midnight shows a part on both days.

## With the mouse or a finger

| To do this | Do that |
| --- | --- |
| Open an event | Click or tap it |
| Add an event | "Add event" in the toolbar, double-click a day or time, or drag over empty times or days |
| Choose a day or time | Click or tap it. Your app is told, and "Add event" uses it |

## With the keyboard

| Where | Key | What it does |
| --- | --- | --- |
| Month | Arrow keys | Move by a day or a week |
| | Home, End | First or last day of the week |
| | Page Up, Page Down | Previous or next month; with Shift, year |
| Week and day | Arrow keys | Move by half an hour or a day |
| | Home, End | First or last day shown; with Ctrl, first or last time |
| | Page Up, Page Down | Previous or next week or day |
| A day or time | Enter | Add an event |
| | Space | Choose it |
| | Tab | Go to its events |
| An event | Enter or Space | Open it |
| | Escape | Go back to its day or time |
| | M | Start to move it (month, week and day) |
| While an event moves | Arrow keys | Week and day: 15 minutes or a day. Month: a day or a week. Long events: a day |
| | Shift + Up, Down | Make it shorter or longer (week and day) |
| | Enter | Save |
| | Escape, Tab | Stop. Nothing changes |
| Long events | Arrow keys, Home, End | Move between them. Tab reaches them before the hours |
| List | Up, Down, Home, End | Move between events |
| A dialog | Escape | Close it without saving |

One day or time is in the Tab order, with its own events, so nobody has to go through a whole month with Tab. Focus goes back to the event when its dialog closes, or to its day or time when the event was deleted.

## Moving events

**With the mouse:** drag an event to another place. Escape stops.

- Week and day: to another day or time, in steps of 15 minutes. Pull its lower edge to make it longer or shorter. Near the upper or lower edge, the hours scroll.
- Long events above the hours: to other days. Pull the right edge to change the last day.
- Month: to another day. The time stays. Change the length in the dialog.

**A new event:** drag over empty times in week and day, or over empty days in the month for a whole-day event. The dialog opens with that start and end, and nothing is saved until you press Save. With the keyboard, Enter on a day or time adds an event.

**With the keyboard:** press M on an event. A frame shows the new place, and a screen reader says it after every step. Nothing is saved until you press Enter. The message after it has "Undo".

- An event keeps its length, and stays in the days that are shown.
- An app can refuse a place, such as a day off. Then the frame is red and says why.
- An app can lock an event. It opens to read, but does not move.
- On a phone or tablet, open the event and change its day and time there.
- **When saving fails:** in React, `onEventUpdate` can return a promise. When it fails, the event goes back and the message says why. Angular outputs have no answer, so give the scheduler your unchanged list again, as a new array:

  ```ts
  async onUpdate(event: SchedulerEvent) {
    try {
      await this.api.save(event);
      this.events = this.events.map(e => (e.id === event.id ? event : e));
    } catch {
      this.events = [...this.events]; // The event goes back to its old place.
    }
  }
  ```
- **How many events:** give the scheduler the events of the period shown, about 300 at most. More work too, but moving them gets slower.

## Repeating events

Give the scheduler **one** event with a rule. `start` and `end` are those of the first one, and every view shows all of them:

```ts
{ id: 'training', title: 'Training', start, end, repeat: { unit: 'week', days: [1, 3], count: 12 } }
```

| In `repeat` | |
| --- | --- |
| `unit` | `'day'`, `'week'` or `'month'` |
| `every` | 2 for every second day, week or month. 1 without it. Weeks are counted from Monday |
| `days` | For weeks: the days of the week, 0 is Sunday |
| `until` or `count` | The last day, or how many times. Without them it never ends |
| `except` | Days that are left out |

- An event on the 31st of every month is on the last day of a shorter month.
- `eventClick` (`onEventClick`) gives the one that was opened, with its own `id`. `seriesId` is the `id` of your event, and `occurrence` its start by the rule.
- People choose the rule under "Repeat" in the dialog. Your app gets one event with `repeat` in `eventCreate` or `eventUpdate`, and saves it like every other event.
- `allowChange` is asked about the first event of a series, not about each one.

**When people change, move or delete one,** the scheduler asks: only this one, this one and all after it, or all of them. Your app then gets one `seriesChange` (`onSeriesChange` in React) with everything to save together:

| In the change | |
| --- | --- |
| `update`, `create`, `delete` | Events to change, events to add, and the `id` of events to delete. Save all of it or nothing |
| `action`, `scope` | `'update'` or `'delete'`, and `'one'`, `'following'` or `'all'` |
| `seriesId`, `occurrence` | The series, and the start of the one that was open |

```ts
onSeriesChange(change: SeriesChange) {
  this.events = applySeriesChange(this.events, change);
}
```

- `eventUpdate`, `eventDrop` and `eventResize` don't come for these events. "Undo" after a move sends a second `seriesChange`, which takes the first one back. It needs the `id` of the added event, so save that `id`, or people see that it can't be undone.
- Without `seriesChange`, events that repeat open to read.
- "Only this one" leaves the day out of the series, and adds an event of its own with `seriesId` and `occurrence`. Keep both fields: "All of them" deletes these events too. If your app gives only the events of some weeks, delete the others by their `seriesId`.
- Events that were changed alone stay as they are when people change all the others.
- A new day moves every event of the series by as many days.

## Colours

The scheduler has its own theme, light and dark. It follows the page's CSS `color-scheme`:

```css
:root { color-scheme: light dark; }   /* follow the device; or light, or dark */
```

**Your own colours.** Set a variable, and only the scheduler changes:

```css
:root {
  --beez-scheduler-primary: #0f766e;
  --beez-scheduler-event-background: #1d4ed8;
}
```

All variables are in [`theme.ts`](../../packages/core/src/theme.ts). One event gets its own colour with `backgroundColor` and `textColor`.

**Next to a UI kit.** The scheduler needs none, but it can follow the theme of one. Load one small file after the kit's theme:

| Your app uses | File |
| --- | --- |
| Mantle UI 10 (React) | `@beez365/scheduler-core/mappings/mantle.css` |
| PrimeNG 21 or Optimus UI (Angular) | `@beez365/scheduler-core/mappings/primeng.css` |

**Contrast.** The text and background colours of the scheduler's own theme are tested for WCAG AA. With a kit's theme, the contrast is that of the theme: some Mantle UI themes have light main colours that are hard to read as text. Check the theme you choose.

## What it doesn't do yet

Rows for people or rooms, other languages, and time zones other than the browser's. What is planned is in the [roadmap](../planning/PROJECT_ROADMAP.md).
