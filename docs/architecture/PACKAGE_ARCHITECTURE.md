# Package architecture: one core, two frameworks

*Status: **approved** 15 December 2026. Theming has since moved on: decisions 19 and 20 replace the theming parts below where they differ. Decisions 27 to 32 set the design of the React version. P2 is approved on condition that drag and drop is built before 1.0.*

The scheduler is moving from a single Angular library to three packages: a framework-free core with the scheduling logic, and thin Angular and React layers that render it. This document sets the design. The [decision log](../decisions/DECISIONS.md) records why.

## Goals

1. **One behaviour, two frameworks.** The same date, the same key and the same event give the same result in Angular and in React, because the logic exists once.
2. **Nothing breaks on the way.** The Angular version keeps passing its 134 tests at every step, and its demo keeps working.
3. **The same public API in both frameworks,** name for name, so the documentation maps one to one.
4. **Only promise what works.** The public API contains features that are implemented; ideas live in the roadmap's backlog, not in the types.

## Packages

```mermaid
flowchart BT
  core["<b>@beez365/scheduler-core</b><br/>plain TypeScript, no dependencies<br/>dates · grids · navigation · layout · labels"]
  ng["<b>@beez365/scheduler-angular</b><br/>Angular 22, Angular Aria, CDK<br/>&lt;beez-scheduler&gt;"]
  react["<b>@beez365/scheduler-react</b><br/>React, no UI kit<br/>&lt;Scheduler /&gt;"]
  ngapp["Angular apps"]
  reactapp["React apps"]
  ng --> core
  react --> core
  ngapp --> ng
  reactapp --> react
```

| Package | Contains | Depends on | Built and tested with |
|---|---|---|---|
| `@beez365/scheduler-core` | Logic only: no DOM, no framework | Nothing (browser `Date` and `Intl`) | TypeScript compiler, Vitest |
| `@beez365/scheduler-angular` | Angular components, services and the dialogs | core, Angular, Angular Aria, CDK | ng-packagr, Karma (as today) |
| `@beez365/scheduler-react` | React components and the dialogs, and one `styles.css`. The theme's colours are added at run time, as in Angular | core, React | TypeScript compiler, Vitest in Chrome |

Developers install one package, Angular or React; the core comes with it as a normal dependency.

### Repository layout

```text
scheduler/
├── package.json           npm workspaces: packages/*
├── angular.json           Angular CLI workspace (library + Angular demo)
├── packages/
│   ├── core/              @beez365/scheduler-core
│   ├── angular/           @beez365/scheduler-angular
│   └── react/             @beez365/scheduler-react
├── demos/
│   ├── angular/
│   └── react/
├── docs/
│   ├── concepts/          written once: events, views, keyboard, accessibility, options
│   ├── angular/           getting started with Angular
│   ├── react/             getting started with React
│   ├── architecture/      this document
│   └── decisions/         the decision log
└── .github/workflows/ci.yml   one job per package
```

## What goes where

The rule: **if it computes something, it goes in the core; if it touches the DOM, the framework or a UI kit, it stays in the framework package.**

| Area | Core | Framework package |
|---|---|---|
| Event model (`SchedulerEvent`) and options | Types and defaults | Re-exports them |
| Dates | Start of day, same day or month, add days and months with clamping, week start (`firstDayOfWeek`) | – |
| Month view | The grid of weeks and days, which days belong to the month, events per day | Renders the grid |
| Week and day views | Days shown, time slots, which events start in a slot, event position and height | Renders the timeline, scrolls it |
| Keyboard navigation | "Given this date or slot and this key, where does focus go, and does the period change?" | Listens for keys, moves browser focus after render |
| Scheduler state | A reducer: view, current date, previous, next, today, go to date | Holds the state: a service or signals in Angular, `useReducer` in React |
| Validation | Event rules: title required, end after start, all-day handling | Shows the errors in the dialog |
| Accessibility text | Every label and announcement, as strings | Live region in the DOM, ARIA attributes |
| Dialogs, toasts, toolbar, buttons | – | Built in each package on accessible behaviour that exists: the CDK in Angular, the browser's own `<dialog>` in both (decisions 18 and 27) |
| Styles and theme | One shared stylesheet: class names and the `--beez-scheduler-*` variables, which follow the PrimeNG or PrimeReact theme (see [Theming](#theming)) | Uses only those variables; PrimeNG and PrimeReact parts follow the theme themselves |

The core is **pure functions plus one reducer**. It holds no state and starts no timers, so the same inputs always give the same outputs, and its tests need no browser.

### Theming

*Decisions 19 and 20, replacing the PrimeNG-only design of decision 17. Decision 17's rules stay.*

The scheduler has its **own theme**, the BEEZ theme, with a light and a dark mode. It needs no UI kit. Apps that use a Prime-family kit can add a **theme mapping** so the scheduler follows their kit's preset instead.

```mermaid
flowchart LR
  beez["Core: BEEZ theme<br/><code>--beez-scheduler-*</code><br/>light and dark values<br/>(from MIT Aura 2.0.3)"] --> ng["Angular components"]
  beez --> react["React components"]
  mode["Page <code>color-scheme</code><br/>light, dark, or follow device"] -.-> beez
  map["Optional mapping<br/><code>primeng.css</code> (Optimus, PrimeNG 21)<br/><code>mantle.css</code> (Mantle UI 10)"] -.-> beez
  app["App overrides<br/>(optional)"] -.-> beez
```

**The rules:**

1. **The core holds the BEEZ theme:** every `--beez-scheduler-*` variable the components use (surfaces, borders, text, primary, today, selection, focus ring, event defaults, and the error, warning, success and info colours), each with a light and a dark value through CSS `light-dark()`. The values start from the MIT Aura 2.0.3 preset, with the BEEZ brand colours.
2. **The page's `color-scheme` picks the mode:** `light`, `dark`, or `light dark` to follow the device. This is standard CSS, so switching is instant and needs no code in the scheduler.
3. **Components use only `--beez-scheduler-*` variables.** No colour is written in component code; a CI check fails on a hard-coded colour.
4. **Theme mappings are optional CSS files** that point the scheduler's variables at a kit's own, for example `--beez-scheduler-primary: var(--p-primary-color)`. The browser resolves them while styling, as it does for any theme: no JavaScript and no runtime cost. `primeng.css` came with B3b, `mantle.css` with the React package (decision 35).
5. **Apps can adjust the scheduler alone** by setting any `--beez-scheduler-*` variable; the theme's rules have no specificity, so the app always wins.
6. **Errors are always shown in the error colour,** inline and as toasts, whatever their severity. Severity only changes how urgently a screen reader announces them.
7. **Event colours stay the event's own:** an event's `backgroundColor` and `textColor` win over the theme. An event without its own colours uses the theme's, so it follows light and dark mode.
8. **A theme is "working" only when** its light and dark screenshot tests pass and its text and background pairs meet WCAG AA contrast, checked automatically in the core's tests. Up to 3 to 5 themes later, mostly colour variants.

### Toasts without a UI kit

The library first showed toasts through PrimeNG's `MessageService`. Since B3a the scheduler has its own small toast region (built on the CDK overlay, announced through the one announcer), and also exposes its notifications as an observable, so an app can show them in its own toast component instead, for example Optimus UI's.

### How a key press flows

```mermaid
sequenceDiagram
  participant U as User
  participant V as View (Angular or React)
  participant C as Core
  participant S as State (service or useReducer)
  U->>V: presses Page Down on 31 January
  V->>C: nextFocus({ date: 31 Jan }, 'PageDown')
  C-->>V: { date: 28 Feb, periodChanged: true }
  V->>S: dispatch goToDate(28 Feb)
  S-->>V: new state: February
  V->>V: render February, then focus 28 Feb
  V->>U: screen reader reads "Saturday, 28 February 2026"
```

## One API, two frameworks

The names below are shared. Angular uses inputs and outputs; React uses props and `on…` callbacks.

| Angular | React | Purpose |
|---|---|---|
| `[events]` | `events` | The events to show |
| `[view]` | `view` | `'month'`, `'week'`, `'day'` or `'list'` (proposal P3) |
| `[currentDate]` | `currentDate` | The date in view; controlled from outside if set |
| `[options]` | `options` | Implemented options only (proposal P1) |
| `[allowChange]` | `allowChange` | The app refuses a place for an event (decision 36) |
| `(eventClick)` | `onEventClick` | An event was clicked or opened |
| `(eventCreate)` | `onEventCreate` | The user saved a new event |
| `(eventUpdate)` | `onEventUpdate` | The user saved changes to an event |
| `(eventDelete)` | `onEventDelete` | The user deleted an event |
| `(dateSelect)` | `onDateSelect` | The user selected a date or time slot |
| `(viewChange)` | `onViewChange` | The view changed |
| `(dateChange)` | `onDateChange` | The date in view changed, from the toolbar or the keyboard |

## Proposals to approve

*All approved 15 December 2026 and done in step B2 (P2 on condition that drag and drop comes back for 1.0).*

These change today's public API. The package is pre-1.0 and not yet published, so now is the cheapest time.

| # | Proposal | Today | Why |
|---|---|---|---|
| **P1** | **Keep only the options that work** | `SchedulerConfig` declares 22 options; 13 are never read, including `locale`, `timeZone`, `slotMinTime`, `slotMaxTime`, `headerToolbar`, `weekends` and `theme` | React would copy promises that neither version keeps. Unimplemented options move to the backlog and return when they work |
| **P2** | **Remove `eventDrop` and `eventResize` until drag and drop exists.** *Approved on condition: drag and drop is committed for 1.0 in the roadmap* | Declared and documented, but never emitted: nothing calls their handlers | Same reason |
| **P3** | **Plain view names**: `'month'`, `'week'`, `'day'`, `'list'` | `'dayGridMonth'`, `'timeGridWeek'`, `'timeGridDay'`, `'listWeek'`, borrowed from FullCalendar | Clearer, and not tied to another library's vocabulary |
| **P4** | **One announcer** | `AccessibilityService` and `AnnouncementService` each create their own live regions | Two regions can speak over each other. The core writes the words; each framework has one live region |
| **P5** | **Locale from day one** | Dates and labels are hard-coded to `en-US` | Every core function that formats takes a `locale`, defaulting to `en-US`, so adding languages later is not a breaking change |
| **P6** | **Versions in lockstep** | – | The three packages always share one version number, so "scheduler 0.3.0" means the same thing everywhere |

## How we get there

Each step is one pull request, based on `main`, with a gate that must be true before it is merged.

```mermaid
flowchart LR
  A["<b>A</b> Workspace<br/>move files, no behaviour change"] --> B1["<b>B1</b> Core: dates,<br/>grids, navigation"]
  B1 --> B2["<b>B2</b> Core: layout,<br/>validation, labels, P1–P5"]
  B2 --> B3a["<b>B3a</b> No UI kit:<br/>own controls on<br/>Angular Aria and CDK"]
  B3a --> B3b["<b>B3b</b> BEEZ theme,<br/>light and dark,<br/>PrimeNG mapping"]
  B3b --> T["Owner testing<br/>with a checklist"]
  T --> C["<b>C</b> React package<br/>and demo"]
  C --> D["<b>D</b> Docs: concepts,<br/>Angular, React"]
```

| Step | Gate |
|---|---|
| **A. Workspace** | All 134 Angular tests pass; the demo builds and runs; the package packs as `@beez365/scheduler-angular` |
| **B1. Core: dates, grids, navigation** | Core tests pass; the 134 Angular tests still pass; the keyboard tests still pass unchanged |
| **B2. Core: layout, validation, labels**, plus the approved proposals. Two pull requests: **B2a** moves the logic with no API change; **B2b** makes the API changes P1 to P4 | As B1, and screenshots of the four views match today's demo |
| **B3a. No UI kit** (decision 18) | PrimeNG is gone from the library and the demo (`npm ls primeng` finds nothing); all tests pass; the dialogs trap focus, close on Escape and return focus; keyboard and screen-reader behaviour is unchanged; screenshots match today's demo |
| **B3b. BEEZ theme** (decisions 19 and 20) | No hard-coded colours in the components (checked in CI); every text and background pair meets WCAG AA in light and dark (checked in the core's tests); screenshots of the four views, the dialog and errors look right in light and dark; the demo switches light, dark and follow-device; errors show in the error colour; the `primeng.css` mapping is checked with an Optimus UI or PrimeNG 21 preset |
| **Owner testing** | The demo passes a written checklist. Then core and Angular are released |
| **C. React** | The shared scenarios pass in React; both demos behave the same on the checklist |
| **D. Docs** | Every example in the guides runs |

## Answered questions

- **First public release:** core and Angular are published first, once B3b is tested; React joins later ([decision 15](../decisions/DECISIONS.md#15-release-core-and-angular-first)).
- **Shared behaviour tests:** yes. The core holds a list of scenarios (for example "Page Down on 31 January goes to 28 February") that both the Angular and the React test suites run ([decision 16](../decisions/DECISIONS.md#16-shared-behaviour-scenarios)).
