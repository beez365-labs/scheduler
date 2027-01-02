# Changelog

All notable changes to the scheduler will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.6.0] - 2027-01-02

**Repeating events,** in both versions, and the scheduler is now a **beta** ([decision 38](docs/decisions/DECISIONS.md#38-beta-with-060)).

**If your app has events already:** nothing changes until you give an event a `repeat` rule, or people choose "Repeat" in the dialog. New and changed events can then have a `repeat` field, so store it. Without `seriesChange` (`onSeriesChange`), events that repeat open to read.

### Added
- Core: `occurrencesBetween`, `lastOccurrence` and `expandRepeating`, the rules for repeating events ([decision 37](docs/decisions/DECISIONS.md#37-how-repeating-events-work))
- **Repeating events are shown,** in every view of both versions: give one event a rule, `repeat`. A sign marks them, and screen readers hear "repeats"
- **"Repeat" in the dialog,** for a new event and for one that doesn't repeat yet: every few days, weeks or months, on chosen days of the week, with an end or without. A sentence says the rule, with the last day
- **Change or delete a series:** the dialog asks "Only this one", "This one and all after it" or "All of them". Your app gets everything to save together in `seriesChange` (`onSeriesChange`), and `applySeriesChange` puts it in your list. Without it, these events open to read
- **Move a series** with the mouse or the keyboard, and change its length: the same question comes after it, with "Undo" in the message
- Core: `changeSeries` and `deleteFromSeries`, for only one event of a series, one and all after it, or all. They say everything that an app saves together
- Angular: `recurring` and `recurrencePattern` are marked as old. They never did anything

### Fixed
- A click in the dialog in the first moment after a drag was ignored. A person is hardly that quick, an automatic test is

## [0.5.0] - 2027-01-02

**Drag and drop,** in both versions: move events, make them longer or shorter, and drag to add one. Moving works with the keyboard too. Still an alpha.

**If your app already uses `eventUpdate` (`onEventUpdate`):** it now also comes after a move. Dragging is on when people can change events; `dragging: false` switches it off.

### Added
- **Move events with the mouse,** in month, week and day, and the long events above the hours. Pull the lower edge of an event, or the right edge of a long one, to change its length. Escape stops ([decision 36](docs/decisions/DECISIONS.md#36-how-drag-and-drop-works))
- **Move events with the keyboard:** M on an event, then the arrow keys. Shift makes it longer or shorter, Enter saves, Escape stops. A screen reader says every new place
- **Add an event by dragging,** over empty times or over days of the month. The dialog opens with that start and end
- "Undo" in the message after a move
- `eventDrop` and `eventResize` (`onEventDrop`, `onEventResize`) are back, and now work
- `allowChange`: the app can refuse a place for an event, while it moves and in the dialog
- `editable: false` on an event locks it. The options `dragging` and `dragStep`
- Core: the rules for all of this, such as `moveByDays`, `moveToTime`, `resizeToTime`, `timesBetween` and `daysBetween`

## [0.4.1] - 2026-12-28

### Fixed
- The dialog keeps a time as it was typed. It changed 10:10 to 10:00 and 10:15 to 10:30 before ([#12](https://github.com/beez365-labs/scheduler/issues/12)). The arrows of a time field now move by one minute. A new event still starts on a half hour
- Angular: when a date or time is empty, the dialog says so. It saved the old time before
- Core: `validateEvent` takes a date that can't be read as missing
- The small time in an event is easier to read: a little larger in both versions, and no longer faded in Angular

## [0.4.0] - 2026-12-28

The scheduler for **React**: `@beez365/scheduler-react`, new, with the same views, dialog and keys as the Angular version. In both versions, events can be opened with the keyboard and with one click, and long events are bars above the hours. Still an alpha.

**If you use 0.3 with Angular:** `eventClick` now comes after one click, not two. `config` still works; its new name is `options`.

### Added
- `@beez365/scheduler-react`, for React 19: the month, week, day and list views, a dialog that waits until the app has saved ([decision 32](docs/decisions/DECISIONS.md#32-the-react-dialog-waits-for-the-app-when-saving)), messages, tooltips, light and dark. No UI kit and no other packages than the core
- `mantle.css`: the scheduler follows the theme of a Mantle UI 10 app ([decision 35](docs/decisions/DECISIONS.md#35-mantlecss-follows-mantle-ui-10))
- A React demo, on its own and next to Mantle UI, and a [guide](docs/guide/USING_THE_SCHEDULER.md) with every key for both versions
- An existing event can be opened with the keyboard: Tab goes from a day or time to its events, Enter or Space opens one, and Escape goes back. In the list view, Up, Down, Home and End move between events
- Angular: the inputs `view`, `currentDate` and `options`, the names that React will use too ([decision 29](docs/decisions/DECISIONS.md#29-the-same-names-in-both-versions-angular-gets-the-missing-ones))
- An "Add event" button in the toolbar, when the scheduler is editable. It uses the day or time that is chosen
- `dateSelect` works: a click on a day or a time, or Space, sends what was chosen and opens nothing ([decision 31](docs/decisions/DECISIONS.md#31-dateselect-tells-the-app-what-was-chosen-and-opens-nothing)). `selectable` switches it off
- Week and day: whole-day events, and events of 24 hours or more, are bars in a row above the hours, over all their days ([decision 34](docs/decisions/DECISIONS.md#34-long-events-are-bars-above-the-hours)). Before, they were drawn on their first day only, from top to bottom
- Core: `layoutLongEvents`, `daySegments`, `isLongEvent`, `eventDays`, `nextBarFocus` and the labels for long events
- Core: `eventChangeMessage`, the words of the messages
- Core: `itemsInPeriod`, the events of a period by time
- Core: `daySelection`, `slotSelection` and `slotSelectionAnnouncement`
- Core: `eventKeyAction`, `nextListFocus`, `listEventLabel` and `eventListLabel`, with shared behaviour scenarios for them

### Changed
- One click opens an event, in every view. It took a double-click before ([decision 30](docs/decisions/DECISIONS.md#30-one-click-opens-an-event)). `eventClick` is sent once each time, also from the list view and the keyboard
- The grids' spoken help explains the new keys
- A new `config` or `options` value no longer sets the events back to the `events` input

### Removed
- Angular: the dashed box "Double-click to create new event" in the list view. The "Add event" button does the same, also with the keyboard and on a phone

### Deprecated
- Angular: `config`. Use `options`, and the `height`, `editable` and `selectable` inputs. It works until 1.0

### Fixed
- Week and day: an event that goes past midnight shows on both days
- Week: the day names stay above their days, in a narrow window and in an app without `box-sizing: border-box`
- `editable`, `selectable` and `height` inside `config` work, and `editable` and `selectable` can change after the start
- Month: the weekday names stay above their days in a narrow window, and all columns are equally wide
- List: events are in time order
- The demo download has the licence texts of everything in it, in `LICENSES.txt`
- Demo: on a phone, the side menu starts closed and no longer covers its own button
- Screen readers: the weekday names are part of the month's grid, and the half hours in week and day have a row label
- Focus is no longer lost when an event is deleted or moved to another day: it goes to the event's new place, or to the day or time it was in

## [0.3.1] - 2026-12-27

Corrects the npm pages. The scheduler itself works as in 0.3.0.

### Added
- The release attaches `scheduler-demo-<version>.zip`, the demo built to work under any path, with a `version.json`; beez365.com serves it at `/tools/scheduler/demo/` (`npm run bundle:demo`)

### Fixed
- The Angular package's npm page: an install command, an example, the API and what is not supported yet, in place of the Angular CLI's standard text. It no longer mentions drag and drop, which isn't built, or PrimeNG, which isn't needed
- The Angular package's npm page says that an early version used PrimeNG, and that the scheduler no longer uses or needs it

## [0.3.0] - 2026-12-17

First public release, an **alpha**: `@beez365/scheduler-core` and `@beez365/scheduler-angular`. Month, week, day and list views; create, edit and delete events; keyboard navigation; the BEEZ theme in light and dark; no UI kit needed. The API may still change before 1.0.

### Added
- Release workflow: a version tag checks that every package and the changelog agree, builds and tests, publishes the core and Angular to npm with trusted publishing, and creates the GitHub release (`docs/development/RELEASING.md`)
- A `LICENSE` file in both published packages
- `layoutOverlaps` in the core: the calendar layout for events that overlap in time
- **Dark mode.** The BEEZ theme has light and dark values and follows the page's CSS `color-scheme`: light, dark, or the device's setting (decision 19). The demo has a Light / Dark / Device switch that remembers the choice
- `@beez365/scheduler-core/mappings/primeng.css`: the scheduler follows a PrimeNG 21 or Optimus UI theme, including its dark mode (decision 20)
- Contrast tests: 44 text and background pairs meet WCAG AA in light and dark
- A CI check that fails on any hard-coded colour in the components
- `THIRD_PARTY_NOTICES.md` for the Aura colours (MIT)
- The scheduler's own controls, with no UI kit (decision 18): button, dialog (on the native `<dialog>`), tooltip, toasts and inline SVG icons, exported for apps that want them
- `SchedulerToastService`: the scheduler's toasts, also sent to `notifications$` so an app can show them in its own toasts (`showBuiltIn.set(false)`)
- The core holds the scheduler's theme variables (`--beez-scheduler-*`) and ships `theme.css`; the components add them to the page once
- The core now also holds the toolbar periods (previous, next, titles) and a scheduler state reducer, timeline event placement, event validation, and the screen-reader labels and announcements, with a locale for dates and times; the Angular components use them
- `@beez365/scheduler-core` now holds the date maths, the month grid, the timeline days and slots, and keyboard navigation for the month, week and day views; the Angular views use it
- Shared behaviour scenarios in `@beez365/scheduler-core/testing`, run by the core tests and against the Angular components
- `@beez365/scheduler-core`, the framework-free package that the Angular and React versions will share; it holds no logic yet
- `npm run version:set -- <version>` sets one version on every package
- Keyboard navigation for the month, week and day views: arrow keys, Home/End, Page Up/Down, Enter to add an event, Space to select (month); one Tab stop per view; visible focus outline; `navigateToDate` output on both views
- Spoken labels for timeline slots, including events that start in them
- Visible style for the selected day
- Enhanced event dialog UX with improved toggle buttons and layout
- Compact segmented control style for event type selection
- Inline color picker controls for better space utilization
- Smooth transitions between timed and all-day event modes

### Changed
- The theme's colours come from Aura (MIT), with the BEEZ violet as the primary colour (it was blue)
- Errors are always shown in the error colour, inline and as toasts, whatever their severity; titles name the kind of error ("Connection Error"), not the severity ("Warning")
- New events use the theme's colours, so they follow light and dark mode; the dialog's colour pickers give an event its own, and "Use theme colours" takes them off
- **Breaking:** PrimeNG and PrimeIcons are no longer needed or used. PrimeNG 22 is under the commercial PrimeUI licence, so the scheduler now brings its own controls. Apps no longer need `<p-toast>` or `MessageService` for the scheduler's messages
- The delete confirmation puts focus on Cancel, the safe choice for an action that cannot be undone
- Scripts are named action, then package: `build:core`, `build:angular`, `build:angular-demo`, `start:angular-demo` (and `:fast`), `pack:angular`. The Angular CLI demo project is now `angular-demo`, built into `dist/angular-demo`. Removed the old aliases `build:lib`, `watch:lib`, `pack`, `build:demo`, `start:fast` and `publish:lib`; `npm start` still runs the Angular demo
- **Breaking:** view names are plain: `'month'`, `'week'`, `'day'`, `'list'` (they were `'dayGridMonth'`, `'timeGridWeek'`, `'timeGridDay'`, `'listWeek'`)
- **Breaking:** `SchedulerConfig` keeps only the options that work: `editable`, `selectable`, `height`, `defaultEventDuration`, `businessHours`, `firstDayOfWeek`. Removed because nothing read them: `defaultView`, `headerToolbar`, `slotMinTime`, `slotMaxTime`, `slotDuration`, `snapDuration`, `weekends`, `locale`, `timeZone`, `dateFormat`, `timeFormat`, `showNonCurrentDates`, `fixedWeekCount`, `aspectRatio`, `theme`, `customCss`. They return when they are built
- **Breaking:** removed the `eventDrop` and `eventResize` outputs, the `EventDropInfo` and `EventResizeInfo` types, and `EventService.handleEventDrop` and `handleEventResize`: nothing emitted or called them. They return with drag and drop, planned for 1.0
- One announcer: `AccessibilityService.announce` now speaks through `AnnouncementService`, so the page has one set of live regions (it had two that could talk over each other)
- `businessHours.daysOfWeek` now decides which days are highlighted in the week and day views (it was ignored there)
- `SchedulerConfig.firstDayOfWeek` is typed `0` to `6` (`WeekStart`) instead of any number
- The repository is an npm workspace: the library moved to `packages/angular` and the demo to `demos/angular`; CI builds and tests each package
- The demo imports the library from one place, so it no longer loads two copies of the error and notification services
- **Breaking:** renamed the package to `@beez365/scheduler-angular`, the component to `<beez-scheduler>` and the module to `BeezSchedulerModule`
- Upgraded to Angular 22 and PrimeNG 22; `@angular/cdk` is now a peer dependency
- Replaced large toggle buttons with compact pill-style design
- Unified date controls within single form section
- Improved visual hierarchy and reduced interface noise
- Enhanced mobile responsive design for toggle controls

### Fixed
- **Height.** `height` is now applied: week, day and list are exactly that height and scroll inside; the month view grows to show every week, with `height` as its minimum. Before, the content box ignored it and every view grew to its content. The layout no longer depends on `flex: 1` or `height: 100%` inside boxes without a fixed height, which Safari rendered empty or short
- Event dialog: one scrollbar (the dialog body), with the header and buttons always visible
- A new `height` after start-up is applied (before, only the first value counted)
- Week and day stop at the length of a whole day, so a very tall scheduler shows no empty space after the last slot
- Demo: the scheduler fills the window; every view uses the space left under the toolbar (month grows to show every week), and the page no longer scrolls by 40px
- In Inline mode, success, info and warning messages appear inline above the scheduler, not as toasts: `ErrorHandlerService.setDisplayMode` now sets one display mode for every message
- Events at the same time sit side by side in the week and day views, instead of on top of each other (`layoutOverlaps` in the core)
- Success, info and warning toasts close by themselves again, including the toasts after saving or deleting an event
- The demo's dev server no longer serves an old copy of the core after it is rebuilt ("does not provide an export named …"): the core is excluded from Vite's pre-bundling
- Previous and next in the month view no longer skip a month from the 29th, 30th or 31st (31 January now goes to February, not 3 March)
- The list view title shows the first day of the week (it showed the current date)
- The week and list titles, the toolbar buttons and the list view's events follow `firstDayOfWeek`
- Only the slot that holds the current time is highlighted (two slots could be)
- Business hours that start or end on the half hour are shown correctly
- Day labels for screen readers use the same English (US) format as the rest of the scheduler (they used the browser's language for the date only)
- The month view's column headers now follow `firstDayOfWeek` (they always showed Sunday first)
- The week view now starts on `firstDayOfWeek` (it always started on Sunday)
- Month view: Page Up and Page Down moved two months, because keys were handled twice
- Month view: changing month from the keyboard did not update the toolbar title
- Toolbar and dialog buttons disappeared with PrimeNG 22 until templates were migrated

### Technical
- Maintained backward compatibility with existing API
- Optimized component performance and memory usage
- Improved state management for event type switching
