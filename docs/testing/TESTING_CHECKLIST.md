# Testing checklist

The maintainer's pass before a release (roadmap stage 3; React uses the same list in stage 5). Run it on `main`, in the Angular and the React demo, in every browser in the table. Automated tests (`npm test`, `check:theme`) must already pass; this list covers what they can't: how it looks and feels.

Note a problem as a GitHub issue with the browser, window size and colour mode, then tick the row when it's fixed.

How to start a demo (after `npm install`):

- Angular: `npm run start:angular-demo`, then http://localhost:4200
- React: `npm run start:react-demo`, then http://localhost:5173. With `-- --host` at the end, a phone in the same network can open it too

**React only**
- [ ] "The server is slow": the dialog waits, and can't be closed or saved twice
- [ ] "The server fails": the dialog stays open, shows the error, and keeps what you typed
- [ ] The four Mantle UI themes: everything is readable, also in the dialog
- [ ] "In a Mantle UI toast": the message comes from Mantle UI

## Browsers

`light-dark()` needs Chrome 123, Safari 17.5 or Firefox 120, or later.

| Browser | Device | Tester | Date | Result |
|---|---|---|---|---|
| Chrome | Mac or Windows | | | |
| Edge | Windows | | | |
| Firefox | Mac or Windows | | | |
| Safari | Mac | | | |
| Safari | iPhone or iPad | | | |
| Chrome | Android (if available) | | | |

## In each browser

### Layout and sizes
- [ ] Every view fills the window under the toolbar, with no page scroll
- [ ] Month shows every week. In a short window the area scrolls to the last week; in a tall one the rows stretch
- [ ] Week and day: the hours scroll inside and the navigation stays visible
- [ ] Resizing the window, or opening and closing the drawer, refits every view
- [ ] Narrow window (about 400px): "Today" and "Add event" are on one row with the views below, nothing overlaps, and each weekday name is above its days

### Colour modes
- [ ] Light, Dark and Device all work; Device follows the system setting
- [ ] After a reload the chosen mode is remembered
- [ ] Text is readable everywhere in both modes, including the dialog, tooltips and toasts

### Month view
- [ ] Today is highlighted; Previous, Next and Today move by a month
- [ ] Double-click a day: the dialog opens for that day; the "Add event" button uses the day that is chosen
- [ ] Click an event: it opens for editing (the same in week, day and list; on a phone or tablet, tap it)

### Week and day views
- [ ] The view opens near the current time
- [ ] Double-click a slot: the dialog opens at that time, with the default duration (15, 30 or 60 min from the demo controls)
- [ ] Events that overlap sit side by side
- [ ] All-day events, and events of 24 hours or more, are bars in a row at the top, over all their days; after three rows it scrolls
- [ ] A shorter event past midnight shows a part on both days
- [ ] Tab reaches the bars before the hours; the arrows move between them, Enter opens one

### List view
- [ ] Events for the period are listed in time order; with none, "No events this week" shows
- [ ] "Add event": the dialog opens, for a day in the week shown

### Event dialog
- [ ] Create, edit and delete each work, and the view updates straight away
- [ ] Timed and All day switch correctly; start and end follow
- [ ] Leaving the title empty, or ending before the start, shows the error in red and blocks Save
- [ ] Background and text colours apply to the event
- [ ] One scrollbar at most, in the dialog body; header and buttons stay visible
- [ ] Escape closes it, and focus goes back to where it was; after deleting an event, focus is on its day or time

### Messages
- [ ] Inline mode: success, info, warning and error appear inline and can be closed
- [ ] Toast mode: the same four appear as toasts and close by themselves
- [ ] Errors are always red, in both colour modes

### Keyboard (Chrome and Safari at least)
- [ ] Tab reaches one day or time in each view, then its events; the focus outline is always visible, on events too
- [ ] On an event, in every view: Enter and Space open it; in month, week and day, Escape goes back to its day or time
- [ ] List: Up, Down, Home and End move between events
- [ ] Month: arrows, Home/End and Page Up/Down move the focus; Enter adds an event; Space selects a day
- [ ] Week and day: arrows move between slots; Enter adds an event; Space selects a time
- [ ] Every toolbar button and dialog control works without a mouse
- [ ] M on an event, then the arrow keys: a frame shows the new place. Enter saves, Escape stops
- [ ] Shift with Up or Down makes it shorter or longer
- [ ] "Undo" in the message puts it back, and the focus is on the event again
- [ ] The locked event opens to read, and does not move
- [ ] React demo: a place on Saturday is refused, with the reason

### Moving with the mouse
- [ ] An event goes to another day and time, and its frame follows the mouse
- [ ] Pulling the lower edge of an event makes it longer or shorter
- [ ] Near the upper and lower edge the hours scroll
- [ ] A long event above the hours goes to other days, and its right edge changes the last day
- [ ] In the month, an event goes to another day and keeps its time
- [ ] Escape stops it, and releasing the mouse then changes nothing
- [ ] A click without dragging still opens the event
- [ ] Dragging over empty times, down and up, opens "Create Event" with that start and end
- [ ] Dragging over days of the month opens it for those whole days
- [ ] Cancel in that dialog adds nothing, and Escape while dragging opens no dialog
- [ ] A click on an empty time still only chooses it
- [ ] React demo: dragging over times on Saturday is refused, with the reason
- [ ] On a phone or tablet, a finger only scrolls

### Repeating events
- [ ] An event with "Repeat" shows on all its days, with the sign, in every view
- [ ] The sentence under "Repeat" changes with every choice, and names the right last day
- [ ] "Save" without a day of the week, or with a wrong number, says what is wrong
- [ ] After a change, and for a delete, the dialog asks: only this one, this one and all after it, or all of them. Each does what it says
- [ ] Moving one with the mouse, and with M and the arrow keys, asks the same. Cancel puts it back, and "Undo" takes the move back
- [ ] Cancel in that question goes back to the dialog, and nothing is lost
- [ ] After a change of the rule, "Only this one" is not there

### Screen reader (VoiceOver on Mac, at least once)
- [ ] Days and slots are read with their date and time, and with any events in them
- [ ] Changing the view or period is announced
- [ ] Messages are announced once
- [ ] While an event moves, every new day and time is read, and at the end what was saved

### Sample data
- [ ] "Add Sample Events" adds events across the views; "Clear All Events" removes them
- [ ] "Go to Today" works from any view and period

## Result

The pass is done when every browser row has a result, every box is ticked or has an open issue the maintainers accept for the release, and the date is noted in the roadmap.
