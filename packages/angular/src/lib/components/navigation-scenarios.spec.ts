import { ComponentFixture, TestBed } from '@angular/core/testing';
import { dateKey, parseDateKey } from '@beez365/scheduler-core';
import { barNavigationScenarios, eventKeyScenarios, listNavigationScenarios, monthNavigationScenarios, timelineNavigationScenarios } from '@beez365/scheduler-core/testing';
import { CalendarViewComponent } from './calendar-view/calendar-view.component';
import { SchedulerComponent } from './scheduler/scheduler.component';
import { TimelineViewComponent } from './timeline-view/timeline-view.component';
import { EventService } from '../services/event.service';

/**
 * The shared behaviour scenarios from the core (decision 16), run against the
 * rendered Angular components with real key presses. The React package runs
 * the same list, so both versions behave the same.
 */

function press(fixture: ComponentFixture<unknown>, init: KeyboardEventInit): void {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  (document.activeElement as HTMLElement).dispatchEvent(event);
  fixture.detectChanges();
}

describe('Shared scenarios: month view keyboard navigation', () => {
  for (const s of monthNavigationScenarios) {
    it(s.name, async () => {
      await TestBed.configureTestingModule({ imports: [CalendarViewComponent] }).compileComponents();
      const fixture = TestBed.createComponent(CalendarViewComponent);
      const requested: string[] = [];
      fixture.componentInstance.navigateToDate.subscribe(date => requested.push(dateKey(date)));
      fixture.componentRef.setInput('currentDate', parseDateKey(s.shown));
      fixture.componentRef.setInput('firstDayOfWeek', s.weekStart);
      fixture.detectChanges();

      const cell = fixture.nativeElement.querySelector(`.day-cell[data-date="${s.focused}"]`) as HTMLElement;
      cell.focus();
      fixture.detectChanges();
      press(fixture, s.key);

      expect(dateKey(fixture.componentInstance.focusedDate)).toBe(s.expected);
      if (s.periodChanged) {
        // The parent owns the month shown: it is asked to show the new month.
        expect(requested).toEqual([s.expected]);
      } else {
        expect(requested).toEqual([]);
        expect((document.activeElement as HTMLElement).dataset['date']).toBe(s.expected);
      }
    });
  }
});

describe('Shared scenarios: week and day view keyboard navigation', () => {
  for (const s of timelineNavigationScenarios) {
    it(s.name, async () => {
      await TestBed.configureTestingModule({ imports: [TimelineViewComponent] }).compileComponents();
      const fixture = TestBed.createComponent(TimelineViewComponent);
      const requested: string[] = [];
      fixture.componentInstance.navigateToDate.subscribe(date => requested.push(dateKey(date)));
      fixture.componentRef.setInput('currentDate', parseDateKey(s.shown));
      fixture.componentRef.setInput('viewType', s.view);
      fixture.componentRef.setInput('firstDayOfWeek', s.weekStart);
      fixture.componentRef.setInput('slotDuration', 30);
      fixture.detectChanges();

      const slot = fixture.nativeElement.querySelector(
        `[data-slot="${s.focused.date}-${s.focused.slotIndex}"]`
      ) as HTMLElement;
      slot.focus();
      fixture.detectChanges();
      press(fixture, s.key);

      const component = fixture.componentInstance;
      expect({ date: dateKey(component.focusedDate), slotIndex: component.focusedSlotIndex }).toEqual(s.expected);
      if (s.periodChanged) {
        expect(requested).toEqual([s.expected.date]);
      } else {
        expect(requested).toEqual([]);
        expect((document.activeElement as HTMLElement).dataset['slot']).toBe(`${s.expected.date}-${s.expected.slotIndex}`);
      }
    });
  }
});

const EVENT = { id: 'visit', title: 'Site visit', start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11) };

for (const view of ['month', 'week', 'day'] as const) {
  describe(`Shared scenarios: keys on an event in the ${view} view`, () => {
    for (const s of eventKeyScenarios) {
      it(s.name, async () => {
        await TestBed.configureTestingModule({ imports: [CalendarViewComponent, TimelineViewComponent] }).compileComponents();
        const fixture: ComponentFixture<CalendarViewComponent | TimelineViewComponent> =
          view === 'month' ? TestBed.createComponent(CalendarViewComponent) : TestBed.createComponent(TimelineViewComponent);
        const opened: string[] = [];
        fixture.componentInstance.eventClick.subscribe(event => opened.push(event.id));
        fixture.componentRef.setInput('currentDate', EVENT.start);
        if (view !== 'month') {
          fixture.componentRef.setInput('viewType', view);
        }
        fixture.componentRef.setInput('events', [EVENT]);
        fixture.detectChanges();

        const element = fixture.nativeElement.querySelector('[data-event-id="visit"]') as HTMLElement;
        const cell = element.closest('[role="gridcell"]');
        element.focus();
        fixture.detectChanges();
        // Its day or time is the Tab stop, and Tab reaches the event from there.
        expect(cell?.getAttribute('tabindex')).toBe('0');
        expect(element.getAttribute('tabindex')).toBe('0');
        press(fixture, s.key);

        expect(opened).toEqual(s.expected === 'open' ? ['visit'] : []);
        expect(document.activeElement).toBe(s.expected === 'back' ? cell : element);
      });
    }
  });
}

describe('Shared scenarios: list view keyboard navigation', () => {
  for (const s of listNavigationScenarios) {
    it(s.name, async () => {
      await TestBed.configureTestingModule({ imports: [SchedulerComponent] }).compileComponents();
      const fixture = TestBed.createComponent(SchedulerComponent);
      fixture.detectChanges();
      TestBed.inject(EventService).setEvents(
        Array.from({ length: s.count }, (_, i) => ({ ...EVENT, id: `event-${i}` }))
      );
      fixture.componentInstance.goToDate(EVENT.start);
      fixture.componentInstance.changeView('list');
      fixture.detectChanges();

      (fixture.nativeElement.querySelector(`[data-event-id="event-${s.focused}"]`) as HTMLElement).focus();
      fixture.detectChanges();
      press(fixture, s.key);

      expect((document.activeElement as HTMLElement).dataset['eventId']).toBe(`event-${s.expected}`);
      const stops = fixture.nativeElement.querySelectorAll('.event-list [tabindex="0"]');
      expect(stops.length).toBe(1);
      expect(stops[0]).toBe(document.activeElement);
    });
  }
});

describe('Shared scenarios: long events keyboard navigation', () => {
  for (const s of barNavigationScenarios) {
    it(s.name, async () => {
      await TestBed.configureTestingModule({ imports: [TimelineViewComponent] }).compileComponents();
      const fixture = TestBed.createComponent(TimelineViewComponent);
      fixture.componentRef.setInput('currentDate', EVENT.start);
      fixture.componentRef.setInput('events', Array.from({ length: s.count }, (_, i) => ({ ...EVENT, id: `event-${i}`, allDay: true })));
      fixture.detectChanges();

      (fixture.nativeElement.querySelector(`[data-event-id="event-${s.focused}"]`) as HTMLElement).focus();
      fixture.detectChanges();
      press(fixture, s.key);

      expect((document.activeElement as HTMLElement).dataset['eventId']).toBe(`event-${s.expected}`);
      const stops = fixture.nativeElement.querySelectorAll('.long-events [tabindex="0"]');
      expect(stops.length).toBe(1);
      expect(stops[0]).toBe(document.activeElement);
    });
  }
});
