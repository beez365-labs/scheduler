import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SchedulerEvent } from '../../models/event.model';
import { EventService } from '../../services/event.service';
import { SchedulerService } from '../../services/scheduler.service';
import { SchedulerComponent } from './scheduler.component';

describe('SchedulerComponent repeating events', () => {
  /** Mondays and Wednesdays from 1 February 2027, 6 times. */
  const training: SchedulerEvent = {
    id: 'training', title: 'Training', start: new Date(2027, 1, 1, 9), end: new Date(2027, 1, 1, 10),
    repeat: { unit: 'week', days: [1, 3], count: 6 },
  };
  const visit: SchedulerEvent = { id: 'visit', title: 'Visit', start: new Date(2027, 1, 2, 9), end: new Date(2027, 1, 2, 10) };
  let fixture: ComponentFixture<SchedulerComponent>;

  async function show(view: 'month' | 'week' | 'list', events = [training, visit]): Promise<void> {
    fixture = TestBed.createComponent(SchedulerComponent);
    fixture.componentRef.setInput('events', events);
    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('currentDate', training.start);
    fixture.componentRef.setInput('options', { firstDayOfWeek: 1 });
    fixture.componentRef.setInput('height', 500);
    await settle();
  }
  async function settle(): Promise<void> {
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
  }
  const shown = () => Array.from(fixture.nativeElement.querySelectorAll('[data-event-id]') as NodeListOf<HTMLElement>, event => event.dataset['eventId']!);
  const event = (id: string) => fixture.nativeElement.querySelector(`[data-event-id="${id}"]`) as HTMLElement;
  const days = (...list: string[]) => list.map(day => `training@2027-02-${day}`);

  afterEach(() => {
    TestBed.inject(SchedulerService).setView('month');
    TestBed.inject(EventService).setEvents([]);
  });

  it('shows all of them in the month, with a sign and in words', async () => {
    await show('month');
    expect(shown().sort()).toEqual([...days('01', '03', '08', '10', '15', '17'), 'visit']);
    const one = event('training@2027-02-10');
    expect(one.closest<HTMLElement>('[data-date]')!.dataset['date']).toBe('2027-02-10');
    expect(one.getAttribute('aria-label')).toBe('Event: Training from 09:00 to 10:00, repeats');
    expect(one.querySelector('beez-icon')).not.toBeNull();
    expect(event('visit').querySelector('beez-icon')).toBeNull();
  });

  for (const view of ['week', 'list'] as const) {
    it(`shows those of its days in the ${view}, also after going on`, async () => {
      await show(view);
      expect(shown().sort()).toEqual([...days('01', '03'), 'visit']);
      expect(event('training@2027-02-03').querySelector('beez-icon')).not.toBeNull();
      fixture.componentInstance.goToNext();
      await settle();
      expect(shown()).toEqual(days('08', '10'));
    });
  }

  it('shows a long one as a bar above the hours', async () => {
    await show('week', [{ ...training, allDay: true, end: new Date(2027, 1, 1, 23, 59, 59) }]);
    const bars = fixture.nativeElement.querySelectorAll('.long-event') as NodeListOf<HTMLElement>;
    expect(bars.length).toBe(2);
    expect(bars[1].getAttribute('aria-label')).toContain('February 3, 2027, repeats');
    expect(bars[1].querySelector('beez-icon')).not.toBeNull();
  });

  it('tells the app which one was opened, and does not change it yet', async () => {
    await show('month');
    const opened = jasmine.createSpy('eventClick');
    fixture.componentInstance.eventClick.subscribe(opened);
    event('training@2027-02-08').click();
    await settle();
    expect(opened).toHaveBeenCalledOnceWith(jasmine.objectContaining({ seriesId: 'training', occurrence: new Date(2027, 1, 8, 9) }));
    expect(fixture.componentInstance.selectedEvent?.editable).toBeFalse();
    expect(event('training@2027-02-08').getAttribute('aria-keyshortcuts')).toBeNull();
    expect(event('visit').getAttribute('aria-keyshortcuts')).toBe('M');
  });
});
