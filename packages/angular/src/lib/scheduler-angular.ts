import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Components
import { SchedulerComponent } from './components/scheduler/scheduler.component';
import { CalendarViewComponent } from './components/calendar-view/calendar-view.component';
import { TimelineViewComponent } from './components/timeline-view/timeline-view.component';
import { EventDialogComponent } from './components/event-dialog/event-dialog.component';
import { ErrorDisplayComponent } from './components/error-display/error-display.component';

// Services
import { EventService } from './services/event.service';
import { SchedulerService } from './services/scheduler.service';
import { ErrorHandlerService } from './services/error-handler.service';
import { NotificationService } from './services/notification.service';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    SchedulerComponent,
    CalendarViewComponent,
    TimelineViewComponent,
    EventDialogComponent,
    ErrorDisplayComponent
  ],
  exports: [
    SchedulerComponent,
    CalendarViewComponent,
    TimelineViewComponent,
    EventDialogComponent,
    ErrorDisplayComponent
  ],
  providers: [
    EventService,
    SchedulerService,
    ErrorHandlerService,
    NotificationService
  ]
})
export class BeezSchedulerModule { }

// Export everything for standalone usage
export * from './components/scheduler/scheduler.component';
export * from './components/calendar-view/calendar-view.component';
export * from './components/timeline-view/timeline-view.component';
export * from './components/event-dialog/event-dialog.component';
export * from './components/error-display/error-display.component';
export * from './services/event.service';
export * from './services/scheduler.service';
export * from './services/error-handler.service';
export * from './services/notification.service';
export * from './models/event.model';
export * from './models/scheduler-config.model';
export * from './models/error.model';
export * from './models/notification.model';
