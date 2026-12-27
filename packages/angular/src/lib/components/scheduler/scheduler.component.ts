import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, OnChanges, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, ElementRef, ViewChild, inject } from '@angular/core';

import { Subject, takeUntil } from 'rxjs';

import { FormsModule } from '@angular/forms';

// Models and services
import { SchedulerEvent } from '../../models/event.model';
import { SchedulerConfig, ViewType, DEFAULT_SCHEDULER_CONFIG } from '../../models/scheduler-config.model';
import { SchedulerError, ErrorType } from '../../models/error.model';
import { EventService } from '../../services/event.service';
import { SchedulerService } from '../../services/scheduler.service';
import { ErrorHandlerService } from '../../services/error-handler.service';
import { NotificationService } from '../../services/notification.service';
import { NotificationType, SchedulerNotification } from '../../models/notification.model';

// Child components
import { CalendarViewComponent } from '../calendar-view/calendar-view.component';
import { TimelineViewComponent } from '../timeline-view/timeline-view.component';
import { EventDialogComponent } from '../event-dialog/event-dialog.component';
import { ErrorDisplayComponent } from '../error-display/error-display.component';
import { BeezButtonComponent, BeezIconComponent, BeezTooltipDirective, SchedulerToastsComponent } from '../../ui';
import { installSchedulerTheme } from '../../theme/scheduler-theme';
import { eventKeyAction, eventListLabel, listEventLabel, nextListFocus, periodRange, periodStepLabel, periodTitle, roundToNearestMinutes, stepPeriod } from '@beez365/scheduler-core';

@Component({
  selector: 'beez-scheduler',
  standalone: true,
  imports: [
    FormsModule,
    BeezButtonComponent,
    BeezIconComponent,
    BeezTooltipDirective,
    SchedulerToastsComponent,
    CalendarViewComponent,
    TimelineViewComponent,
    EventDialogComponent,
    ErrorDisplayComponent
],
  templateUrl: './scheduler.component.html',
  styleUrls: ['./scheduler.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SchedulerComponent implements OnInit, OnDestroy, OnChanges {
  /** Adds the theme variables to the page once (decisions 17 and 19). */
  private readonly themeInstalled = installSchedulerTheme();

  /** The view buttons in the toolbar. */
  readonly views: ReadonlyArray<{ id: ViewType; label: string }> = [
    { id: 'month', label: 'Month' },
    { id: 'week', label: 'Week' },
    { id: 'day', label: 'Day' },
    { id: 'list', label: 'List' },
  ];

  @Input() config: Partial<SchedulerConfig> = {};
  @Input() events: SchedulerEvent[] = [];
  @Input() height: string | number = 'auto';
  @Input() editable: boolean = true;
  @Input() selectable: boolean = true;

  /** An event was opened: one click, or Enter or Space. */
  @Output() eventClick = new EventEmitter<SchedulerEvent>();
  @Output() dateSelect = new EventEmitter<{ start: Date; end: Date }>();
  @Output() eventCreate = new EventEmitter<SchedulerEvent>();
  @Output() eventUpdate = new EventEmitter<SchedulerEvent>();
  @Output() eventDelete = new EventEmitter<string>();
  @Output() viewChange = new EventEmitter<ViewType>();
  @Output() dateChange = new EventEmitter<Date>();

  @ViewChild('eventDialog') eventDialog!: EventDialogComponent;

  // Component state
  currentView: ViewType = 'month';
  currentDate: Date = new Date();
  schedulerConfig: SchedulerConfig = DEFAULT_SCHEDULER_CONFIG as SchedulerConfig;
  schedulerEvents: SchedulerEvent[] = [];
  selectedEvent: SchedulerEvent | null = null;
  
  // Dialog state
  showEventDialog = false;
  isEditMode = false;

  /** The event in the Tab order of the list view, when it is still listed (otherwise the first). */
  focusedListEventId: string | null = null;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private focusEventId: string | undefined;
  private focusTimer: ReturnType<typeof setTimeout> | null = null;

  // Error handling state
  currentError: SchedulerError | null = null;
  lastFailedOperation: (() => void) | null = null;
  isInlineDisplayMode = true;

  private destroy$ = new Subject<void>();

  constructor(
    private schedulerService: SchedulerService,
    private eventService: EventService,
    private errorHandler: ErrorHandlerService,
    private cdr: ChangeDetectorRef
  ) {}

  /** The success, info or warning message shown inline, when messages are shown inline. */
  currentNotice: SchedulerNotification | null = null;
  private readonly notificationService = inject(NotificationService);
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;

  dismissNotice(): void {
    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
      this.noticeTimer = null;
    }
    this.currentNotice = null;
    this.cdr.markForCheck();
  }

  private showNotice(notice: SchedulerNotification | null): void {
    this.dismissNotice();
    // Errors have their own inline box; this one is for success, info and warning.
    if (!notice || notice.type === NotificationType.ERROR) {
      return;
    }
    this.currentNotice = notice;
    if (notice.autoDismiss && notice.dismissMs) {
      this.noticeTimer = setTimeout(() => this.dismissNotice(), notice.dismissMs);
    }
    this.cdr.markForCheck();
  }

  ngOnInit(): void {
    this.initializeScheduler();
    this.subscribeToServices();
  }

  ngOnChanges(changes: SimpleChanges): void {
    let needsUpdate = false;

    // Handle events input changes
    if (changes['events'] && changes['events'].currentValue) {
      this.schedulerEvents = [...changes['events'].currentValue];
      this.eventService.setEvents(changes['events'].currentValue);
      needsUpdate = true;
    }

    // Handle config input changes
    if (changes['config'] && changes['config'].currentValue) {
      this.initializeScheduler();
      needsUpdate = true;
    } else if (changes['height'] && !changes['height'].firstChange) {
      // A new height after start-up, for example from an app that fits the scheduler to the window.
      this.schedulerService.updateConfig({ height: this.height });
      needsUpdate = true;
    }

    // Single detectChanges call at the end
    if (needsUpdate) {
      this.cdr.detectChanges();
    }
  }

  /**
   * The height input as a CSS length, or null for 'auto' (then the scheduler fills its host).
   * Week, day and list use it as their height; month uses it as a minimum (scheduler.component.html).
   */
  get contentHeight(): string | null {
    const h = this.schedulerConfig.height;
    if (h === undefined || h === null || h === '' || h === 'auto') return null;
    return typeof h === 'number' ? `${h}px` : h;
  }

  ngOnDestroy(): void {
    if (this.focusTimer) {
      clearTimeout(this.focusTimer);
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeScheduler(): void {
    // Merge input config with default config
    this.schedulerService.updateConfig({
      ...DEFAULT_SCHEDULER_CONFIG,
      ...this.config,
      editable: this.editable,
      selectable: this.selectable,
      height: this.height
    });

    // Set initial events
    this.schedulerEvents = [...this.events];
    
    // Set current date to today if not already set
    if (!this.currentDate) {
      this.currentDate = new Date();
    }

    // Set initial events in service
    if (this.events.length > 0) {
      this.eventService.setEvents(this.events);
    }
  }

  private subscribeToServices(): void {
    // Subscribe to config changes
    this.schedulerService.config$
      .pipe(takeUntil(this.destroy$))
      .subscribe((config: SchedulerConfig) => {
        this.schedulerConfig = config;
        this.cdr.markForCheck(); // Use markForCheck instead of detectChanges
      });

    // Subscribe to view changes
    this.schedulerService.currentView$
      .pipe(takeUntil(this.destroy$))
      .subscribe((view: ViewType) => {
        this.currentView = view;
        this.viewChange.emit(view);
        this.cdr.markForCheck();
      });

    // Subscribe to date changes
    this.schedulerService.currentDate$
      .pipe(takeUntil(this.destroy$))
      .subscribe((date: Date) => {
        this.currentDate = date;
        this.dateChange.emit(date);
        this.cdr.markForCheck();
      });

    // Subscribe to events
    this.eventService.events$
      .pipe(takeUntil(this.destroy$))
      .subscribe((events: SchedulerEvent[]) => {
        this.schedulerEvents = events;
        this.cdr.markForCheck();
      });

    // Subscribe to selected event
    this.eventService.selectedEvent$
      .pipe(takeUntil(this.destroy$))
      .subscribe((event: SchedulerEvent | null) => {
        this.selectedEvent = event;
        this.cdr.markForCheck();
      });

    // Subscribe to errors
    this.errorHandler.error$
      .pipe(takeUntil(this.destroy$))
      .subscribe((error: SchedulerError | null) => {
        this.currentError = error;
        this.cdr.markForCheck();
      });

    // Subscribe to inline success, info and warning messages
    this.notificationService.notification$
      .pipe(takeUntil(this.destroy$))
      .subscribe(notice => this.showNotice(notice));

    // Subscribe to error handler configuration
    this.errorHandler.config$
      .pipe(takeUntil(this.destroy$))
      .subscribe((config) => {
        this.isInlineDisplayMode = config.displayMode !== 'toast';
        this.cdr.markForCheck();
      });
  }

  // Navigation methods
  goToToday(): void {
    this.currentDate = new Date();
    this.schedulerService.goToDate(this.currentDate);
    this.cdr.detectChanges();
  }

  /** Called when keyboard navigation in a view moves past the dates shown. */
  onViewNavigate(date: Date): void {
    this.currentDate = new Date(date);
    this.schedulerService.goToDate(this.currentDate);
    this.cdr.markForCheck();
  }

  goToPrev(): void {
    const newDate = this.getPreviousDate();
    this.currentDate = newDate;
    this.schedulerService.goToDate(newDate);
    this.cdr.detectChanges();
  }

  goToNext(): void {
    const newDate = this.getNextDate();
    this.currentDate = newDate;
    this.schedulerService.goToDate(newDate);
    this.cdr.detectChanges();
  }

  private getPreviousDate(): Date {
    return stepPeriod(this.currentDate, this.currentView, -1);
  }


  private getNextDate(): Date {
    return stepPeriod(this.currentDate, this.currentView, 1);
  }

  /** The first day of the week, from the configuration. */
  private get weekStart() {
    return this.schedulerConfig.firstDayOfWeek || 0;
  }


  getPrevButtonLabel(): string {
    return periodStepLabel(this.currentDate, this.currentView, -1, { weekStart: this.weekStart });
  }


  getNextButtonLabel(): string {
    return periodStepLabel(this.currentDate, this.currentView, 1, { weekStart: this.weekStart });
  }


  onViewChange(view: ViewType): void {
    this.currentView = view;
    this.schedulerService.setView(view);
  }

  onDateSelect(dateInfo: { start: Date; end: Date }): void {
    this.dateSelect.emit(dateInfo);
    if (this.schedulerConfig.selectable) {
      this.openEventDialog(false, dateInfo);
    }
  }

  onTimeSlotClick(slotInfo: { date: Date; time: string }): void {
    const [hours, minutes] = slotInfo.time.split(':').map(Number);
    const startDate = new Date(slotInfo.date);
    startDate.setHours(hours, minutes, 0, 0);
    
    const endDate = new Date(startDate);
    endDate.setMinutes(endDate.getMinutes() + this.schedulerConfig.defaultEventDuration);
    
    this.onDateSelect({ start: startDate, end: endDate });
  }

  onTimeSlotDoubleClick(slotInfo: { date: Date; time: string }): void {
    // Double-click creates a new event
    const [hours, minutes] = slotInfo.time.split(':').map(Number);
    const startDate = new Date(slotInfo.date);
    startDate.setHours(hours, minutes, 0, 0);
    
    // Round start time to nearest 30 minutes and set configurable duration
    const roundedStartDate = this.roundToNearest30Minutes(startDate);
    const endDate = new Date(roundedStartDate);
    endDate.setMinutes(endDate.getMinutes() + this.schedulerConfig.defaultEventDuration);
    
    if (this.schedulerConfig.editable) {
      this.openEventDialog(false, { start: roundedStartDate, end: endDate }, undefined);
    }
  }

  // Event handling methods
  /** One click, or Enter or Space, tells the app and opens the event (if the scheduler is editable). */
  onEventClick(event: SchedulerEvent): void {
    this.eventClick.emit(event);
    this.eventService.selectEvent(event);
    if (this.schedulerConfig.editable) {
      this.openEventDialog(true, null, event);
    }
  }

  onDayDoubleClickCreate(dayInfo: { date: Date; events: SchedulerEvent[] }): void {
    // Double-click on day - create new event
    const now = new Date(); // Get current time
    const startDate = new Date(dayInfo.date);
    
    // Set the date to the clicked date, but time to current time rounded to nearest 30 min
    const roundedTime = this.roundToNearest30Minutes(now);
    startDate.setHours(roundedTime.getHours(), roundedTime.getMinutes(), 0, 0);
    
    const endDate = new Date(startDate);
    endDate.setTime(endDate.getTime() + this.schedulerConfig.defaultEventDuration * 60 * 1000);
    
    if (this.schedulerConfig.editable) {
      this.openEventDialog(false, { start: startDate, end: endDate }, undefined);
    }
  }

  onListViewCreateEvent(): void {
    // Double-click in list view - create new event for current week
    const now = new Date();
    const startDate = new Date(this.currentDate);
    
    // Use current time rounded to nearest 30 minutes as the default start time
    const roundedTime = this.roundToNearest30Minutes(now);
    startDate.setHours(roundedTime.getHours(), roundedTime.getMinutes(), 0, 0);
    
    const endDate = new Date(startDate);
    endDate.setTime(endDate.getTime() + this.schedulerConfig.defaultEventDuration * 60 * 1000);
    
    if (this.schedulerConfig.editable) {
      this.openEventDialog(false, { start: startDate, end: endDate }, undefined);
    }
  }





  // List view keyboard

  getListLabel(): string {
    return eventListLabel(this.getCurrentViewTitle());
  }

  getListEventLabel(event: SchedulerEvent): string {
    return listEventLabel(event);
  }

  isListFocusTarget(event: SchedulerEvent): boolean {
    const events = this.getWeekEvents();
    return event === (events.find(e => e.id === this.focusedListEventId) ?? events[0]);
  }

  /** Up, Down, Home and End move between events; Enter and Space open one. */
  onListKeyDown(event: SchedulerEvent, keyEvent: KeyboardEvent): void {
    if (eventKeyAction(keyEvent) === 'open') {
      keyEvent.preventDefault();
      this.onEventClick(event);
      return;
    }
    const events = this.getWeekEvents();
    const next = nextListFocus(events.indexOf(event), events.length, keyEvent);
    if (next !== null) {
      keyEvent.preventDefault();
      const list = (keyEvent.currentTarget as HTMLElement).parentElement;
      list?.querySelectorAll<HTMLElement>('[data-event-id]')[next]?.focus();
    }
  }

  // Dialog methods
  openEventDialog(editMode: boolean, dateInfo?: { start: Date; end: Date } | null, event?: SchedulerEvent): void {
    this.isEditMode = editMode;
    
    if (editMode && event) {
      this.selectedEvent = event;
    } else if (dateInfo) {
      // Create new event with selected date range
      this.selectedEvent = {
        id: '',
        title: '',
        start: dateInfo.start,
        end: dateInfo.end,
        description: '',
        allDay: false
      };
    }
    
    this.showEventDialog = true;
    this.cdr.markForCheck();
  }

  closeEventDialog(): void {
    const eventId = this.isEditMode ? this.selectedEvent?.id : undefined;
    this.showEventDialog = false;
    this.selectedEvent = null;
    this.isEditMode = false;
    this.keepFocus(eventId);
  }

  /**
   * The dialog gives focus back to what opened it. When that is gone, because the event was
   * deleted or moved, focus goes to the event in its new place, or else to the view's Tab stop
   * (the day or time it was in), so keyboard users don't start again at the top of the page.
   */
  private keepFocus(eventId?: string): void {
    // Saving closes the dialog twice: here, and when the dialog itself says it is closed.
    this.focusEventId = eventId ?? this.focusEventId;
    if (this.focusTimer) {
      clearTimeout(this.focusTimer);
    }
    this.cdr.markForCheck();
    // After the view and the dialog have been updated.
    this.focusTimer = setTimeout(() => {
      this.focusTimer = null;
      const host = this.host.nativeElement;
      const active = host.ownerDocument.activeElement;
      const id = this.focusEventId;
      this.focusEventId = undefined;
      // A button in the closed dialog can still be the active element for a moment: that is lost too.
      if (active && active !== host.ownerDocument.body && active.checkVisibility()) {
        return;
      }
      const content = host.querySelector('.scheduler-content');
      const event = Array.from(content?.querySelectorAll<HTMLElement>('[data-event-id]') ?? [])
        .find(element => element.dataset['eventId'] === id);
      (event ?? content?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"], [data-event-id][tabindex="0"]'))?.focus();
    });
  }

  onEventSave(event: SchedulerEvent): void {
    if (this.isEditMode) {
      this.eventService.updateEvent(event);
      this.eventUpdate.emit(event);
    } else {
      const newEvent = {
        ...event,
        id: this.eventService.generateEventId()
      };
      this.eventService.addEvent(newEvent);
      this.eventCreate.emit(newEvent);
    }
    this.closeEventDialog();
  }

  onEventDeleteConfirm(eventId: string): void {
    this.eventService.deleteEvent(eventId);
    this.eventDelete.emit(eventId);
    this.closeEventDialog();
  }

  // Utility methods
  getCurrentViewTitle(): string {
    return periodTitle(this.currentDate, this.currentView, { weekStart: this.weekStart });
  }


  // Public API methods for external use
  addEvent(event: SchedulerEvent): void {
    this.eventService.addEvent(event);
  }

  updateEvent(event: SchedulerEvent): void {
    this.eventService.updateEvent(event);
  }

  deleteEvent(eventId: string): void {
    this.eventService.deleteEvent(eventId);
  }

  getEvents(): SchedulerEvent[] {
    return this.schedulerEvents;
  }

  getEvent(eventId: string): SchedulerEvent | undefined {
    return this.eventService.getEventById(eventId);
  }

  clearEvents(): void {
    this.eventService.clearEvents();
  }

  goToDate(date: Date): void {
    this.schedulerService.goToDate(date);
  }

  changeView(view: ViewType): void {
    this.schedulerService.setView(view);
  }

  updateConfiguration(config: Partial<SchedulerConfig>): void {
    this.schedulerService.updateConfig(config);
  }

  getWeekEvents(): SchedulerEvent[] {
    const { start, end } = periodRange(this.currentDate, 'list', this.weekStart);
    return this.schedulerEvents.filter(event => new Date(event.start) < end && new Date(event.end) >= start);
  }


  formatTime(date: Date): string {
    return this.schedulerService.formatTime(date);
  }

  /** Rounds to the nearest 30 minutes: 14:14 to 14:00, 14:15 to 14:30, 14:45 to 15:00. */
  private roundToNearest30Minutes(date: Date): Date {
    return roundToNearestMinutes(date, 30);
  }


  // Error handling methods
  clearError(): void {
    this.currentError = null;
    this.lastFailedOperation = null;
    this.errorHandler.clearError();
    this.cdr.markForCheck();
  }

  retryLastOperation(): void {
    if (this.lastFailedOperation) {
      try {
        this.lastFailedOperation();
        this.clearError();
      } catch (error) {
        // If retry fails, it will be handled by the error handler
      }
    }
  }
}
