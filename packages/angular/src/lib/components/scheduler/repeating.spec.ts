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

  describe('Repeat in the dialog', () => {
    const field = (id: string) => document.querySelector(`#${id}`) as HTMLInputElement;
    const sentence = () => document.querySelector('app-repeat-fields [role="status"]')!.textContent;
    const weekday = (name: string) => document.querySelector(`.weekday[aria-label="${name}"]`) as HTMLButtonElement;
    async function type(id: string, value: string): Promise<void> {
      field(id).value = value;
      field(id).dispatchEvent(new Event('input'));
      field(id).dispatchEvent(new Event('change'));
      await settle();
    }
    async function click(element: HTMLElement): Promise<void> {
      element.click();
      await settle();
    }
    async function save(): Promise<void> {
      await click(Array.from(document.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Save')!);
    }
    async function add(): Promise<void> {
      fixture.nativeElement.querySelector('[data-date="2027-02-01"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await settle();
      await type('title', 'Course');
      await type('startTime', '09:00');
      await type('endTime', '10:00');
    }

    it('makes a new event that repeats on the chosen days, a number of times', async () => {
      await show('month', [visit]);
      const created = jasmine.createSpy('eventCreate');
      fixture.componentInstance.eventCreate.subscribe(created);
      await add();
      expect(field('repeatEvery')).toBeNull();
      await type('repeat', 'week');
      expect(sentence()).toBe('Every week on Monday, 09:00 to 10:00, without an end.');
      await click(weekday('Wednesday'));
      await type('repeatCount', '6');
      expect(sentence()).toBe('Every week on Monday and Wednesday, 09:00 to 10:00, 6 times. The last one is Wednesday, February 17, 2027.');
      expect(weekday('Monday').getAttribute('aria-pressed')).toBe('true');
      await save();
      expect(created).toHaveBeenCalledOnceWith(jasmine.objectContaining({
        title: 'Course', start: new Date(2027, 1, 1, 9), repeat: { unit: 'week', days: [1, 3], count: 6 },
      }));
      expect(shown().filter(id => id !== 'visit').length).toBe(6);
    });

    it('gives an event a rule, and none when it goes back to none', async () => {
      await show('month', [visit]);
      const updated = jasmine.createSpy('eventUpdate');
      fixture.componentInstance.eventUpdate.subscribe(updated);
      await click(event('visit'));
      await type('repeat', 'month');
      await type('repeat', 'never');
      await save();
      expect(Object.keys(updated.calls.mostRecent().args[0])).not.toContain('repeat');
      await click(event('visit'));
      await type('repeat', 'day');
      await type('repeatEvery', '3');
      await type('repeatUntil', '2027-02-10');
      await save();
      expect(updated.calls.mostRecent().args[0].repeat).toEqual({ unit: 'day', every: 3, until: new Date(2027, 1, 10) });
      expect(shown()).toEqual(['visit@2027-02-02', 'visit@2027-02-05', 'visit@2027-02-08']);
    });

    it('says what is wrong, and saves nothing', async () => {
      await show('month', [visit]);
      const created = jasmine.createSpy('eventCreate');
      fixture.componentInstance.eventCreate.subscribe(created);
      await add();
      await type('repeat', 'week');
      await click(weekday('Monday'));
      await save();
      expect(document.querySelector('.validation-errors')!.textContent).toContain('Choose at least one day of the week');
      await click(weekday('Tuesday'));
      await type('repeatEvery', '0');
      await save();
      expect(field('repeatEvery').getAttribute('aria-invalid')).toBe('true');
      expect(created).not.toHaveBeenCalled();
    });

    it('says the rule of one of a series, and has no Repeat for one that was changed alone', async () => {
      await show('month', [training, { ...visit, seriesId: 'training', occurrence: new Date(2027, 1, 1, 9) }]);
      await click(event('training@2027-02-10'));
      expect(document.querySelector('app-event-dialog')!.textContent).toContain('6 times. The last one is Wednesday, February 17, 2027.');
      fixture.componentInstance.closeEventDialog();
      await settle();
      await click(event('visit'));
      expect(field('title')).not.toBeNull();
      expect(field('repeat')).toBeNull();
    });
  });
});
