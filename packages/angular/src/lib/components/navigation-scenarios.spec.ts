import { ComponentFixture, TestBed } from '@angular/core/testing';
import { dateKey, parseDateKey } from '@beez365/scheduler-core';
import { monthNavigationScenarios, timelineNavigationScenarios } from '@beez365/scheduler-core/testing';
import { CalendarViewComponent } from './calendar-view/calendar-view.component';
import { TimelineViewComponent } from './timeline-view/timeline-view.component';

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
