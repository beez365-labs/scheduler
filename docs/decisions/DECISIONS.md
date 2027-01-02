# Decision log

Decisions that shape the project, newest last. Each records what was decided, why, and what it costs. A decision is changed by adding a new entry, not by editing an old one.

| # | Date | Decision | Status |
|---|---|---|---|
| 1 | Jul 2025 | Build on PrimeNG, as standalone Angular components | Superseded by 18 (standalone components stay) |
| 2 | Dec 2026 | Upgrade one major version at a time, with the official migrations | Accepted |
| 3 | Dec 2026 | Names: `@beez365` npm scope, `<beez-scheduler>`, display name "Scheduler for Angular" | Accepted |
| 4 | Dec 2026 | Copyright BEEZ365 Pty Ltd, MIT licence | Accepted |
| 5 | Dec 2026 | Publish open source from the `beez365-labs` organisation | Accepted |
| 6 | Dec 2026 | Keep the full history when going public | Superseded by 26 |
| 7 | Dec 2026 | One repository, `scheduler`, for all packages | Accepted |
| 8 | Dec 2026 | A framework-free core shared by Angular and React | Accepted |
| 9 | Dec 2026 | PrimeReact for the React version | Superseded by 18 |
| 10 | Dec 2026 | Docs: concepts once, a guide per framework, in the repo and on beez365.com | Accepted |
| 11 | Dec 2026 | Commits by `hive-coder`, with AI co-authors named | Accepted |
| 12 | Dec 2026 | Every pull request is based on `main` | Accepted |
| 13 | Dec 2026 | Design first: approve the design before the code moves | Accepted |
| 14 | Dec 2026 | Public API changes P1 to P6 | Accepted (P2 on condition) |
| 15 | Dec 2026 | Release core and Angular first, React later | Accepted |
| 16 | Dec 2026 | Shared behaviour scenarios for both frameworks | Accepted |
| 17 | Dec 2026 | Theming follows PrimeNG and PrimeReact | Partly superseded by 19 and 20 (its rules stay) |
| 18 | Dec 2026 | Build without a UI kit: Angular Aria and the CDK | Accepted |
| 19 | Dec 2026 | Our own theme, light and dark, based on MIT Aura | Accepted |
| 20 | Dec 2026 | Optional theme mappings for Prime-family apps | Accepted |
| 21 | Dec 2026 | Build only from MIT-licensed code | Accepted |
| 22 | Dec 2026 | The demo and project page live on beez365.com, built into the website | Accepted |
| 23 | Dec 2026 | The first release, 0.3.0, is an alpha | Accepted |
| 24 | Dec 2026 | A launch article on beez365.com | Accepted |
| 25 | Dec 2026 | The demo describes the product, not the tools used to build it | Accepted |
| 26 | Dec 2026 | The public repository starts fresh, without the earlier history | Accepted |
| 27 | Dec 2026 | The React version uses no headless library either | Accepted |
| 28 | Dec 2026 | The React package is built with the TypeScript compiler and tested in a real browser | Accepted |
| 29 | Dec 2026 | The same names in both versions; Angular gets the missing ones | Accepted |
| 30 | Dec 2026 | One click opens an event | Accepted |
| 31 | Dec 2026 | `dateSelect` tells the app what was chosen, and opens nothing | Accepted |
| 32 | Dec 2026 | The React dialog waits for the app when saving | Accepted |
| 33 | Dec 2026 | Tab goes from a day or time to its events | Accepted |
| 34 | Dec 2026 | Long events are bars above the hours | Accepted |
| 35 | Dec 2026 | `mantle.css` follows Mantle UI 10 | Accepted |
| 36 | Dec 2026 | How drag and drop works | Accepted |
| 37 | Jan 2027 | How repeating events work | Accepted |
| 38 | Jan 2027 | Beta with 0.6.0 | Accepted |

## 1. Build on PrimeNG, as standalone Angular components

**Decision.** The Angular version uses PrimeNG for buttons, dialogs, toasts and the toolbar, and standalone components rather than modules.
**Why.** A mature component kit gave a consistent, accessible base quickly; standalone components are Angular's current model.
**Cost.** PrimeNG's major versions bring breaking changes (see 2), and PrimeNG is a peer dependency for users.

## 2. Upgrade one major version at a time

**Decision.** Angular and PrimeNG are upgraded one major version at a time (20 → 21 → 22) with `ng update` and its migrations, then checked visually against the previous build.
**Why.** In December 2026 all 112 tests passed after the upgrade to PrimeNG 22 while the toolbar and the dialog buttons had silently disappeared. Only a screenshot comparison found it.
**Cost.** Slower than one jump; visual checks are manual until automated.

## 3. Names

**Decision.** npm packages use the `@beez365` scope (`@beez365/scheduler-angular`, and later `-core` and `-react`). The Angular component is `<beez-scheduler>` and its module `BeezSchedulerModule`. The display name is "Scheduler for Angular" (and "Scheduler for React").
**Why.** The scope shows the packages are official BEEZ365 code; the framework in the name tells people what they are installing, as PrimeTek does with PrimeNG and PrimeReact. "PrimeNG" stays out of the name, which belongs to PrimeTek.
**Cost.** A free npm organisation called `beez365` is needed before publishing.

## 4. Copyright BEEZ365 Pty Ltd, MIT licence

**Decision.** `Copyright (c) 2025-2026 BEEZ365 Pty Ltd`, released under the MIT licence.
**Why.** The company owns the code it publishes; MIT lets anyone use it, including after any change of ownership.
**Cost.** None for users. Contributions from others are accepted under the same licence.

## 5. Publish open source from `beez365-labs`

**Decision.** Public repositories live in a separate GitHub organisation, `beez365-labs`. Private work stays in `beez365`.
**Why.** More public projects are planned, such as Combspec. One organisation where everything is public is tidier and removes the risk of exposing a private repository by mistake. The npm scope stays `@beez365`.
**Cost.** A second organisation to manage: members, security settings and app connections.

## 6. Keep the full history

**Decision.** The repository was transferred with its full history, rather than restarted with a single commit.
**Why.** The history tells a true story, from the July 2025 pilot built with GitHub Copilot to the December 2026 upgrade, and readers of the article "Written with Copilot, upgraded by Claude" can check it in the real pull requests.
**Cost.** None at the time. Replaced by decision 26.

## 7. One repository for all packages

**Decision.** The repository was renamed from `scheduler-angular` to `scheduler` and will hold the core, Angular and React packages, with shared demos and docs.
**Why.** One pull request can change the core and both frameworks together, and CI tests them together; three repositories would need coordinated releases.
**Cost.** A workspace setup (npm workspaces) and a CI job per package.

## 8. A framework-free core

**Decision.** Scheduling logic moves into `@beez365/scheduler-core`: plain TypeScript with no dependencies, pure functions plus one reducer. Angular and React render it.
**Why.** The logic exists once, so the two versions behave the same and a fix lands in both. The core can be tested quickly, without a browser.
**Cost.** Extracting the logic touches every view; it is done in steps, each gated by the existing 134 Angular tests. See [the package architecture](../architecture/PACKAGE_ARCHITECTURE.md).

## 9. PrimeReact for the React version

**Decision.** The React version uses PrimeReact for its buttons, dialogs, toasts and toolbar.
**Why.** It is PrimeNG's React sibling from the same vendor, so the two versions look and behave alike.
**Cost.** PrimeReact becomes a peer dependency for React users, with its own major-version upgrades.

## 10. Documentation layout

**Decision.** Concepts are written once (events, views, keyboard, accessibility, options); getting-started guides are written per framework; examples show Angular and React side by side. The docs live in the repository and, polished, on beez365.com. A GitHub wiki is optional, for FAQs only.
**Why.** Docs in the repository change in the same pull request as the code; beez365.com is what search engines find. GitHub only indexes wikis with 500 or more stars.
**Cost.** Two guides to keep in step, helped by the shared API names.

## 11. Commit identity

**Decision.** Commits are authored as `hive-coder <hive-coder@beez365.com>`. Work written with an AI assistant names it with a `Co-authored-by:` line.
**Why.** One public identity for BEEZ365's open-source work, and an honest record of who wrote what.
**Cost.** Merges made on GitHub's website use the email chosen there, so `hive-coder@` must be selected when merging.

## 12. Every pull request is based on `main`

**Decision.** No pull request is stacked on another unmerged branch.
**Why.** Twice in December 2026, a pull request merged into a branch instead of `main` (one of them in a website pull request that was pushed to after it was merged). Changes went missing until noticed.
**Cost.** Dependent work waits for the earlier pull request to merge.

## 13. Design first

**Decision.** For any structural change, the design is written and approved before code moves. The design decides the need; the need decides the tool.
**Why.** It is BEEZ365's working principle: decisions made before building are cheaper than decisions discovered after.
**Cost.** A short design step before larger changes. This log and the package architecture are its first use here.

## 14. Public API changes P1 to P6

**Proposal.** Before the API is mirrored in React: keep only the options that work (P1), remove the drag-and-drop outputs until drag and drop exists (P2), use plain view names (P3), use one screen-reader announcer (P4), take a locale in every formatting function (P5), and version the three packages in lockstep (P6). Details in [the package architecture](../architecture/PACKAGE_ARCHITECTURE.md#proposals-to-approve).
**Why.** React should copy an API that keeps its promises.
**Cost.** Breaking changes for anyone using the unpublished 0.2.0-beta; listed in the changelog.
**Approved** 15 December 2026. **P2 on condition:** drag and drop has to be built, not dropped. It is committed for version 1.0 in the [roadmap](../planning/PROJECT_ROADMAP.md#stage-6-version-10), and the outputs return with it.

## 15. Release core and Angular first

**Decision.** `@beez365/scheduler-core` and `@beez365/scheduler-angular` are published once the core is extracted and the testing pass with the checklist is done. `@beez365/scheduler-react` follows when it is ready, on the shared version number.
**Why.** The Angular version already works; holding it back for React delays real use and feedback on the core.
**Cost.** The core's API is public before React has used it, so React may need core changes; while on 0.x these are allowed, and are listed in the changelog.

## 16. Shared behaviour scenarios

**Decision.** The core holds a list of behaviour scenarios, as data: a starting state, a key or action, and the expected result (for example "Page Down on 31 January goes to 28 February"). The Angular and React test suites both run every scenario against their rendered component.
**Why.** The core's own tests prove the logic; the scenarios prove that each framework wires it up the same way, so the two versions cannot drift apart.
**Cost.** A small test harness in each framework, and a scenario to add for each new behaviour.

## 17. Theming follows PrimeNG and PrimeReact

**Decision.** The scheduler has no theme of its own: it follows the app's PrimeNG or PrimeReact theme, including dark mode. The core ships `theme.css` with the `--beez-scheduler-*` variables; each reads a PrimeNG or PrimeReact `--p-` variable and falls back to a fixed value. Components use only these variables. Errors are always shown in the error colour, whatever their severity. Done in step B3. Details in [the package architecture](../architecture/PACKAGE_ARCHITECTURE.md#theming).
**Why.** Customers choose a PrimeNG or PrimeReact preset to match their brand, and the scheduler has to look like part of their app. Both UI kits use `@primeuix/themes` and the same `--p-` variables, so one stylesheet in the core serves both frameworks. Found while checking the demo: the error buttons raised amber and orange messages because colour followed severity, and about 260 colours were hard-coded.
**Cost.** Replacing every hard-coded colour in the Angular library, and a CI check to keep them out. The React version depends on PrimeReact 11, whose documentation was still marked alpha in December 2026; checked before stage 5.

## 18. Build without a UI kit: Angular Aria and the CDK

**Decision.** The scheduler uses no UI kit's components. The Angular package builds its buttons, dialogs, toolbar, checkbox, inputs, tooltips and toasts itself, on Google's **Angular Aria** (headless, accessible behaviour; stable since Angular 22) and the **Angular CDK** (dialogs, overlays, focus trapping), both MIT. Icons are a few inline SVGs, so apps need no icon font. The React package does the same with a headless React library, chosen in its own design at stage 5. This replaces decisions 1 and 9; standalone components stay.
**Why.** PrimeNG 22 and PrimeReact 11 are no longer MIT: they are under the PrimeUI licence and need a licence key (found in December 2026, when the demo showed an "Invalid PrimeUI License" notice). The free Community licence is only for small organisations, and does not allow making the software available as a component library, which is what this package is. Every user of the scheduler would need their own PrimeUI licence. The scheduler only used about 25 PrimeNG elements, so owning them is cheaper than the dependency, and the scheduler then works next to any UI kit an app chooses.
**Cost.** Step B3a: about 25 uses to replace, and their accessibility (focus trap, Escape, focus return, announcements) to test. Until it is done, `main` depends on PrimeNG 22, so nothing is published before B3a.
**Done in B3a.** The dialog uses the browser's native `<dialog>` rather than the CDK dialog: it is the web standard for modals and gives the top layer, an inert page behind, Escape and the backdrop for free; the tooltip uses the CDK overlay. None of today's controls needed an Angular Aria pattern; Aria comes in when a control does (for example a select, menu or tabs).

## 19. Our own theme, light and dark, based on MIT Aura

**Decision.** The scheduler ships its own theme, the **BEEZ theme**, with a light and a dark mode. Its colours start from the Aura preset of `@primeuix/themes` **2.0.3**, the last MIT version, with the BEEZ brand colours. The core holds the values; each `--beez-scheduler-*` variable has a light and a dark value (CSS `light-dark()`), and the page's standard `color-scheme` picks the mode: `light`, `dark`, or `light dark` to follow the device. Users can choose, and the app remembers the choice. Later, 3 to 5 themes, mostly colour variants of the same design (or MIT Lara and Nora looks), each a set of values rather than new code. A theme counts as working only when its light and dark screenshot tests pass and its text and background colours meet WCAG AA contrast, checked automatically.
Decision 17's rules stay: components use only `--beez-scheduler-*` variables (checked in CI), errors are always in the error colour, and an event's own colours win.
**Why.** One stable theme with light and dark is the minimum the scheduler needs; owning it means no licence question and no dependency on a kit's theme system. The same values can become the BEEZ preset for Jiffy365, so the scheduler and the app match.
**Cost.** The step B3b work: the dark values, the contrast test and screenshot tests per mode. `light-dark()` needs a 2024 or later browser (Chrome 123, Safari 17.5, Firefox 120).
**Done in B3b.** Primary is Aura's violet-600 (`#7c3aed`) in light mode and violet-400 in dark: white text on violet-500 is below AA. The contrast tests also moved two Aura values one step darker in light mode: muted text to slate-600 and the error colour to red-700. 44 pairs are checked, light and dark. The Aura MIT notice is in `THIRD_PARTY_NOTICES.md`.

## 20. Optional theme mappings for Prime-family apps

**Decision.** Apps that use a Prime-family kit can include a small CSS file that points the scheduler's variables at the kit's own: `primeng.css` for PrimeNG 21 or Optimus UI (`--p-*` variables), and later `primereact.css` for PrimeReact 10 or Mantle UI. The scheduler then follows the app's preset and dark mode. Without a mapping it uses the BEEZ theme.
**Why.** In an app built on one of these kits, the scheduler should look like part of the app without depending on the kit.
**Done in B3b** for PrimeNG: `@beez365/scheduler-core/mappings/primeng.css`, checked against the Aura CSS variables made by the MIT `@primeuix/themes` 2.0.3 and `@primeuix/styled` 0.7.4 (the PrimeNG 21 versions), in light and dark.
**Cost.** One file per kit, each with a light and dark screenshot test. No runtime cost: a mapping only gives the kit's CSS variables a second name, which the browser resolves while styling, as it does for the kit's own theme. No JavaScript, no extra requests.

## 21. Build only from MIT-licensed code

**Decision.** Code, themes and icons from PrimeTek are used only from their MIT-licensed versions: PrimeNG 21 and earlier, PrimeReact 10 and earlier, `@primeuix/themes` 2.0.3 and earlier, PrimeIcons 7 and earlier. PrimeUI-licensed versions (PrimeNG 22, PrimeReact 11, `@primeuix/themes` 3, PrimeIcons 8 and later) are not copied, studied or reverse-engineered, even for inspiration. Anything copied keeps its copyright notice and is listed in `THIRD_PARTY_NOTICES.md`. The names "PrimeNG" and "PrimeReact" are not used for our work.
**Why.** MIT lets us copy, change, rebrand and redistribute freely, if the notice is kept; the PrimeUI licence does not. A clear rule keeps BEEZ365's own code clean, the same way client code is never reused.
**Cost.** None beyond the notices file.

## 22. The demo and project page live on beez365.com

**Decision.** The Angular demo is built into the BEEZ365 website at `beez365.com/tools/scheduler/demo/`, next to a project page at `/tools/scheduler/`, under Free tools like Combspec. The website pins a scheduler release and builds the demo from it, so the demo always matches a published version.
**Why.** No new Azure resource or cost, one deploy, one domain, and the same release pinning the website already uses for Combspec.
**Cost.** The website's build gains a step that builds the demo from the pinned release.

## 23. The first release, 0.3.0, is an alpha

**Decision.** `@beez365/scheduler-core` and `@beez365/scheduler-angular` 0.3.0 are released as an **alpha**, shown on the project page and in the README, like Combspec. Beta comes once others have used it and the API has settled.
**Why.** Room to breathe: the testing pass is done, but outside users haven't tried it yet, and the API may still change before 1.0.
**Cost.** None; 0.x already signals change.

## 24. A launch article on beez365.com

**Decision.** The release is announced with an article on beez365.com, published with the project page, like Combspec's launch.
**Why.** The article explains why the scheduler exists and how it was built; the project page alone only says what it is.
**Cost.** An article to write and review before the release date.

## 25. The demo describes the product, not the tools used to build it

**Decision.** The demo's subtitle reads "A lightweight, accessible scheduler for Angular", the README's own opening line, instead of "A lightweight scheduler built with Copilot". How it was built, and with which tools, belongs in the README and the launch article.
**Why.** The demo is the product's shop window. Decision 11 already credits AI co-authors in the commits.
**Cost.** None.

## 26. The public repository starts fresh, without the earlier history

**Decision.** The repository published as `beez365-labs/scheduler` starts from a single commit holding the cleaned project. The earlier history, issues and pull requests stay in a private archive. Planning documents from 2025, superseded designs and editor settings were removed before the first commit.
**Why.** The public repository should hold only what a user or contributor needs, the same way Combspec started. Replaces decision 6.
**Cost.** Pull request numbers mentioned in older notes no longer resolve, so they were removed. The story of how the scheduler was built is told in the launch article instead (decision 24).


## 27. The React version uses no headless library either

**Decision.** `@beez365/scheduler-react` builds its dialog, tooltip and messages itself, with the browser's native `<dialog>`, as the Angular version does. It depends only on the core. This changes the part of decision 18 that expected a headless React library.
**Why.** The scheduler needs a dialog, a tooltip, messages and ordinary form fields, and no menu. Base UI and Radix (both MIT) were compared: for one dialog and one tooltip they add about 9 and 33 packages for every user. Without them, both versions behave alike and an app with its own UI kit gets no second set of controls.
**Cost.** The tooltip and the messages are our own code to test. If a menu or select box is needed later, Base UI is looked at first.

## 28. The React package is built with the TypeScript compiler and tested in a real browser

**Decision.** The package is built with `tsc`, like the core, instead of Vite library mode. Its tests run in Chrome with Vitest and Playwright. Vite is used for the demo.
**Why.** One tool fewer in the build. Focus and the native `<dialog>` can't be trusted in a simulated browser, and the Angular tests already run in Chrome.
**Cost.** Playwright has the Apache 2.0 licence. It is only used to test, and is not part of any published package.

## 29. The same names in both versions; Angular gets the missing ones

**Decision.** React uses the names in the [package architecture](../architecture/PACKAGE_ARCHITECTURE.md#one-api-two-frameworks). Angular gets `view`, `currentDate` and `options`, which were designed but not built. Its `config` keeps working until 1.0, as the old name of `options`.
**Why.** One documentation for both, as the architecture promised.
**Cost.** Two names for one input in Angular until 1.0. Two differences stay: React's events and controlled values belong to the app, in the usual React way, while the Angular scheduler keeps its own copy.

## 30. One click opens an event

**Decision.** In both versions, one click on an event opens it. Before, it took a double-click.
**Why.** People expect it, the testing checklist already said so, and a double tap is hard on a phone or tablet.
**Cost.** A change in behaviour for people who use the Angular version, listed in the changelog.

## 31. `dateSelect` tells the app what was chosen, and opens nothing

**Decision.** A click on a day or time, or Space, sends `dateSelect` (`onDateSelect` in React). It opens no dialog. `selectable` switches it on or off.
**Why.** The output was declared but never fired. With it, an app can use its own form and keep the scheduler as the calendar.
**Cost.** An Angular app that already listens to it starts to hear something.

## 32. The React dialog waits for the app when saving

**Decision.** The React app can answer a create, update or delete later, for example after its server has answered. The dialog stays open until then, and shows the error if there is one. An app that answers nothing sees no difference.
**Why.** If saving fails, nothing the user typed is lost.
**Cost.** A difference from Angular, whose outputs can't be answered.

## 33. Tab goes from a day or time to its events

**Decision.** In the month, week and day views, the focused day or time and its own events are in the Tab order. Enter or Space opens an event, and Escape goes back to its day or time. In the list view, one event is in the Tab order and Up, Down, Home and End move between events. The rules and their scenarios are in the core.
**Why.** An event could only be opened with the mouse. This keeps Enter on a day for adding an event, and nobody has to go through every event of a month with Tab.
**Cost.** An event that lasts several hours is reached from the time it starts, not from every hour it covers.

## 34. Long events are bars above the hours

**Decision.** In the week and day views, whole-day events and events of 24 hours or more are bars in a row above the hours, over all the days they cover. The row is only there when it is needed, and scrolls after three rows. Shorter events stay between the hours, with a part on each day when they go past midnight. The bars have their own place in the Tab order, before the hours.
**Why.** An event over three days was drawn on its first day only, which is misleading. A block on every day was the other choice: it fills the days and makes the other events narrow.
**Cost.** A whole-day event looks different from before in the Angular version. The keyboard has one more Tab stop when there are long events.

## 35. `mantle.css` follows Mantle UI 10

**Decision.** The optional file that decision 20 called `primereact.css` is `mantle.css`: `@beez365/scheduler-core/mappings/mantle.css`, for Mantle UI 10. It uses `:root`, so it wins over the scheduler's own theme wherever that is in the page.
**Why.** Mantle UI is what we test with. The names it uses are in all 58 themes of Mantle UI 10.15.2. Some of those colours are see-through, and some dark themes don't say that they are dark, so the file mixes colours instead of choosing a light or a dark value.
**Cost.** The contrast is that of the theme. Normal text is above WCAG AA (4.5:1) in all 58. Grey text, and the main colour used as text or behind text, are below it in some themes, as they are in Mantle UI itself.

## 36. How drag and drop works

**Decision.** In both versions, for release 0.5.0:
- **Mouse:** drag an event to another day or time, pull its edge to make it longer or shorter, and drag over empty times or days to add one. Steps of 15 minutes; an app can choose others. Escape stops.
- **Keyboard:** M on an event starts moving it, the arrow keys move it, Shift with Up or Down changes its length, Enter saves and Escape stops. Screen readers hear every new time.
- **Touch:** a finger scrolls. People tap an event and change it in the dialog, which is also the way without dragging that WCAG 2.2 asks for (2.5.7).
- **The app decides.** `eventUpdate` also comes after a move, so an app that saves there needs no change. `eventDrop` and `eventResize` come back (decision 14) and say what was moved, and from where. `allowChange` can refuse a place, one event can be locked, and `dragging: false` turns it off. The message after a move has "Undo".
- **What a movement means is in the core,** with no drag-and-drop library. An event keeps its length in real time and its start by the clock, also when the clocks change. A whole-day event moves by days of the calendar.

**Why.** Both versions behave the same, and nobody needs a mouse to plan.
**Cost.** The mouse and scrolling code is ours to write and test in both versions. Not in 0.5.0: dragging between whole-day events and the hours, to a week that isn't shown, several events at once, or from outside the calendar.

## 37. How repeating events work

**Decision.** For release 0.6.0, in both versions:
- **Every** 1, 2, 3 … days, weeks or months. For weeks, on one or more days of the week. It never ends, or ends on a day or after a number of times.
- **The app keeps one event with its rule** (`repeat`), not a copy for every day. The core works out which ones are in the days shown, with no library.
- **People choose what they change:** only this one, this one and all after it, or all of them. The same after a move and for a delete.
- **The clock counts:** 09:00 stays 09:00 when the clocks change. On the 31st of every month, a shorter month uses its last day. Weeks are counted from Monday, as in calendar files, whatever day the view starts on.

**Why.** One rule is easy to keep and to change, and an event can repeat without an end.
**Cost.** The app stores the rule, and a change to one event of a series saves two things together. Not in 0.6.0: every year, "the last Friday of the month", public holidays, and reading or writing calendar files.

## 38. Beta with 0.6.0

**Decision.** The scheduler is a beta from 0.6.0 on, when it has drag and drop and repeating events. The version stays a plain number, not `0.6.0-beta`, so `npm install` gives it to everybody. Before the release, a person goes through the testing checklist in Chrome, Edge, Firefox and Safari.

**Why.** It has what most apps need: four views, adding, moving, repeating, and everything with the keyboard. "Alpha" says less than that.
**Cost.** People expect more care with changes. Names can still change before 1.0. [Decision 23](#23-the-first-release-030-is-an-alpha) waited for use by others; now what it can do decides, and we don't know yet how many apps use it. Other languages and a column for each person or room come after the beta.
