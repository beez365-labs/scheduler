import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { moveScenarios } from '@beez365/scheduler-core/testing';
import { EventMove, SchedulerEvent } from '../../models/event.model';
import { SchedulerOptions, ViewType } from '../../models/scheduler-config.model';
import { AnnouncementService } from '../../services/announcement.service';
import { EventService } from '../../services/event.service';
import { NotificationService } from '../../services/notification.service';
import { SchedulerService } from '../../services/scheduler.service';
import { EventDialogComponent } from '../event-dialog/event-dialog.component';
import { SchedulerComponent } from './scheduler.component';

const visit: SchedulerEvent = {
  id: 'visit', title: 'Site visit', start: new Date(2026, 1, 18, 9), end: new Date(2026, 1, 18, 11), data: { job: 7 },
};
const later = { ...visit, start: new Date(2026, 1, 18, 9, 15), end: new Date(2026, 1, 18, 11, 15) };

describe('SchedulerComponent moving events with the keyboard', () => {
  let fixture: ComponentFixture<SchedulerComponent>;
  let updates: SchedulerEvent[];
  let drops: EventMove[];
  let resizes: EventMove[];
  let places: jasmine.Spy;

  const find = (selector: string) => fixture.nativeElement.querySelector(selector) as HTMLElement;
  const event = () => find('.scheduler-content [data-event-id="visit"]');
  const ghost = () => find('.move-ghost');
  const lastPlace = () => places.calls.mostRecent()?.args[0];

  async function show(shown: SchedulerEvent, view: ViewType = 'week', options: Partial<SchedulerOptions> = {}): Promise<void> {
    fixture = TestBed.createComponent(SchedulerComponent);
    places = spyOn(TestBed.inject(AnnouncementService), 'announcePlace').and.callThrough();
    TestBed.inject(NotificationService).configure({ displayMode: 'inline' });
    [updates, drops, resizes] = [[], [], []];
    fixture.componentInstance.eventUpdate.subscribe(e => updates.push(e));
    fixture.componentInstance.eventDrop.subscribe(e => drops.push(e));
    fixture.componentInstance.eventResize.subscribe(e => resizes.push(e));
    fixture.componentRef.setInput('events', [shown]);
    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('currentDate', shown.start);
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('height', 500);
    fixture.detectChanges();
    await settle();
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
  }

  function press(...keys: (KeyboardEventInit | string)[]): void {
    for (const key of keys) {
      const init = typeof key === 'string' ? { key } : key;
      (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
      fixture.detectChanges();
    }
  }

  function grab(): void {
    event().focus();
    press('m');
  }

  afterEach(() => {
    TestBed.inject(NotificationService).clearAll();
    TestBed.inject(SchedulerService).setView('month');
    TestBed.inject(EventService).setEvents([]);
  });

  describe('Shared scenarios', () => {
    for (const s of moveScenarios) {
      it(s.name, async () => {
        const moved = { ...visit, start: new Date(s.event.start), end: new Date(s.event.end), allDay: s.event.allDay };
        await show(moved, s.view, { firstDayOfWeek: s.weekStart });
        grab();
        press(...s.keys);
        await settle();
        expect(updates).toEqual(s.expected ? [{ ...moved, start: new Date(s.expected.start), end: new Date(s.expected.end) }] : []);
        // The focus stays on the event, wherever it is now.
        expect(document.activeElement).toBe(event());
        expect(ghost()).toBeNull();
      });
    }
  });

  it('shows the new place and reads it out, and the old place stays visible', async () => {
    await show(visit);
    grab();
    expect(lastPlace()).toContain('Moving "Site visit". Use the arrow keys');
    press('ArrowRight', 'ArrowDown');
    expect(lastPlace()).toBe('Thursday, February 19, 2026, 09:15 to 11:15');
    expect(ghost().textContent?.trim()).toBe('09:15 - 11:15');
    expect(ghost().closest<HTMLElement>('[data-slot]')!.dataset['slot']).toBe('2026-02-19-18');
    expect(event().closest<HTMLElement>('[data-slot]')!.dataset['slot']).toBe('2026-02-18-18');
    expect(event().classList).toContain('is-moving');
    press(...Array<string>(40).fill('ArrowDown'));
    const body = find('.timeline-body').getBoundingClientRect();
    expect(ghost().getBoundingClientRect().bottom).toBeLessThanOrEqual(body.bottom + 1);
    press('Escape');
    expect(lastPlace()).toBe('Stopped. "Site visit" has not changed');
  });

  it('shows the new days of a long event, and of any event in the month', async () => {
    await show({ ...visit, start: new Date(2026, 1, 17), end: new Date(2026, 1, 18, 23, 59, 59), allDay: true });
    grab();
    press('ArrowRight');
    expect(ghost().closest('.long-events-bars')).not.toBeNull();
    expect(ghost().style.gridColumn).toBe('4 / span 2');
    press('Escape');
    fixture.componentInstance.changeView('month');
    await settle();
    grab();
    press('ArrowDown');
    expect(Array.from(fixture.nativeElement.querySelectorAll('.move-target') as NodeListOf<HTMLElement>, day => day.dataset['date'])).toEqual(['2026-02-24', '2026-02-25']);
  });

  it('tells the app where it was, and can be undone', async () => {
    await show(visit);
    grab();
    press('ArrowDown', 'Enter');
    await settle();
    expect(drops).toEqual([{ event: later, previous: visit }]);
    expect(find('.inline-notice').textContent).toContain('"Site visit" is now Wednesday, February 18, 2026, 09:15 to 11:15');
    const undo = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('.inline-notice button')).find(b => b.textContent?.trim() === 'Undo')!;
    undo.focus();
    undo.click();
    await settle();
    expect(updates).toEqual([later, visit]);
    expect(find('.inline-notice').textContent).toContain('"Site visit" is back at');
    expect(fixture.nativeElement.querySelectorAll('.inline-notice button').length).toBe(1);
    expect(document.activeElement).toBe(event());
    grab();
    press({ key: 'ArrowUp', shiftKey: true }, 'Enter');
    expect(resizes.length).toBe(1);
    expect(drops.length).toBe(2);
  });

  it('refuses a place that the app does not allow, also in the dialog', async () => {
    await show(visit);
    fixture.componentRef.setInput('allowChange', (_: SchedulerEvent, { start }: { start: Date }) => (start.getDay() === 4 ? 'This is a day off.' : true));
    grab();
    press('ArrowRight');
    expect(ghost().textContent?.trim()).toBe('This is a day off.');
    expect(lastPlace()).toBe('Thursday, February 19, 2026, 09:00 to 11:00. This is a day off.');
    press('Enter');
    expect(find('.inline-notice').textContent).toContain('"Site visit" stays where it was. This is a day off.');
    event().click();
    await settle();
    const dialog: EventDialogComponent = fixture.debugElement.query(By.directive(EventDialogComponent)).componentInstance;
    dialog.eventData!.start = new Date(2026, 1, 19, 9);
    dialog.eventData!.end = new Date(2026, 1, 19, 11);
    dialog.onSave();
    expect(dialog.validationErrors).toEqual(['This is a day off.']);
    expect(updates).toEqual([]);
  });

  it('does not move a locked event, which opens to read', async () => {
    await show({ ...visit, editable: false, description: 'Bring the plans' });
    grab();
    press('ArrowDown', 'Enter');
    await settle();
    expect(updates).toEqual([]);
    expect(event().getAttribute('aria-keyshortcuts')).toBeNull();
    const dialog = find('dialog[open]');
    expect(dialog.textContent).toContain('This event is locked.');
    expect(dialog.textContent).toContain('Bring the plans');
    expect(dialog.querySelector('input')).toBeNull();
    expect(dialog.textContent).not.toContain('Save');
  });

  it('stops when the user goes on to something else', async () => {
    await show(visit);
    grab();
    press('ArrowDown');
    find('.today-button').focus();
    fixture.detectChanges();
    expect(ghost()).toBeNull();
    expect(updates).toEqual([]);
  });

  for (const [name, view, options, editable] of [
    ['when dragging is switched off', 'week', { dragging: false }, true],
    ['when the scheduler is not editable', 'week', {}, false],
    ['in the list', 'list', {}, true],
  ] as [string, ViewType, Partial<SchedulerOptions>, boolean][]) {
    it(`moves nothing ${name}`, async () => {
      await show(visit, view, options);
      fixture.componentRef.setInput('editable', editable);
      fixture.detectChanges();
      grab();
      press('ArrowDown');
      expect(fixture.componentInstance.moving).toBeNull();
    });
  }

  it('uses the step of the app', async () => {
    await show(visit, 'week', { dragStep: 60 });
    grab();
    press('ArrowDown', 'Enter');
    expect(updates[0].start).toEqual(new Date(2026, 1, 18, 10));
  });
});

describe('AnnouncementService places', () => {
  it('reads only the newest place when keys come quickly', async () => {
    const service = TestBed.inject(AnnouncementService);
    const read = spyOn(service as unknown as { makeImmediateAnnouncement: (message: string) => void }, 'makeImmediateAnnouncement');
    for (const place of ['one', 'two', 'three', 'four']) {
      service.announcePlace(place);
    }
    await new Promise(resolve => setTimeout(resolve, 700));
    expect(read.calls.allArgs().map(([message]) => message)).toEqual(['one', 'four']);
  });
});
