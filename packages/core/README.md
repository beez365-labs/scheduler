# @beez365/scheduler-core

> **Beta (0.6.0).** Ready to be used in an app. Names in the API can still change before 1.0: see the [changelog](https://github.com/beez365-labs/scheduler/blob/main/CHANGELOG.md), and tell us what surprises you in an [issue](https://github.com/beez365-labs/scheduler/issues).

The framework-free logic behind `@beez365/scheduler-angular` and `@beez365/scheduler-react`: dates, grids, keyboard navigation, event layout, validation and accessibility text. Plain TypeScript, no DOM, no dependencies.

You don't normally install this package yourself: it comes with the Angular or React package.

See the [package architecture](../../docs/architecture/PACKAGE_ARCHITECTURE.md).

## What it has

| Module | Functions |
|---|---|
| Dates | `startOfDay`, `isSameDay`, `isSameMonth`, `addDays`, `addMonths` (keeps the day, or the last day of a shorter month), `startOfWeek`, `weekdayColumn`, `daysInMonth`, `dateKey`, `parseDateKey`, `weekdayNames` (with a locale) |
| Month grid | `buildMonthGrid` (whole weeks around a month, any first day of the week), `itemsOnDay` |
| Timeline | `timelineDays` (the day, or the week from any first day), `timeSlots`, `slotIndexAt`, `parseTime`, `isDayShown` |
| Keyboard navigation | `nextMonthFocus`, `monthFocusAfterChange`, `nextTimelineFocus`, `timelineFocusAfterChange`: where focus goes for each key, and whether the view has to change period |
| Periods and state | `stepPeriod`, `periodRange`, `periodTitle`, `periodStepLabel` (toolbar titles and buttons), `schedulerReducer` (view and date, for Angular services and React `useReducer`) |
| Timeline layout | `itemsStartingInSlot`, `itemsInSlot`, `eventBox` (top and height in pixels), `isBusinessSlot`, `isCurrentSlot`, `roundToNearestMinutes` |
| Moving | `moveByDays`, `moveToTime`, `resizeToTime`, `timesBetween`, `daysBetween`, and what a key or a place of the mouse means |
| Repeating events | `occurrencesBetween`, `lastOccurrence`, `expandRepeating`, `repeatSentence`, `changeSeries`, `deleteFromSeries`, `undoSeriesChange`, `applySeriesChange` |
| Validation | `validateEvent` (issues with a code, the fields and a message), `isEventValid` |
| Labels and announcements | `dayLabel`, `eventLabel`, `slotLabel`, `monthGridLabel`, `timelineGridLabel`, `eventCountLabel`, time and date formats, and the announcement texts. Each takes a locale for dates and times (English, US, by default) |
| `@beez365/scheduler-core/testing` | The shared behaviour scenarios that the Angular and React tests run ([decision 16](../../docs/decisions/DECISIONS.md)) |

Everything works in local time, compares dates by value, and never changes the dates it is given.

## Develop

```bash
npm run build:core   # compile to packages/core/dist
npm run test:core              # run the tests with Vitest
npm run test:core:timezones    # run them in four time zones, to catch daylight-saving bugs
```

## Licence

MIT, copyright BEEZ365 Pty Ltd.
