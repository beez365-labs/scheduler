import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SchedulerComponent } from './scheduler.component';

/** The toolbar's previous and next steps and titles, which come from the core's period functions. */
describe('SchedulerComponent toolbar periods', () => {
  let fixture: ComponentFixture<SchedulerComponent>;
  let component: SchedulerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SchedulerComponent]
    }).compileComponents();
    fixture = TestBed.createComponent(SchedulerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function show(view: SchedulerComponent['currentView'], date: Date, firstDayOfWeek: 0 | 1 = 0): void {
    component.currentView = view;
    component.currentDate = date;
    component.schedulerConfig = { ...component.schedulerConfig, firstDayOfWeek };
  }

  it('goes from 31 January to February, not to March', () => {
    show('month', new Date(2026, 0, 31));
    component.goToNext();
    expect(component.currentDate.getMonth()).toBe(1);
    expect(component.getCurrentViewTitle()).toBe('February 2026');
  });

  it('names the previous and next months on the buttons', () => {
    show('month', new Date(2026, 11, 15));
    expect(component.getPrevButtonLabel()).toBe('November');
    expect(component.getNextButtonLabel()).toBe('January');
  });

  it('titles the list view with the first day of the week, not the current date', () => {
    show('list', new Date(2026, 11, 15));
    expect(component.getCurrentViewTitle()).toBe('Week of December 13, 2026');
  });

  it('follows the first day of the week in the week title', () => {
    show('week', new Date(2026, 11, 15), 1);
    expect(component.getCurrentViewTitle()).toBe('Dec 14 - Dec 20, 2026');
  });
});
