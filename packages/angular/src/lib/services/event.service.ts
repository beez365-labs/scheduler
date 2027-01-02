import { Injectable, Optional } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { applySeriesChange } from '@beez365/scheduler-core';
import { SchedulerEvent, SeriesChange } from '../models/event.model';
import { NotificationService } from './notification.service';
import { SuccessType } from '../models/notification.model';

@Injectable({
  providedIn: 'root'
})
export class EventService {
  private eventsSubject = new BehaviorSubject<SchedulerEvent[]>([]);
  public events$ = this.eventsSubject.asObservable();

  private selectedEventSubject = new BehaviorSubject<SchedulerEvent | null>(null);
  public selectedEvent$ = this.selectedEventSubject.asObservable();

  constructor(@Optional() private notificationService?: NotificationService) {}

  // Event CRUD operations
  addEvent(event: SchedulerEvent): void {
    const currentEvents = this.eventsSubject.value;
    this.eventsSubject.next([...currentEvents, event]);
    
    // Show success notification
    if (this.notificationService) {
      this.notificationService.showSuccessForOperation(
        SuccessType.EVENT_CREATED,
        { 
          action: 'addEvent', 
          component: 'EventService', 
          eventId: event.title || event.id,
          data: { eventId: event.id }
        }
      );
    }
  }

  /** Changes an event. `notify: false` leaves the message to the caller. */
  updateEvent(updatedEvent: SchedulerEvent, notify = true): void {
    const currentEvents = this.eventsSubject.value;
    const index = currentEvents.findIndex(event => event.id === updatedEvent.id);
    if (index !== -1) {
      currentEvents[index] = updatedEvent;
      this.eventsSubject.next([...currentEvents]);
      
      // Show success notification
      if (notify && this.notificationService) {
        this.notificationService.showSuccessForOperation(
          SuccessType.EVENT_UPDATED,
          { 
            action: 'updateEvent', 
            component: 'EventService', 
            eventId: updatedEvent.title || updatedEvent.id,
            data: { eventId: updatedEvent.id }
          }
        );
      }
    }
  }

  deleteEvent(eventId: string): void {
    const currentEvents = this.eventsSubject.value;
    const eventToDelete = currentEvents.find(event => event.id === eventId);
    const filteredEvents = currentEvents.filter(event => event.id !== eventId);
    this.eventsSubject.next(filteredEvents);
    
    // Show success notification
    if (this.notificationService && eventToDelete) {
      this.notificationService.showSuccessForOperation(
        SuccessType.EVENT_DELETED,
        { 
          action: 'deleteEvent', 
          component: 'EventService', 
          eventId: eventToDelete.title || eventToDelete.id,
          data: { eventId: eventToDelete.id }
        }
      );
    }
  }

  /** Changes, adds and deletes the events of a series in one step. With a title, there is one message. */
  applySeriesChange(change: SeriesChange, title?: string): void {
    this.eventsSubject.next(applySeriesChange(this.eventsSubject.value, change));
    if (!title) {
      return;
    }
    this.notificationService?.showSuccessForOperation(
      change.action === 'delete' ? SuccessType.EVENT_DELETED : SuccessType.EVENT_UPDATED,
      { action: 'applySeriesChange', component: 'EventService', eventId: title, data: { eventId: change.seriesId } }
    );
  }

  getEventById(id: string): SchedulerEvent | undefined {
    return this.eventsSubject.value.find(event => event.id === id);
  }

  setEvents(events: SchedulerEvent[]): void {
    const previousCount = this.eventsSubject.value.length;
    this.eventsSubject.next(events);
    
    // Show import notification if events were added
    if (this.notificationService && events.length > previousCount) {
      this.notificationService.showSuccessForOperation(
        SuccessType.EVENTS_IMPORTED,
        { 
          action: 'setEvents', 
          component: 'EventService',
          data: { count: events.length - previousCount }
        }
      );
    }
  }

  clearEvents(): void {
    const previousCount = this.eventsSubject.value.length;
    this.eventsSubject.next([]);
    
    // Show info notification for clearing events
    if (this.notificationService && previousCount > 0) {
      this.notificationService.showInfo(
        'All Events Cleared',
        `${previousCount} events have been removed from the calendar`,
        { 
          action: 'clearEvents', 
          component: 'EventService',
          data: { clearedCount: previousCount }
        }
      );
    }
  }

  // Event selection
  selectEvent(event: SchedulerEvent | null): void {
    this.selectedEventSubject.next(event);
  }

  // Utility methods
  getEventsForDateRange(startDate: Date, endDate: Date): SchedulerEvent[] {
    return this.eventsSubject.value.filter(event => {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      return eventStart <= endDate && eventEnd >= startDate;
    });
  }

  generateEventId(): string {
    return 'event-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }
}
