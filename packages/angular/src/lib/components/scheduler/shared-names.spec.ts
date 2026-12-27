import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { dateKey } from '@beez365/scheduler-core';
import { SchedulerOptions, ViewType } from '../../models/scheduler-config.model';
import { EventService } from '../../services/event.service';
import { SchedulerComponent } from './scheduler.component';

/** An app that keeps the view and the date itself, with the names shared with React (decision 29). */
@Component({
  imports: [SchedulerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<beez-scheduler [view]="view()" [currentDate]="date()" [options]="options()"
    [editable]="editable()" [selectable]="selectable()"
    (viewChange)="views.push($event); view.set($event)"
    (dateChange)="dates.push($event); date.set($event)"
    (dateSelect)="selections.push($event)" />`,
})
class HostComponent {
  view = signal<ViewType>('week');
  date = signal(new Date(2026, 1, 18));
  options = signal<Partial<SchedulerOptions>>({ defaultEventDuration: 60 });
  editable = signal(true);
  selectable = signal(true);
  views: ViewType[] = [];
  dates: Date[] = [];
  selections: { start: Date; end: Date }[] = [];
}

describe('SchedulerComponent shared names', () => {
  let fixture: ComponentFixture<HostComponent>;
  let app: HostComponent;
  let scheduler: SchedulerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    app = fixture.componentInstance;
    fixture.detectChanges();
    scheduler = fixture.debugElement.children[0].componentInstance;
  });

  function find(selector: string): HTMLElement {
    return fixture.nativeElement.querySelector(selector);
  }

  function button(name: string): HTMLElement {
    return Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.scheduler-toolbar button'))
      .find(b => b.textContent?.trim() === name)!;
  }

  it('starts with the view and date of the app, and does not report them back', () => {
    expect(scheduler.currentView).toBe('week');
    expect(find('[data-slot="2026-02-18-0"]')).not.toBeNull();
    expect(app.views).toEqual([]);
    expect(app.dates).toEqual([]);
  });

  it('follows the app when it changes the view and date', () => {
    app.view.set('month');
    app.date.set(new Date(2026, 4, 5));
    fixture.detectChanges();
    expect(find('.day-cell[data-date="2026-05-05"]')).not.toBeNull();
    expect(app.views).toEqual([]);
    expect(app.dates).toEqual([]);
  });

  it('tells the app when the user changes the view and date, also back to the first ones', () => {
    button('Month').click();
    fixture.detectChanges();
    button('Week').click();
    fixture.detectChanges();
    expect(app.views).toEqual(['month', 'week']);
    scheduler.goToNext();
    fixture.detectChanges();
    scheduler.goToPrev();
    fixture.detectChanges();
    expect(app.dates.map(dateKey)).toEqual(['2026-02-25', '2026-02-18']);
  });

  it('sends the chosen time once, with the default length, and opens nothing', () => {
    const slot = find('[data-slot="2026-02-18-20"]');
    slot.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    slot.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
    fixture.detectChanges();
    expect(app.selections).toEqual([{ start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11) }]);
    expect(scheduler.showEventDialog).toBeFalse();
  });

  it('sends the chosen time and day with Space', () => {
    find('[data-slot="2026-02-18-20"]').focus();
    fixture.detectChanges();
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    app.view.set('month');
    fixture.detectChanges();
    find('.day-cell[data-date="2026-02-20"]').focus();
    fixture.detectChanges();
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(app.selections).toEqual([
      { start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11) },
      { start: new Date(2026, 1, 20), end: new Date(2026, 1, 21) },
    ]);
  });

  it('sends nothing when selectable is off', () => {
    app.selectable.set(false);
    fixture.detectChanges();
    find('[data-slot="2026-02-18-20"]').click();
    expect(app.selections).toEqual([]);
  });

  it('adds an event with the button, on the time that is chosen', () => {
    find('[data-slot="2026-02-18-20"]').focus();
    fixture.detectChanges();
    button('Add event').click();
    expect(scheduler.showEventDialog).toBeTrue();
    expect(scheduler.isEditMode).toBeFalse();
    expect(scheduler.selectedEvent?.start).toEqual(new Date(2026, 1, 18, 10));
    expect(scheduler.selectedEvent?.end).toEqual(new Date(2026, 1, 18, 11));
  });

  it('adds an event with the button, on the day that is chosen', () => {
    app.view.set('month');
    fixture.detectChanges();
    find('.day-cell[data-date="2026-02-20"]').click();
    button('Add event').click();
    expect(dateKey(scheduler.selectedEvent!.start)).toBe('2026-02-20');
  });

  it('has no button when it is not editable', () => {
    app.editable.set(false);
    fixture.detectChanges();
    expect(button('Add event')).toBeUndefined();
  });

  it('lists events by time', () => {
    const at = (id: string, day: number) => ({ id, title: id, start: new Date(2026, 1, day, 9), end: new Date(2026, 1, day, 10) });
    TestBed.inject(EventService).setEvents([at('late', 20), at('early', 16)]);
    app.view.set('list');
    fixture.detectChanges();
    const ids = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.event-list [data-event-id]')).map(e => e.dataset['eventId']);
    expect(ids).toEqual(['early', 'late']);
  });
});

describe('SchedulerComponent older config input', () => {
  let fixture: ComponentFixture<SchedulerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SchedulerComponent] }).compileComponents();
    fixture = TestBed.createComponent(SchedulerComponent);
  });

  it('still works, and options win over it', () => {
    fixture.componentRef.setInput('config', { firstDayOfWeek: 1, defaultEventDuration: 15, editable: false });
    fixture.componentRef.setInput('options', { defaultEventDuration: 45 });
    fixture.detectChanges();
    const { firstDayOfWeek, defaultEventDuration, editable } = fixture.componentInstance.schedulerConfig;
    expect({ firstDayOfWeek, defaultEventDuration, editable }).toEqual({ firstDayOfWeek: 1, defaultEventDuration: 45, editable: false });
  });

  it('follows editable when it changes later', () => {
    fixture.detectChanges();
    fixture.componentRef.setInput('editable', false);
    fixture.detectChanges();
    expect(fixture.componentInstance.schedulerConfig.editable).toBeFalse();
  });

  it('reports the first view and date to an app that did not give them, as before', () => {
    const views: string[] = [];
    fixture.componentInstance.viewChange.subscribe(view => views.push(view));
    fixture.detectChanges();
    expect(views).toEqual(['month']);
  });
});
