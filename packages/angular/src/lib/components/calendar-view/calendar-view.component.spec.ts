import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendarViewComponent } from './calendar-view.component';

describe('CalendarViewComponent keyboard navigation', () => {
  let fixture: ComponentFixture<CalendarViewComponent>;
  let component: CalendarViewComponent;

  // February 2026 starts on a Sunday and has 28 days.
  const FEB_2026 = new Date(2026, 1, 10);

  function grid(): HTMLElement {
    return fixture.nativeElement.querySelector('.calendar-grid');
  }

  function cell(key: string): HTMLElement {
    return fixture.nativeElement.querySelector(`.day-cell[data-date="${key}"]`);
  }

  function tabStops(): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.day-cell[tabindex="0"]'));
  }

  function activeDate(): string | undefined {
    return (document.activeElement as HTMLElement | null)?.dataset['date'];
  }

  function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    (document.activeElement as HTMLElement).dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  function focusDate(key: string): void {
    cell(key).focus();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CalendarViewComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(CalendarViewComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('currentDate', FEB_2026);
    fixture.detectChanges();
  });

  it('has exactly one day in the Tab order, and the grid itself is not a Tab stop', () => {
    expect(tabStops().length).toBe(1);
    expect(grid().hasAttribute('tabindex')).toBeFalse();
  });

  it('moves by day with Left and Right, and by week with Up and Down', () => {
    focusDate('2026-02-10');

    press('ArrowRight');
    expect(activeDate()).toBe('2026-02-11');
    press('ArrowLeft');
    press('ArrowLeft');
    expect(activeDate()).toBe('2026-02-09');
    press('ArrowDown');
    expect(activeDate()).toBe('2026-02-16');
    press('ArrowUp');
    expect(activeDate()).toBe('2026-02-09');
    expect(tabStops().length).toBe(1);
  });

  it('moves to the start and end of the week with Home and End, respecting firstDayOfWeek', () => {
    fixture.componentRef.setInput('firstDayOfWeek', 1); // Monday
    fixture.detectChanges();
    focusDate('2026-02-11'); // Wednesday

    press('Home');
    expect(activeDate()).toBe('2026-02-09'); // Monday
    press('End');
    expect(activeDate()).toBe('2026-02-15'); // Sunday
  });

  it('prevents the browser default for navigation keys', () => {
    focusDate('2026-02-10');
    expect(press('ArrowDown').defaultPrevented).toBeTrue();
  });

  it('asks the parent to change month when navigation leaves the month, then focuses the new date', () => {
    const requested: Date[] = [];
    component.navigateToDate.subscribe(d => requested.push(d));
    focusDate('2026-02-28');

    press('ArrowRight');
    expect(requested.length).toBe(1);
    expect(component.dateKey(requested[0])).toBe('2026-03-01');

    // The parent passes the new month back in.
    fixture.componentRef.setInput('currentDate', requested[0]);
    fixture.detectChanges();
    expect(activeDate()).toBe('2026-03-01');
    expect(tabStops().length).toBe(1);
  });

  it('changes exactly one month per Page Down, keeping the day where possible', () => {
    const requested: Date[] = [];
    component.navigateToDate.subscribe(d => requested.push(d));
    focusDate('2026-02-10');

    press('PageDown');
    expect(requested.length).toBe(1);
    expect(component.dateKey(requested[0])).toBe('2026-03-10');
  });

  it('clamps to the last day of a shorter month', () => {
    fixture.componentRef.setInput('currentDate', new Date(2026, 0, 31));
    fixture.detectChanges();
    focusDate('2026-01-31');

    press('PageDown'); // no parent listening: the view changes month itself
    expect(activeDate()).toBe('2026-02-28');
  });

  it('changes year with Shift + Page Up', () => {
    focusDate('2026-02-10');
    press('PageUp', { shiftKey: true });
    expect(activeDate()).toBe('2025-02-10');
  });

  it('opens the focused day with Enter', () => {
    const opened: Date[] = [];
    component.dayDoubleClick.subscribe(e => opened.push(e.date));
    focusDate('2026-02-12');

    press('Enter');
    expect(opened.length).toBe(1);
    expect(component.dateKey(opened[0])).toBe('2026-02-12');
  });

  it('selects the focused day with Space', () => {
    focusDate('2026-02-12');
    press(' ');
    expect(cell('2026-02-12').getAttribute('aria-selected')).toBe('true');
  });

  it('keeps the Tab stop in the month shown when the toolbar changes month, without stealing focus', () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();

    fixture.componentRef.setInput('currentDate', new Date(2026, 3, 1)); // April
    fixture.detectChanges();

    const stops = tabStops();
    expect(stops.length).toBe(1);
    expect(stops[0].dataset['date']!.startsWith('2026-04')).toBeTrue();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('keeps the Tab stop when the days are rebuilt with new Date objects', () => {
    focusDate('2026-02-18');
    fixture.componentRef.setInput('currentDate', new Date(2026, 1, 20)); // same month, new object
    fixture.componentRef.setInput('events', []);
    fixture.detectChanges();
    expect(tabStops().map(c => c.dataset['date'])).toEqual(['2026-02-18']);
  });

  it('puts the column headers in the same order as the days when weeks start on Monday', () => {
    fixture.componentRef.setInput('firstDayOfWeek', 1);
    fixture.detectChanges();
    const headers = Array.from(fixture.nativeElement.querySelectorAll('.day-name')).map(h => (h as HTMLElement).textContent?.trim());
    expect(headers).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    const firstCell = fixture.nativeElement.querySelector('.day-cell') as HTMLElement;
    expect(new Date(firstCell.dataset['date'] + 'T00:00').getDay()).toBe(1);
  });
});
