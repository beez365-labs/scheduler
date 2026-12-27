import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SchedulerEvent } from '../../models/event.model';
import { TimelineViewComponent } from './timeline-view.component';

/** Whole days and events of 24 hours or more are bars above the hours; shorter ones are cut at midnight. */
describe('TimelineViewComponent long events', () => {
  let fixture: ComponentFixture<TimelineViewComponent>;
  const at = (day: number, h = 0, m = 0) => new Date(2027, 1, day, h, m);
  const conference: SchedulerEvent = { id: 'conference', title: 'Conference', allDay: true, start: at(9), end: at(11, 23, 59) };
  const survey: SchedulerEvent = { id: 'survey', title: 'Survey', start: at(8, 14), end: at(10, 11) };
  const night: SchedulerEvent = { id: 'night', title: 'Night shift', start: at(11, 22), end: at(12, 6) };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TimelineViewComponent] }).compileComponents();
    fixture = TestBed.createComponent(TimelineViewComponent);
    fixture.componentRef.setInput('currentDate', at(10));
  });

  function show(events: SchedulerEvent[]): void {
    fixture.componentRef.setInput('events', events);
    fixture.detectChanges();
  }

  function all(selector: string): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll(selector));
  }

  it('are bars over all their days, with their times', () => {
    show([conference, survey]);
    const days = all('.day-header').map(day => day.getBoundingClientRect()); // Sunday 7 to Saturday 13
    const [first, second] = all('.long-event');
    expect(first.textContent?.replace(/\s+/g, ' ').trim()).toBe('14:00 Survey until Wed 11:00');
    expect(second.getAttribute('aria-label')).toBe('Event: Conference, all day, Tuesday, February 9, 2027 to Thursday, February 11, 2027');
    const bar = second.getBoundingClientRect();
    expect(Math.abs(bar.left - days[2].left)).toBeLessThan(4);
    expect(Math.abs(bar.right - days[4].right)).toBeLessThan(4);
    expect(bar.top).toBeGreaterThanOrEqual(first.getBoundingClientRect().bottom);
    expect(all('.event-block')).toEqual([]);
  });

  it('keep the days above their times in a narrow window', () => {
    fixture.nativeElement.style.display = 'block';
    fixture.nativeElement.style.width = '340px';
    show([conference]);
    const left = (selector: string) => all(selector).map(e => e.getBoundingClientRect().left);
    const slots = left('.time-slot:first-child .day-slot');
    left('.day-header').forEach((x, i) => expect(Math.abs(x - slots[i])).toBeLessThan(8)); // the width of the scrollbar
  });

  it('have no row when there are none, and follow the week', () => {
    show([night, survey]);
    expect(all('.long-events').length).toBe(1);
    fixture.componentRef.setInput('currentDate', at(17));
    fixture.detectChanges();
    expect(all('.long-events')).toEqual([]);
  });

  it('show a shorter event past midnight on both days', () => {
    show([night]);
    const parts = all('.event-block');
    expect(parts.map(part => part.closest<HTMLElement>('.day-slot')!.dataset['slot'])).toEqual(['2027-02-12-0', '2027-02-11-44']);
    expect(parts.map(part => part.offsetHeight)).toEqual([12 * 60 - 4, 4 * 60 - 4]);
  });

  it('open with a click and with Enter', () => {
    const opened: string[] = [];
    fixture.componentInstance.eventClick.subscribe(event => opened.push(event.id));
    show([conference]);
    all('.long-event')[0].click();
    all('.long-event')[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(opened).toEqual(['conference', 'conference']);
  });
});
