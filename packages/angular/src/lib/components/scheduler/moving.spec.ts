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

describe('SchedulerComponent moving events', () => {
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

  describe('with the mouse', () => {
    const column = () => find('[data-slot$="-0"]').getBoundingClientRect().width;

    /** The mouse, in pixels from a place on the event. One day is a column, and an hour 120 pixels. */
    function hand(part?: string) {
      event().scrollIntoView({ behavior: 'instant' });
      const taken = part ? event().querySelector<HTMLElement>(part)! : event();
      const box = taken.getBoundingClientRect();
      return handFrom(taken, { x: box.left + box.width / 2, y: part ? box.top + 4 : Math.max(box.top, find('.timeline-body').getBoundingClientRect().top) + 60 });
    }

    /** The mouse, pressed on an element at a point. Its moves are counted from there. */
    function handFrom(taken: HTMLElement, start: { x: number; y: number }) {
      const send = (type: string, x: number, y: number, init: PointerEventInit = {}) => {
        const target = type === 'pointerdown' ? taken : document.elementFromPoint(start.x + x, start.y + y) ?? document.body;
        target.dispatchEvent(new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1,
          clientX: start.x + x, clientY: start.y + y, ...init,
        }));
        fixture.detectChanges();
      };
      return {
        down: (init?: PointerEventInit) => send('pointerdown', 0, 0, init),
        move: (x: number, y: number, init?: PointerEventInit) => send('pointermove', x, y, init),
        up: async (x: number, y: number) => {
          send('pointerup', x, y);
          (document.elementFromPoint(start.x + x, start.y + y) as HTMLElement | null)?.click();
          await settle();
        },
      };
    }

    it('carries an event to another day and time, and opens and chooses nothing', async () => {
      await show(visit);
      const selected = jasmine.createSpy('dateSelect');
      fixture.componentInstance.dateSelect.subscribe(selected);
      const mouse = hand();
      mouse.down();
      mouse.move(column(), 70);
      expect(ghost().textContent?.trim()).toBe('09:30 - 11:30');
      expect(updates).toEqual([]);
      await mouse.up(column(), 70);
      const moved = { ...visit, start: new Date(2026, 1, 19, 9, 30), end: new Date(2026, 1, 19, 11, 30) };
      expect(updates).toEqual([moved]);
      expect(drops).toEqual([{ event: moved, previous: visit }]);
      expect(find('.inline-notice').textContent).toContain('Undo');
      expect(ghost()).toBeNull();
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
      expect(selected).not.toHaveBeenCalled();
    });

    it('still opens an event with a click that moves a little', async () => {
      await show(visit);
      const mouse = hand();
      mouse.down();
      mouse.move(2, 3);
      expect(ghost()).toBeNull();
      await mouse.up(2, 3);
      expect(fixture.componentInstance.showEventDialog).toBeTrue();
      expect(updates).toEqual([]);
    });

    it('stops with Escape, and releasing the mouse then does nothing', async () => {
      await show(visit);
      event().focus();
      const mouse = hand();
      mouse.down();
      mouse.move(column(), 0);
      press('ArrowDown');
      expect(ghost().textContent?.trim()).toBe('09:00 - 11:00');
      press('Escape');
      expect(ghost()).toBeNull();
      mouse.move(column(), 60);
      expect(ghost()).toBeNull();
      await mouse.up(0, 0);
      expect(updates).toEqual([]);
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
    });

    it('stops when the mouse was released outside the page', async () => {
      await show(visit);
      const mouse = hand();
      mouse.down();
      mouse.move(column(), 0);
      mouse.move(column(), 40, { buttons: 0 });
      expect(ghost()).toBeNull();
      expect(updates).toEqual([]);
    });

    it('scrolls near the edge of the hours', async () => {
      await show(visit);
      const mouse = hand();
      const body = find('.timeline-body');
      mouse.down();
      const before = body.scrollTop;
      mouse.move(0, body.getBoundingClientRect().bottom - event().getBoundingClientRect().top - 60);
      await new Promise(resolve => setTimeout(resolve, 600));
      fixture.detectChanges();
      expect(body.scrollTop).toBeGreaterThan(before + 100);
      await mouse.up(0, 0);
    });

    it('makes an event longer or shorter by its lower edge', async () => {
      await show(visit);
      const mouse = hand('.resize-handle');
      mouse.down();
      mouse.move(column(), -60);
      // The day stays, also when the mouse goes to the side.
      expect(ghost().textContent?.trim()).toBe('09:00 - 10:30');
      await mouse.up(column(), -60);
      const shorter = { ...visit, end: new Date(2026, 1, 18, 10, 30) };
      expect(updates).toEqual([shorter]);
      expect(resizes).toEqual([{ event: shorter, previous: visit }]);
      expect(drops).toEqual([]);
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
    });

    const conference = { ...visit, start: new Date(2026, 1, 17), end: new Date(2026, 1, 18, 23, 59, 59), allDay: true };

    it('carries an event to another day and week of the month, and keeps its time', async () => {
      await show(visit, 'month');
      const [from, to] = ['2026-02-18', '2026-02-26'].map(day => find(`[data-date="${day}"]`));
      const mouse = hand('.event-title');
      const x = to.getBoundingClientRect().left - from.getBoundingClientRect().left;
      const y = to.getBoundingClientRect().top - from.getBoundingClientRect().top;
      mouse.down();
      mouse.move(x, y);
      expect(find('.move-target').dataset['date']).toBe('2026-02-26');
      await mouse.up(x, y);
      expect(updates).toEqual([{ ...visit, start: new Date(2026, 1, 26, 9), end: new Date(2026, 1, 26, 11) }]);
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
    });

    it('carries a long event to other days', async () => {
      await show(conference);
      const { right, top } = event().getBoundingClientRect();
      const mouse = hand('.resize-handle');
      const wide = column();
      // Not the edge, but the bar next to it.
      event().dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: right - 20, clientY: top + 4,
      }));
      mouse.move(wide, 200);
      expect(ghost().style.gridColumn).toBe('4 / span 2');
      await mouse.up(wide, 0);
      expect(updates).toEqual([{ ...conference, start: new Date(2026, 1, 18), end: new Date(2026, 1, 19, 23, 59, 59) }]);
    });

    it('changes the last day of a long event by its right edge', async () => {
      await show(conference);
      const mouse = hand('.resize-handle');
      const wide = column();
      mouse.down();
      mouse.move(2 * wide, 0);
      expect(ghost().style.gridColumn).toBe('3 / span 4');
      await mouse.up(2 * wide, 0);
      expect(resizes).toEqual([{ event: { ...conference, end: new Date(2026, 1, 20, 23, 59, 59) }, previous: conference }]);
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
    });

    it('has the edge only where the event ends, and only when it can change', async () => {
      await show({ ...visit, start: new Date(2026, 1, 17, 22), end: new Date(2026, 1, 18, 6) });
      const edges = () => Array.from(fixture.nativeElement.querySelectorAll('.resize-handle') as NodeListOf<HTMLElement>, edge => edge.closest<HTMLElement>('[data-slot]')!.dataset['slot']);
      expect(edges()).toEqual(['2026-02-18-0']);
      fixture.componentRef.setInput('editable', false);
      fixture.detectChanges();
      expect(edges()).toEqual([]);
    });

    /** The mouse on an empty time or day. */
    function empty(selector: string) {
      find(selector).scrollIntoView({ behavior: 'instant', block: 'center' });
      // A real press gives focus too.
      find(selector).focus({ preventScroll: true });
      const box = find(selector).getBoundingClientRect();
      return handFrom(find(selector), { x: box.left + box.width / 2, y: box.top + 5 });
    }
    const draft = () => fixture.componentInstance.selectedEvent!;

    for (const [name, slots, start, end] of [
      ['down', 1.25, new Date(2026, 1, 19, 13), new Date(2026, 1, 19, 13, 45)],
      ['up', -1.25, new Date(2026, 1, 19, 12, 15), new Date(2026, 1, 19, 13, 15)],
    ] as [string, number, Date, Date][]) {
      it(`draws a new event over empty times, ${name}`, async () => {
        await show(visit);
        const [created, selected] = [jasmine.createSpy('eventCreate'), jasmine.createSpy('dateSelect')];
        fixture.componentInstance.eventCreate.subscribe(created);
        fixture.componentInstance.dateSelect.subscribe(selected);
        const mouse = empty('[data-slot="2026-02-19-26"]');
        const y = slots * find('[data-slot="2026-02-19-26"]').getBoundingClientRect().height;
        mouse.down();
        mouse.move(0, y);
        // The day stays, also when the mouse goes to the side.
        mouse.move(column(), y);
        expect(ghost().closest<HTMLElement>('[data-slot]')!.dataset['slot']).toContain('2026-02-19');
        expect(fixture.componentInstance.showEventDialog).toBeFalse();
        await mouse.up(0, y);
        expect(ghost()).toBeNull();
        expect(fixture.componentInstance.showEventDialog).toBeTrue();
        expect(fixture.componentInstance.isEditMode).toBeFalse();
        expect(draft()).toEqual(jasmine.objectContaining({ title: '', start, end, allDay: false }));
        // Nothing is saved until Save.
        expect(created).not.toHaveBeenCalled();
        expect(selected).not.toHaveBeenCalled();
      });
    }

    it('draws a whole-day event over the days of the month', async () => {
      await show(visit, 'month');
      const mouse = empty('[data-date="2026-02-12"]');
      const x = find('[data-date="2026-02-10"]').getBoundingClientRect().left - find('[data-date="2026-02-12"]').getBoundingClientRect().left;
      mouse.down();
      mouse.move(20, 0);
      expect(find('.move-target')).toBeNull();
      mouse.move(x, 0);
      expect(fixture.nativeElement.querySelectorAll('.move-target').length).toBe(3);
      await mouse.up(x, 0);
      expect(draft()).toEqual(jasmine.objectContaining({ start: new Date(2026, 1, 10), end: new Date(2026, 1, 12, 23, 59, 59), allDay: true }));
      expect((document.querySelector('#allDayStartDate') as HTMLInputElement).value).toBe('2026-02-10');
      expect((document.querySelector('#allDayEndDate') as HTMLInputElement).value).toBe('2026-02-12');
    });

    it('lets people use the dialog at once after drawing', async () => {
      await show(visit);
      const mouse = empty('[data-slot="2026-02-19-26"]');
      mouse.down();
      mouse.move(0, 60);
      await mouse.up(0, 60);
      (Array.from(document.querySelectorAll('app-event-dialog button, dialog button, .cdk-overlay-container button')) as HTMLElement[])
        .find(button => button.textContent?.trim() === 'Cancel')!.click();
      await settle();
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
    });

    it('still chooses the time with a click that moves a little', async () => {
      await show(visit);
      const selected = jasmine.createSpy('dateSelect');
      fixture.componentInstance.dateSelect.subscribe(selected);
      const mouse = empty('[data-slot="2026-02-19-26"]');
      mouse.down();
      mouse.move(4, 6);
      await mouse.up(4, 6);
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
      expect(selected).toHaveBeenCalledTimes(1);
    });

    it('stops drawing with Escape, and releasing the mouse then opens nothing', async () => {
      await show(visit);
      const mouse = empty('[data-slot="2026-02-19-26"]');
      mouse.down();
      mouse.move(0, 60);
      press('Escape');
      expect(ghost()).toBeNull();
      await mouse.up(0, 60);
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
    });

    it('says why a new event is not allowed, and opens no dialog', async () => {
      await show(visit);
      fixture.componentRef.setInput('allowChange', (change: EventMove['event']) => (change.start.getHours() >= 12 ? 'The afternoon is closed.' : true));
      const mouse = empty('[data-slot="2026-02-19-26"]');
      mouse.down();
      mouse.move(0, 60);
      expect(ghost().textContent?.trim()).toBe('The afternoon is closed.');
      await mouse.up(0, 60);
      expect(find('.inline-notice').textContent).toContain('The afternoon is closed.');
      expect(fixture.componentInstance.showEventDialog).toBeFalse();
    });

    it('draws nothing in a scheduler to read', async () => {
      await show(visit);
      fixture.componentRef.setInput('editable', false);
      fixture.detectChanges();
      const mouse = empty('[data-slot="2026-02-19-26"]');
      mouse.down();
      mouse.move(0, 60);
      expect(ghost()).toBeNull();
    });

    for (const [name, init, options] of [
      ['a finger', { pointerType: 'touch' }, {}],
      ['dragging switched off', {}, { dragging: false }],
    ] as [string, PointerEventInit, Partial<SchedulerOptions>][]) {
      it(`draws nothing with ${name}`, async () => {
        await show(visit, 'week', options);
        const mouse = empty('[data-slot="2026-02-19-26"]');
        mouse.down(init);
        mouse.move(0, 60, init);
        expect(ghost()).toBeNull();
      });
    }

    for (const [name, init, shown] of [
      ['a finger', { pointerType: 'touch' }, visit],
      ['the right button', { button: 2, buttons: 2 }, visit],
      ['a locked event', {}, { ...visit, editable: false }],
    ] as [string, PointerEventInit, SchedulerEvent][]) {
      it(`moves nothing with ${name}`, async () => {
        await show(shown);
        const mouse = hand();
        mouse.down(init);
        mouse.move(column(), 60, init);
        expect(ghost()).toBeNull();
      });
    }
  });

  it('goes back when saving failed and the app gives its unchanged list again', async () => {
    await show(visit);
    grab();
    press('ArrowRight', 'Enter');
    await settle();
    expect(event().closest<HTMLElement>('[data-slot]')!.dataset['slot']).toContain('2026-02-19');
    fixture.componentRef.setInput('events', [visit]);
    await settle();
    expect(event().closest<HTMLElement>('[data-slot]')!.dataset['slot']).toContain('2026-02-18');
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
