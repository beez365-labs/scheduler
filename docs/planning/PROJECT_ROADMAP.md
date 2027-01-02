# Scheduler: roadmap

A lightweight, accessible scheduler for Angular and React: `@beez365/scheduler-core` with the logic, `@beez365/scheduler-angular` and `@beez365/scheduler-react` with no UI kit dependency, and the BEEZ theme in light and dark. See the [package architecture](../architecture/PACKAGE_ARCHITECTURE.md).

*Last reviewed: 17 December 2026.*

## How this roadmap works

Stages move on a **gate**, not a date: a stage is finished when its gate is met, and only then does the next one start. This replaces the July 2025 roadmap, whose weekly release dates (v0.1.1 on 26 July 2025 through v2.0.0 on 1 November 2025) all passed without those releases. Its open feature ideas are kept below, under [Feature backlog](#feature-backlog).

| Stage | Gate | Status |
|---|---|---|
| 0. Foundation | The scheduler works in a demo: four views, events, dialogs | ✅ Done, July 2025 |
| 1. Modernise | Current Angular and PrimeNG, final name, keyboard access | ✅ Done, December 2026 |
| 2. Ready to go public | The repository is public and nothing in it embarrasses or exposes anyone | ✅ Done, December 2026 |
| 3. Shared core | The logic lives in `@beez365/scheduler-core`; Angular behaves exactly as before | ✅ Done, December 2026 |
| 4. First release | Core and Angular are on npm and the demo is live on beez365.com | On npm; the demo goes live with the article |
| 5. React | `@beez365/scheduler-react` is on npm and behaves like the Angular version | |
| 6. Version 1.0 | The public API is stable, includes drag and drop, and meets WCAG 2.2 AA | |

## Stage 0: Foundation ✅

*19 July to 1 August 2025, 36 commits, built with GitHub Copilot.*

- Month, week, day and list views, switched from a toolbar
- Create, edit and delete events through a dialog; consistent double-click to create in every view
- Error handling with inline and toast messages; confirmation before deleting
- Performance work: `OnPush` change detection, `trackBy`, subscription clean-up
- Accessibility phase 1: ARIA labels and a live region for announcements
- 112 unit tests

## Stage 1: Modernise ✅

*December 2026.*

- Upgraded from Angular 20 and PrimeNG 20 to **Angular 22 and PrimeNG 22**, one major version at a time, with fixes for PrimeNG's breaking changes
- Renamed from `prompts-scheduler` to **`@beez365/scheduler-angular`**: `<beez-scheduler>`, `BeezSchedulerModule`; the repository moved from a personal account to the beez365 organisation
- Removed 17 root-level documents that duplicated files in `docs/`
- **Keyboard navigation** for the month, week and day views, with one Tab stop per view, real focus movement and 22 new tests

## Stage 2: Ready to go public ✅

Gate: the repository can be made public.

- [x] **Copyright holder:** BEEZ365 Pty Ltd
- [x] **Debug logging removed:** 33 `console.log` lines; real error reporting kept
- [x] **Continuous integration:** build, test and pack on every pull request
- [x] **Public-facing files:** `SECURITY.md`, issue templates, branching guide
- [x] **Docs reviewed for internal content;** 2025 planning documents removed before the public repository started ([decision 26](../decisions/DECISIONS.md#26-the-public-repository-starts-fresh-without-the-earlier-history))
- [x] **Branch clean-up.** Merged branches deleted.
- [x] **Moved to the `beez365-labs` organisation,** then published as a fresh repository ([decision 26](../decisions/DECISIONS.md#26-the-public-repository-starts-fresh-without-the-earlier-history)).
- [x] **Where the documentation lives.** In the repository and on beez365.com ([decision 10](../decisions/DECISIONS.md#10-documentation-layout)).
- [x] **Package architecture approved**

## Stage 3: Shared core

Gate: the logic lives in the core, all Angular tests pass, and the hands-on testing pass of the demo is done.

- [x] **A. Workspace:** `packages/core`, `packages/angular`, `packages/react`; demo works as today
- [x] **B1. Core:** dates, month grid, keyboard navigation
- [x] **B2. Core:** timeline layout, validation, labels and announcements; API changes P1 to P5. In two pull requests: B2a moves the logic, B2b makes the API changes
- [x] **B3a. No UI kit:** replace the PrimeNG components with our own on Angular Aria and the CDK; own toasts; inline SVG icons ([decision 18](../decisions/DECISIONS.md#18-build-without-a-ui-kit-angular-aria-and-the-cdk))
- [x] **B3b. BEEZ theme:** light and dark, follow device, contrast checked, errors always in the error colour; `primeng.css` mapping for Optimus UI and PrimeNG 21 apps ([decisions 19 and 20](../decisions/DECISIONS.md#19-our-own-theme-light-and-dark-based-on-mit-aura))
- [x] **Shared behaviour scenarios** in the core, run by the Angular tests ([decision 16](../decisions/DECISIONS.md#16-shared-behaviour-scenarios))
- [x] A testing checklist ([TESTING_CHECKLIST.md](../testing/TESTING_CHECKLIST.md)), and the testing pass is done (17 December 2026)

## Stage 4: First release

Gate: a developer can install core and Angular from npm and try the demo on beez365.com. React follows in stage 5 ([decision 15](../decisions/DECISIONS.md#15-release-core-and-angular-first)).

- [x] No dependency under the PrimeUI licence anywhere in the published packages ([decision 21](../decisions/DECISIONS.md#21-build-only-from-mit-licensed-code)). Checked 17 December 2026 on the packed packages: no Prime dependency; the only third-party material is the Aura colours (MIT), with their notice
- [x] A `LICENSE` file in both packages
- [x] Demo subtitle ([decision 25](../decisions/DECISIONS.md#25-the-demo-describes-the-product-not-the-tools-used-to-build-it))
- [x] GitHub description: "A lightweight, accessible scheduler for Angular and React"
- [x] `THIRD_PARTY_NOTICES.md` lists everything copied from MIT projects (the Aura colours; the icons are our own)
- [x] Make the repository public
- [x] Create the `beez365` organisation on npm (needed for the `@beez365` scope)
- [x] A release workflow: one version for all packages, changelog, publish to npm from a tag, with the demo bundle
- [ ] The demo on beez365.com, with a project page (built; published with the article) ([decision 22](../decisions/DECISIONS.md#22-the-demo-and-project-page-live-on-beez365com))
- [ ] A launch article on beez365.com ([decision 24](../decisions/DECISIONS.md#24-a-launch-article-on-beez365com))
- [x] Release **`@beez365/scheduler-core` and `@beez365/scheduler-angular` 0.3.0** as an **alpha**, 17 December 2026 ([decision 23](../decisions/DECISIONS.md#23-the-first-release-030-is-an-alpha))

## Stage 5: React

Gate: the React version passes the same shared scenarios and the same testing checklist as Angular.

- [x] **Design first:** no headless library ([decision 27](../decisions/DECISIONS.md#27-the-react-version-uses-no-headless-library-either)); the other choices are decisions 28 to 32
- [x] An empty `@beez365/scheduler-react` with its build, tests and CI job
- [x] React: the month, week, day and list views
- [x] React: adding, changing and deleting events, messages and tooltips
- [x] React: the Mantle UI colours, the demo and the guide
- [x] **C.** `@beez365/scheduler-react` with its own controls, the `mantle.css` mapping for Mantle UI apps, and a React demo
- [x] The shared behaviour scenarios run in the React tests too
- [x] **D.** Docs: concepts once, a getting-started guide for each framework
- [x] Release all three packages together, on the shared version: 0.4.0, 28 December 2026

## Stage 6: Version 1.0

Gate: we commit to not breaking the public API without a major version.

- [x] **0.5: drag and drop**, in both frameworks: move events, make them longer or shorter, drag to add one, and all of it with the keyboard ([decision 36](../decisions/DECISIONS.md#36-how-drag-and-drop-works))
  - [x] The rules in the core: moving, longer and shorter, steps and limits
  - [x] The keyboard, `allowChange`, locked events, `eventDrop` and `eventResize`, and "Undo"
  - [x] The mouse in week and day
  - [x] The mouse in month, and for long events (moving, longer and shorter)
  - [x] Longer and shorter with the mouse, in week and day
  - [x] Adding an event by dragging
  - [x] Demos, guide and testing checklist
- [x] **0.6, the beta:** repeating events, in both frameworks ([decision 37](../decisions/DECISIONS.md#37-how-repeating-events-work))
  - [x] The rules in the core
  - [x] Both versions show them
  - [x] "Repeat" in the dialog
  - [x] Change and delete: only this one, or all
  - [x] This one and all after it
  - [x] Moving with the mouse and the keyboard
  - [x] Demos, guide and testing checklist
- [ ] **0.7:** date and time formats and other languages, start and end hours, hide weekends
- [ ] **0.8:** a column for each person or room in the day view, by the hour
- [ ] Review and freeze the public API (inputs, outputs, event model, module and standalone use)
- [ ] An accessibility review against **WCAG 2.2 AA**, including keyboard access to events (see the backlog)
- [ ] Test coverage above 80% for the library, and end-to-end tests for the main flows
- [ ] Documentation for every input, output and configuration option

## Feature backlog

Not scheduled. Each item is picked up when a real need appears, and then gets its own design. Options removed from the API in stage 3 because they did nothing (start and end hours, slot and snap sizes, locale, time zone, date and time formats, weekends, toolbar layout, other-month days, fixed week count, aspect ratio, theme, custom CSS, default view) are listed here and return when they work.

**Accessibility and interaction**
- Keyboard access to events inside a day or time slot (Enter into a cell, Tab between its events, Escape back out)
- Escape to close dialogs everywhere; a keyboard shortcut help panel

**Timeline**
- Configurable start and end hours, and slot sizes of 15 minutes, 30 minutes, 1 hour and 2 hours
- Business hours highlighted; time zone display; hide weekends

**Events**
- Recurring events
- Categories with colours and filtering; conflict warnings
- Import and export in `.ics` format

**Views**
- A default view option (removed in stage 3 because it did nothing); agenda, work week and year views

**Platform**
- Localisation (language, date formats, first day of the week)
- A configurable toolbar
- More themes: 3 to 5 in all, mostly colour variants of the BEEZ theme, each with light and dark screenshot tests
- Print-friendly styles

**Ideas from the 2025 roadmap kept for reference, not planned:** Google Calendar and Outlook sync, CalDAV, resource booking, team calendars, AI scheduling suggestions, a Vue version.

## Related documents

- [Changelog](../../CHANGELOG.md)
