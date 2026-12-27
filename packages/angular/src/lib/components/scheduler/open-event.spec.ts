import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SchedulerEvent } from '../../models/event.model';
import { EventService } from '../../services/event.service';
import { SchedulerComponent } from './scheduler.component';

/** One click or Enter opens an event, and focus is never lost when the dialog closes. */
describe('SchedulerComponent opening events', () => {
  let fixture: ComponentFixture<SchedulerComponent>;
  let component: SchedulerComponent;
  let clicked: string[];

  const visit: SchedulerEvent = { id: 'visit', title: 'Site visit', start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11) };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SchedulerComponent] }).compileComponents();
    fixture = TestBed.createComponent(SchedulerComponent);
    component = fixture.componentInstance;
    clicked = [];
    component.eventClick.subscribe(event => clicked.push(event.id));
    fixture.detectChanges();
    TestBed.inject(EventService).setEvents([visit]);
    component.goToDate(visit.start);
    fixture.detectChanges();
  });

  function eventElement(): HTMLElement | null {
    return fixture.nativeElement.querySelector('.scheduler-content [data-event-id="visit"]');
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
  }

  for (const view of ['month', 'week', 'day', 'list'] as const) {
    it(`opens with one click in the ${view} view, and tells the app once`, () => {
      component.changeView(view);
      fixture.detectChanges();
      eventElement()!.click();
      expect(component.showEventDialog).toBeTrue();
      expect(component.isEditMode).toBeTrue();
      expect(component.selectedEvent?.id).toBe('visit');
      expect(clicked).toEqual(['visit']);
    });
  }

  it('only tells the app when the scheduler is not editable', () => {
    component.updateConfiguration({ editable: false });
    fixture.detectChanges();
    eventElement()!.click();
    expect(component.showEventDialog).toBeFalse();
    expect(clicked).toEqual(['visit']);
  });

  it('gives focus back to the event when the dialog closes', async () => {
    eventElement()!.focus();
    eventElement()!.click();
    await settle();
    component.closeEventDialog();
    await settle();
    expect(document.activeElement).toBe(eventElement());
  });

  it('moves focus to the day when the event is deleted', async () => {
    eventElement()!.focus();
    eventElement()!.click();
    await settle();
    component.onEventDeleteConfirm('visit');
    await settle();
    expect(eventElement()).toBeNull();
    expect((document.activeElement as HTMLElement).dataset['date']).toBe('2026-02-18');
  });

  it('follows the event when it moves to another day', async () => {
    eventElement()!.focus();
    eventElement()!.click();
    await settle();
    component.onEventSave({ ...visit, start: new Date(2026, 1, 20, 10), end: new Date(2026, 1, 20, 11) });
    await settle();
    expect(document.activeElement).toBe(eventElement());
    expect(eventElement()!.closest<HTMLElement>('.day-cell')!.dataset['date']).toBe('2026-02-20');
  });
});
