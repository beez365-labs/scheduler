import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TimelineViewComponent } from './timeline-view.component';

describe('TimelineViewComponent keyboard navigation', () => {
  let fixture: ComponentFixture<TimelineViewComponent>;
  let component: TimelineViewComponent;

  // The week of Sunday 8 to Saturday 14 February 2026, with 30-minute slots.
  const WEEK = new Date(2026, 1, 11);
  const NINE_AM = 18;

  function slot(dateKey: string, index: number): HTMLElement {
    return fixture.nativeElement.querySelector(`.day-slot[data-slot="${dateKey}-${index}"]`);
  }

  function tabStops(): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.day-slot[tabindex="0"]'));
  }

  function active(): string | undefined {
    return (document.activeElement as HTMLElement | null)?.dataset['slot'];
  }

  function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    (document.activeElement as HTMLElement).dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  function focusSlot(dateKey: string, index: number): void {
    slot(dateKey, index).focus();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TimelineViewComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(TimelineViewComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('currentDate', WEEK);
    fixture.componentRef.setInput('viewType', 'week');
    fixture.componentRef.setInput('businessHours', { start: '09:00', end: '17:00' });
    fixture.detectChanges();
  });

  it('has exactly one slot in the Tab order, starting at business hours when today is not shown', () => {
    const stops = tabStops();
    expect(stops.length).toBe(1);
    expect(stops[0].dataset['slot']).toBe(`2026-02-08-${NINE_AM}`);
  });

  it('exposes a grid with labelled cells', () => {
    expect(fixture.nativeElement.querySelector('[role="grid"]')).not.toBeNull();
    expect(slot('2026-02-09', NINE_AM).getAttribute('aria-label')).toContain('Monday, February 9, 2026, 9:00 AM');
  });

  it('moves by slot with Up and Down, and by day with Left and Right', () => {
    focusSlot('2026-02-09', NINE_AM);

    press('ArrowDown');
    expect(active()).toBe(`2026-02-09-${NINE_AM + 1}`);
    press('ArrowRight');
    expect(active()).toBe(`2026-02-10-${NINE_AM + 1}`);
    press('ArrowUp');
    press('ArrowLeft');
    expect(active()).toBe(`2026-02-09-${NINE_AM}`);
    expect(tabStops().length).toBe(1);
  });

  it('moves to the first and last day with Home and End, and the first and last slot with Ctrl', () => {
    focusSlot('2026-02-11', NINE_AM);

    press('Home');
    expect(active()).toBe(`2026-02-08-${NINE_AM}`);
    press('End');
    expect(active()).toBe(`2026-02-14-${NINE_AM}`);
    press('Home', { ctrlKey: true });
    expect(active()).toBe('2026-02-14-0');
    press('End', { ctrlKey: true });
    expect(active()).toBe('2026-02-14-47');
  });

  it('stops at the first and last slot of the day', () => {
    focusSlot('2026-02-11', 0);
    press('ArrowUp');
    expect(active()).toBe('2026-02-11-0');
  });

  it('asks the parent to show the next week when navigation leaves the week, then focuses the slot', () => {
    const requested: Date[] = [];
    component.navigateToDate.subscribe(d => requested.push(d));
    focusSlot('2026-02-14', NINE_AM);

    press('ArrowRight');
    expect(requested.length).toBe(1);
    expect(requested[0].getDate()).toBe(15);

    fixture.componentRef.setInput('currentDate', requested[0]);
    fixture.detectChanges();
    expect(active()).toBe(`2026-02-15-${NINE_AM}`);
    expect(tabStops().length).toBe(1);
  });

  it('changes week with Page Down, keeping the weekday and time', () => {
    focusSlot('2026-02-10', NINE_AM);
    press('PageDown'); // no parent listening: the view changes week itself
    expect(active()).toBe(`2026-02-17-${NINE_AM}`);
  });

  it('changes by one day with Page Down in day view', () => {
    fixture.componentRef.setInput('viewType', 'day');
    fixture.detectChanges();
    focusSlot('2026-02-11', NINE_AM);

    press('PageDown');
    expect(active()).toBe(`2026-02-12-${NINE_AM}`);
  });

  it('opens the focused slot with Enter', () => {
    const opened: { date: Date; time: string }[] = [];
    component.slotDoubleClick.subscribe(e => opened.push(e));
    focusSlot('2026-02-12', NINE_AM + 3);

    press('Enter');
    expect(opened.length).toBe(1);
    expect(opened[0].date.getDate()).toBe(12);
    expect(opened[0].time).toBe('10:30');
  });

  it('keeps the Tab stop when the days are rebuilt with new Date objects', () => {
    focusSlot('2026-02-12', NINE_AM);
    fixture.componentRef.setInput('currentDate', new Date(2026, 1, 13)); // same week, new object
    fixture.detectChanges();
    expect(tabStops().map(s => s.dataset['slot'])).toEqual([`2026-02-12-${NINE_AM}`]);
  });

  it('starts the week on the first day of the week it is given', () => {
    fixture.componentRef.setInput('firstDayOfWeek', 1);
    fixture.detectChanges();
    expect(fixture.componentInstance.days.map(d => d.date.getDay())).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });

  it('places events at the same time side by side (from hands-on testing)', () => {
    const day = new Date(2026, 11, 16);
    const at = (h: number, m = 0) => new Date(2026, 11, 16, h, m);
    const a = { id: 'a', title: 'Project Review', start: at(14), end: at(15, 30) };
    const b = { id: 'b', title: 'Client call', start: at(14), end: at(15) };
    fixture.componentRef.setInput('currentDate', day);
    fixture.componentRef.setInput('events', [a, b]);
    fixture.detectChanges();
    const blocks = Array.from(fixture.nativeElement.querySelectorAll('.event-block')) as HTMLElement[];
    expect(blocks.length).toBe(2);
    const [first, second] = blocks.map(el => el.getBoundingClientRect()).sort((x, y) => x.left - y.left);
    expect(first.right).toBeLessThanOrEqual(second.left + 1);
    expect(first.width).toBeGreaterThan(0);
    expect(Math.abs(first.width - second.width)).toBeLessThan(1);
  });
});
