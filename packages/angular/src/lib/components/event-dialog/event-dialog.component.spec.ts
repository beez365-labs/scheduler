import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SchedulerEvent } from '../../models/event.model';
import { EventDialogComponent } from './event-dialog.component';

const visit: SchedulerEvent = {
  id: 'visit', title: 'Site visit', start: new Date(2026, 1, 18, 10), end: new Date(2026, 1, 18, 11),
};

/** Dates and times are saved as they were typed. */
describe('Times in the event dialog', () => {
  let fixture: ComponentFixture<EventDialogComponent>;
  let saved: SchedulerEvent[];

  const input = (id: string) => document.querySelector<HTMLInputElement>(`#${id}`)!;

  function type(id: string, value: string): void {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
    input(id).dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(EventDialogComponent);
    saved = [];
    fixture.componentInstance.save.subscribe(event => saved.push(event));
    fixture.componentRef.setInput('event', visit);
    fixture.componentRef.setInput('isEditMode', true);
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('keeps a typed time', async () => {
    type('startTime', '10:10');
    type('endTime', '23:50');
    await fixture.whenStable();
    expect([input('startTime').value, input('endTime').value]).toEqual(['10:10', '23:50']);
    expect(input('startTime').validity.valid).toBeTrue();
    fixture.componentInstance.onSave();
    expect(saved).toEqual([{ ...visit, start: new Date(2026, 1, 18, 10, 10), end: new Date(2026, 1, 18, 23, 50) }]);
  });

  it('does not save without a time, and saves when it is typed again', () => {
    type('startTime', '');
    fixture.componentInstance.onSave();
    expect(saved).toEqual([]);
    expect(fixture.componentInstance.validationErrors).toEqual(['Start date is required']);
    type('startTime', '09:05');
    fixture.componentInstance.onSave();
    expect(saved[0].start).toEqual(new Date(2026, 1, 18, 9, 5));
  });

  it('can become a whole day while a time is empty', () => {
    type('endTime', '');
    fixture.componentInstance.setEventType(true);
    fixture.componentInstance.onSave();
    expect(saved[0]).toEqual({ ...visit, allDay: true, start: new Date(2026, 1, 18), end: new Date(2026, 1, 18, 23, 59, 59) });
  });
});
