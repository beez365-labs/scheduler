# Scheduler

A lightweight, accessible scheduler for Angular and React: month, week, day and list views, add, move, change, repeat and delete events, with the mouse or only the keyboard.

> [!IMPORTANT]
> **Beta.** It has what most apps need, and it is ready to be used in one. Names in the API can still change before 1.0; the [changelog](CHANGELOG.md) lists every change. Please try it and tell us what surprises you in an [issue](https://github.com/beez365-labs/scheduler/issues).

One framework-free core holds the logic; thin Angular and React packages render it with their own controls, so no UI kit is needed. See the [package architecture](docs/architecture/PACKAGE_ARCHITECTURE.md) and the [decision log](docs/decisions/DECISIONS.md).

| Package | For | Status |
|---|---|---|
| [`@beez365/scheduler-core`](packages/core) | The logic shared by both frameworks: dates, grids, navigation, layout, labels | Beta, 0.6.0 |
| [`@beez365/scheduler-angular`](packages/angular) | Angular 22, no UI kit needed | Beta, 0.6.0 |
| [`@beez365/scheduler-react`](packages/react) | React 19, no UI kit needed | Beta, 0.6.0 |

All three packages share one version number. Until 1.0 the public API may still change; see the [roadmap](docs/planning/PROJECT_ROADMAP.md).

## Contents

- [Repository layout](#repository-layout)
- [Set up](#set-up)
- [Core](#core)
- [Angular](#angular)
- [React](#react)
- [All packages at once](#all-packages-at-once)
- [Release](#release)
- [Documentation](#documentation)

## Repository layout

```text
scheduler/
├── packages/
│   ├── core/            @beez365/scheduler-core      (TypeScript, Vitest)
│   ├── angular/         @beez365/scheduler-angular   (ng-packagr, Karma)
│   └── react/           @beez365/scheduler-react     (TypeScript, Vitest in Chrome)
├── demos/
│   ├── angular/         Angular demo app
│   └── react/           React demo app
├── docs/                architecture, decisions, planning, testing
├── scripts/             repository scripts (lockstep versioning)
├── angular.json         Angular CLI workspace: the Angular library and its demo
└── package.json         npm workspaces and the commands below
```

## Set up

You need **Node.js 22.22 or later, or 24.15 or later** (CI uses Node 24), and npm. The Angular CLI comes with the dependencies, so you don't need to install it globally.

```bash
git clone https://github.com/beez365-labs/scheduler.git
cd scheduler
npm ci
```

Run every command from the repository root.

## Core

`packages/core`: plain TypeScript, no framework and no dependencies. Built with the TypeScript compiler into `packages/core/dist`, tested with Vitest.

| Command | What it does |
|---|---|
| `npm run build:core` | Build the core |
| `npm run watch:core` | Rebuild the core on every change |
| `npm run test:core` | Run the core tests once |
| `npm run test:core:watch` | Run the core tests on every change |

Build the core before the Angular and React libraries: they depend on it.

## Angular

`packages/angular` is the library; `demos/angular` is the demo app. Both are in the Angular CLI workspace (`angular.json`), as the projects `scheduler-angular` and `demo`.

### Develop

The demo uses the **built** core and library, not their source. `npm run start:angular-demo` builds both first, so after you pull new code it always runs the latest:

```bash
npm run start:angular-demo    # builds the core and the library, then runs the demo at http://localhost:4200
```

`npm start` does the same. The React demo is under [React](#react).

The dev server does not pre-bundle `@beez365/scheduler-core` (`prebundle.exclude` in `angular.json`), so a rebuilt core is always picked up. If you ever see "does not provide an export named …" after pulling, delete `.angular/cache` and start again.

To see your own changes as you edit, keep them rebuilding in other terminals:

```bash
npm run watch:core                 # terminal 1, if you change the core
npm run watch:angular              # terminal 2, if you change the library
npm run start:angular-demo:fast    # terminal 3: the demo, without building first
```

| Command | What it does |
|---|---|
| `npm run build:angular` | Build the library into `dist/scheduler-angular` |
| `npm run watch:angular` | Rebuild the library on every change |
| `npm run test:angular` | Run the library tests once in Chrome |
| `npm run test:angular:watch` | Run the library tests on every change |
| `npm run pack:angular` | Build the core and the library, and create the library's `.tgz` package |
| `npm run build:angular-demo` | Build the demo into `dist/angular-demo` (build the core and the library first) |
| `npm run start:angular-demo` | Build the core and the library, then run the demo at `http://localhost:4200` |
| `npm run start:angular-demo:fast` | Run the demo without building the core and the library first |

Scripts are named action, then package: `build:core`, `build:angular`, `build:angular-demo`.

### Use it in an app

Try it first in the live demo, for [Angular](https://www.beez365.com/tools/scheduler-angular/demo/) or [React](https://www.beez365.com/tools/scheduler-react/demo/).

```bash
npm install @beez365/scheduler-angular @angular/cdk
```

Peer dependencies: Angular (`core`, `common`, `forms`, `platform-browser`) and `@angular/cdk` ^22. Nothing else: the scheduler brings its own buttons, dialogs, tooltips, toasts and icons ([decision 18](docs/decisions/DECISIONS.md)), so it works next to any UI kit, or none.

**Toasts:** the scheduler shows its own. To show them in your app's toasts instead, turn the built-in ones off and subscribe:

```typescript
const toasts = inject(SchedulerToastService);
toasts.showBuiltIn.set(false);
toasts.notifications$.subscribe(toast => myToasts.show(toast.severity, toast.summary, toast.detail));
```

```typescript
import { Component } from '@angular/core';
import { SchedulerComponent, SchedulerEvent } from '@beez365/scheduler-angular';

@Component({
  selector: 'app-calendar',
  imports: [SchedulerComponent],
  template: `
    <beez-scheduler
      [events]="events"
      [height]="'600px'"
      (eventCreate)="onCreate($event)"
      (eventUpdate)="onUpdate($event)"
      (eventDelete)="onDelete($event)">
    </beez-scheduler>
  `,
})
export class CalendarComponent {
  events: SchedulerEvent[] = [
    {
      id: '1',
      title: 'Site inspection',
      start: new Date(2026, 11, 16, 10, 0),
      end: new Date(2026, 11, 16, 11, 30),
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

**Inputs:** `events`, `view`, `currentDate`, `options`, `height`, `editable`, `selectable`, `allowChange`. `config` is the old name of `options`, and works until 1.0.
**Outputs:** `eventClick`, `eventCreate`, `eventUpdate`, `eventDrop`, `eventResize`, `eventDelete`, `seriesChange`, `dateSelect`, `viewChange`, `dateChange`.
**Options** (`options`): `defaultEventDuration` (minutes), `businessHours`, `firstDayOfWeek` (0 is Sunday, 1 is Monday), `dragging`, `dragStep` (minutes).
**Views:** `'month'`, `'week'`, `'day'`, `'list'`.

**Theming:** the scheduler has its own theme, the BEEZ theme, in light and dark ([decision 19](docs/decisions/DECISIONS.md)). It follows the page's standard CSS `color-scheme`, so set it once for your app:

```css
:root { color-scheme: light dark; }   /* follow the device; or `light`, or `dark` */
```

To change a colour for the scheduler alone, set its variable, for example `:root { --beez-scheduler-primary: #0f766e; }`. Every variable is listed in [`theme.css`](packages/core/src/theme.ts).

**Using PrimeNG 21 or Optimus UI?** Add the mapping after your theme, and the scheduler follows your preset and its dark mode ([decision 20](docs/decisions/DECISIONS.md)):

```json
"styles": ["src/styles.scss", "node_modules/@beez365/scheduler-core/dist/mappings/primeng.css"]
```

The library's own guide is in [packages/angular/README.md](packages/angular/README.md).

## React

`packages/react` has the same four views, the same dialog and the same keys as the Angular version, and needs no UI kit either.

```bash
npm install @beez365/scheduler-react
```

How to use it is in [packages/react/README.md](packages/react/README.md).

| Command | What it does |
|---|---|
| `npm run build:react` | Build the library into `packages/react/dist` (build the core first) |
| `npm run typecheck:react` | Check the types, tests included |
| `npm run test:react` | Run the tests in Chrome. Set `CHROME_BIN` if Chrome is in an unusual place |
| `npm run start:react-demo` | Build the core and the library, then run the demo at http://localhost:5173. Add `-- --host` to open it from a phone in the same network |
| `npm run build:react-demo` | Build the demo into `demos/react/dist` |

The demo shows the scheduler on its own, light and dark, and next to Mantle UI in four of its themes. It is also an example of an app: how to keep the events, save them on a slow or failing server, and show the messages.

## All packages at once

| Command | What it does |
|---|---|
| `npm run build` | Build the core, the libraries and the demos |
| `npm start` | Run the Angular demo (the same as `start:angular-demo`) |
| `npm test` | Run the core, Angular and React tests |

CI runs a separate job for each package on every pull request: see [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Release

All packages are released together, on one version ([decision 14, P6](docs/decisions/DECISIONS.md)). A workflow publishes them from a tag. The steps are in [Releasing](docs/development/RELEASING.md).

```bash
npm run version:set -- 0.6.0   # set one version on every package
npm run publish:dry            # build and check what would be published
```

## Documentation

- [Using the scheduler](docs/guide/USING_THE_SCHEDULER.md): every key, repeating events, saving, colours
- [Package architecture](docs/architecture/PACKAGE_ARCHITECTURE.md): the packages, what goes where, theming, the migration steps
- [Decision log](docs/decisions/DECISIONS.md): what was decided and why
- [Roadmap](docs/planning/PROJECT_ROADMAP.md): stages and their gates
- [Branching strategy](docs/development/BRANCHING_STRATEGY.md) and [contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
- [All documentation](docs/README.md)

## Licence

Copyright (c) 2025-2026 BEEZ365 Pty Ltd. Released under the MIT licence: see [LICENSE](LICENSE).
