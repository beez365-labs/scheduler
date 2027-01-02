import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, OnChanges, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, ElementRef, ViewChild, inject } from '@angular/core';

import { Subject, takeUntil } from 'rxjs';

import { FormsModule } from '@angular/forms';

// Models and services
import { MouseMove } from './mouse-move';
import { EventMove, MovingEvent, SchedulerEvent, SeriesChange } from '../../models/event.model';
import { SchedulerConfig, SchedulerOptions, ViewType, DEFAULT_SCHEDULER_CONFIG } from '../../models/scheduler-config.model';
import { SchedulerError, ErrorType } from '../../models/error.model';
import { EventService } from '../../services/event.service';
import { SchedulerService } from '../../services/scheduler.service';
import { AnnouncementService } from '../../services/announcement.service';
import { ErrorHandlerService } from '../../services/error-handler.service';
import { NotificationService } from '../../services/notification.service';
import { NotificationType, SchedulerNotification } from '../../models/notification.model';

// Child components
import { CalendarViewComponent } from '../calendar-view/calendar-view.component';
import { TimelineViewComponent } from '../timeline-view/timeline-view.component';
import { EventDialogComponent } from '../event-dialog/event-dialog.component';
import { SeriesDialogComponent } from '../event-dialog/series-dialog.component';
import { ErrorDisplayComponent } from '../error-display/error-display.component';
import { BeezButtonComponent, BeezIconComponent, BeezTooltipDirective, SchedulerToastsComponent } from '../../ui';
import { installSchedulerTheme } from '../../theme/scheduler-theme';
import {
  ChangeAnswer, Period, SeriesScope, addRefusedMessage, changeRefusal, changeSeries, changedId, daySelection, daysShown, deleteFromSeries,
  eventKeyAction, eventListLabel, expandRepeating, isLongEvent, isMove, isRepeating, isSamePeriod, itemsInPeriod, listEventLabel,
  lockedAnnouncement, moveFailedMessage, moveKeyResult, moveMessage, movePlaceAnnouncement, moveStartAnnouncement, moveStopAnnouncement,
  nextListFocus, periodRange, periodStepLabel, periodTitle, rangeShown, roundToNearestMinutes, slotSelection, slotSelectionAnnouncement,
  stepPeriod, undoFailedMessage, undoSeriesChange
} from '@beez365/scheduler-core';

@Component({
  selector: 'beez-scheduler',
  standalone: true,
  imports: [
    FormsModule,
    BeezButtonComponent,
    BeezIconComponent,
    BeezTooltipDirective,
    SeriesDialogComponent,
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

  @Input() events: SchedulerEvent[] = [];
  /** The view to show. A new value changes the view; people can still change it (`viewChange`). */
  @Input('view') viewInput?: ViewType;
  /** The date to show. A new value moves the scheduler; people can still move on (`dateChange`). */
  @Input('currentDate') currentDateInput?: Date;
  /** Length of a new event, first day of the week and business hours. */
  @Input() options: Partial<SchedulerOptions> = {};
  /** @deprecated Use `options`, and the `height`, `editable` and `selectable` inputs. Works until 1.0. */
  @Input() config: Partial<SchedulerConfig> = {};
  @Input() height: string | number = 'auto';
  /** People can add, change and delete events. */
  @Input() editable: boolean = true;
  /** Choosing a day or a time sends `dateSelect`. */
  @Input() selectable: boolean = true;
  /**
   * May this event be in this place? Return `false`, or a sentence such as "This is a day off.", to refuse it.
   * Asked at every step while an event moves, so answer at once, and when the dialog saves a new time.
   */
  @Input() allowChange?: (event: SchedulerEvent, place: Period) => ChangeAnswer;

  /** An event was opened: one click, or Enter or Space. */
  @Output() eventClick = new EventEmitter<SchedulerEvent>();
  /** A day or a time was chosen: one click, or Space. Opens nothing. */
  @Output() dateSelect = new EventEmitter<{ start: Date; end: Date }>();
  @Output() eventCreate = new EventEmitter<SchedulerEvent>();
  /** An event was changed: in the dialog, or by moving it. */
  @Output() eventUpdate = new EventEmitter<SchedulerEvent>();
  /** After `eventUpdate`, when an event was moved: where it was before. Save in `eventUpdate`, not here. */
  @Output() eventDrop = new EventEmitter<EventMove>();
  /** After `eventUpdate`, when an event got another length outside the dialog. Save in `eventUpdate`, not here. */
  @Output() eventResize = new EventEmitter<EventMove>();
  @Output() eventDelete = new EventEmitter<string>();
  /**
   * The user changed or deleted events of a series: one, one and all after it, or all. Save everything in it
   * together, or nothing. Without it, people can only read events that repeat.
   */
  @Output() seriesChange = new EventEmitter<SeriesChange>();
  @Output() viewChange = new EventEmitter<ViewType>();
  @Output() dateChange = new EventEmitter<Date>();

  @ViewChild('eventDialog') eventDialog!: EventDialogComponent;
  @ViewChild(CalendarViewComponent) private calendarView?: CalendarViewComponent;
  @ViewChild(TimelineViewComponent) private timelineView?: TimelineViewComponent;

  // Component state
  currentView: ViewType = 'month';
  currentDate: Date = new Date();
  schedulerConfig: SchedulerConfig = DEFAULT_SCHEDULER_CONFIG as SchedulerConfig;
  schedulerEvents: SchedulerEvent[] = [];
  readonly isRepeating = isRepeating;
  private shown: { events: SchedulerEvent[]; from: number; to: number; result: readonly SchedulerEvent[] } | null = null;

  /** The event with the rule, when one of its series is open. */
  get selectedSeries(): SchedulerEvent | null {
    const selected = this.selectedEvent;
    return (selected?.repeat && this.schedulerEvents.find(event => event.id === selected.seriesId)) || null;
  }

  /** What the views show: the events of the app, with every event of a series that is in the days shown. */
  get shownEvents(): readonly SchedulerEvent[] {
    const { from, to } = rangeShown(this.currentDate, this.currentView, this.weekStart);
    const events = this.schedulerEvents;
    if (this.shown?.events !== events || this.shown.from !== from.getTime() || this.shown.to !== to.getTime()) {
      // For an app that can't save a change of a series: its events open to read.
      const locked = this.seriesChange.observed ? events : events.map(event => (event.repeat ? { ...event, editable: false } : event));
      this.shown = { events, from: from.getTime(), to: to.getTime(), result: expandRepeating(locked, from, to) };
    }
    return this.shown.result;
  }
  selectedEvent: SchedulerEvent | null = null;
  
  // Dialog state
  showEventDialog = false;
  isEditMode = false;

  /** The event that moves: as it was, and in the place it would get. */
  moving: (MovingEvent & { previous: SchedulerEvent }) | null = null;
  private mouse?: MouseMove;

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
  private readonly announcementService = inject(AnnouncementService);
  /** True while a value from the app is applied, so the app is not told about its own change. */
  private applyingInput = false;
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;

  dismissNotice(): void {
    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
      this.noticeTimer = null;
    }
    this.currentNotice = null;
    this.cdr.markForCheck();
  }

  /** The message stays while the mouse or the focus is on it. */
  holdNotice(): void {
    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
      this.noticeTimer = null;
    }
  }

  releaseNotice(): void {
    const notice = this.currentNotice;
    this.holdNotice();
    if (notice?.autoDismiss && notice.dismissMs) {
      this.noticeTimer = setTimeout(() => this.dismissNotice(), notice.dismissMs);
    }
  }

  private showNotice(notice: SchedulerNotification | null): void {
    this.dismissNotice();
    // Errors have their own inline box; this one is for success, info and warning.
    if (!notice || notice.type === NotificationType.ERROR) {
      return;
    }
    this.currentNotice = notice;
    this.releaseNotice();
    this.cdr.markForCheck();
  }

  ngOnInit(): void {
    // Before the views see the key: M on an event starts to move it, and then every key belongs to the move.
    this.host.nativeElement.addEventListener('keydown', this.onKeyDownFirst, true);
    this.host.nativeElement.addEventListener('focusout', this.onFocusOut);
    this.mouse = new MouseMove(this.host.nativeElement, {
      days: () => daysShown(this.currentDate, this.currentView, this.weekStart),
      step: () => this.schedulerConfig.dragStep,
      findMovable: id => (this.canMove && !this.moving ? this.shownEvents.find(event => event.id === id && event.editable !== false) : undefined),
      newEvent: ({ start, end }, allDay) => (this.canMove ? { id: '', title: '', start, end, ...(allDay ? { allDay } : {}) } : undefined),
      onDrag: (event, period, action) => {
        this.moving = { ...(action === 'draw' ? this.drawn(event, period) : this.placed(event, period)), by: 'mouse', action };
        this.cdr.markForCheck();
      },
      onDrop: (event, period, action) => (action === 'draw' ? this.endDraw(this.drawn(event, period)) : this.endMove(this.placed(event, period))),
      onCancel: (_, action) => {
        if (action === 'draw') {
          this.moving = null;
          this.cdr.markForCheck();
        } else {
          this.stopMove();
        }
      },
    });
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

    if (changes['config'] || changes['options'] || changes['height'] || changes['editable'] || changes['selectable']) {
      this.applyConfig();
      needsUpdate = true;
    }

    if (changes['viewInput'] || changes['currentDateInput']) {
      this.applyViewAndDate();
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
    this.host.nativeElement.removeEventListener('keydown', this.onKeyDownFirst, true);
    this.host.nativeElement.removeEventListener('focusout', this.onFocusOut);
    this.mouse?.destroy();
    if (this.focusTimer) {
      clearTimeout(this.focusTimer);
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeScheduler(): void {
    this.applyConfig();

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

  /** Options over the older `config`; `false` from either switches editing or selecting off. */
  private applyConfig(): void {
    const config = this.config ?? {};
    this.schedulerService.updateConfig({
      ...DEFAULT_SCHEDULER_CONFIG,
      ...config,
      ...this.options,
      editable: this.editable && config.editable !== false,
      selectable: this.selectable && config.selectable !== false,
      height: this.height === 'auto' ? config.height ?? 'auto' : this.height
    });
  }

  /** Shows the view and the date the app gave, if they are not shown already. */
  private applyViewAndDate(): void {
    this.applyingInput = true;
    if (this.viewInput && this.viewInput !== this.schedulerService.getCurrentView()) {
      this.schedulerService.setView(this.viewInput);
    }
    const date = this.currentDateInput;
    if (date && date.getTime() !== this.schedulerService.getCurrentDate().getTime()) {
      this.schedulerService.goToDate(date);
    }
    this.applyingInput = false;
  }

  private subscribeToServices(): void {
    // The first values are sent while subscribing: no news for an app that gave them.
    let starting = true;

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
        if (!this.applyingInput && !(starting && this.viewInput)) {
          this.viewChange.emit(view);
        }
        this.cdr.markForCheck();
      });

    // Subscribe to date changes
    this.schedulerService.currentDate$
      .pipe(takeUntil(this.destroy$))
      .subscribe((date: Date) => {
        this.currentDate = date;
        if (!this.applyingInput && !(starting && this.currentDateInput)) {
          this.dateChange.emit(date);
        }
        this.cdr.markForCheck();
      });

    starting = false;

    // Subscribe to events
    this.eventService.events$
      .pipe(takeUntil(this.destroy$))
      .subscribe((events: SchedulerEvent[]) => {
        this.schedulerEvents = events;
        if (this.moving && this.moving.action !== 'draw' && !this.isThere(this.moving, events)) {
          this.moving = null; // The app took the event away while it moved.
        }
        if (this.asking && !this.isThere(this.asking, events)) {
          this.asking = null;
        }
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
  get weekStart() {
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

  /** Tells the app what was chosen. Opens nothing: an app can use it to show its own form. */
  onDateSelect(dateInfo: { start: Date; end: Date }): void {
    if (this.schedulerConfig.selectable) {
      this.dateSelect.emit(dateInfo);
    }
  }

  onDaySelect(date: Date): void {
    this.onDateSelect(daySelection(date));
  }

  onTimeSlotClick(slotInfo: { date: Date; time: string }): void {
    if (!this.schedulerConfig.selectable) {
      return;
    }
    const [hours, minutes] = slotInfo.time.split(':').map(Number);
    const slotStart = hours * 60 + minutes;
    this.announcementService.announce(slotSelectionAnnouncement(slotInfo.date, slotStart));
    this.onDateSelect(slotSelection(slotInfo.date, slotStart, this.schedulerConfig.defaultEventDuration));
  }

  /** The "Add event" button: a new event on the day or time that is chosen in the view. */
  onAddEvent(): void {
    if (this.currentView === 'month' && this.calendarView) {
      this.onDayDoubleClickCreate({ date: this.calendarView.focusedDate, events: [] });
    } else if (this.timelineView) {
      this.onTimeSlotDoubleClick({ date: this.timelineView.focusedDate, time: this.timelineView.focusedTime });
    } else {
      this.onListViewCreateEvent();
    }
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
    this.moving = null;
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





  // Moving an event

  /** The event that moves is a bar above the hours: its edge goes sideways. */
  get isLongMove(): boolean {
    return !!this.moving && isLongEvent(this.moving.event);
  }

  get canMove(): boolean {
    return this.schedulerConfig.editable && this.schedulerConfig.dragging !== false;
  }

  private readonly onKeyDownFirst = (key: KeyboardEvent): void => {
    if (this.moving?.by === 'mouse') {
      // Only Escape has a meaning while the mouse carries an event.
      key.stopPropagation();
      if (key.key === 'Escape') {
        key.preventDefault();
        this.mouse?.cancel();
      }
      return;
    }
    if (this.moving) {
      this.onMoveKey(this.moving, key);
      return;
    }
    const id = (key.target as HTMLElement).dataset?.['eventId'];
    if (!id || !this.canMove || this.currentView === 'list' || eventKeyAction(key) !== 'move') {
      return;
    }
    const event = this.shownEvents.find(other => other.id === id);
    if (event) {
      key.preventDefault();
      key.stopPropagation();
      this.startMove(event);
    }
  };

  private readonly onFocusOut = (blur: FocusEvent): void => {
    // The user went on to something else. Not when only the window lost the focus.
    const target = blur.target as HTMLElement;
    if (this.moving?.by === 'keyboard' && target.dataset?.['eventId'] === this.moving.event.id && target.ownerDocument.hasFocus()) {
      this.stopMove();
    }
  };

  /** The event in another place, and why the app doesn't allow it there. */
  private placed(previous: SchedulerEvent, period: Period): { event: SchedulerEvent; previous: SchedulerEvent; refusal: string | null } {
    const event = { ...previous, ...period };
    return { event, previous, refusal: isSamePeriod(event, previous) ? null : this.refusalFor(event) };
  }

  /** A new event that is drawn. The app is asked about its first place too. */
  private drawn(previous: SchedulerEvent, period: Period): { event: SchedulerEvent; previous: SchedulerEvent; refusal: string | null } {
    const event = { ...previous, ...period };
    return { event, previous, refusal: this.refusalFor(event) };
  }

  /** The dialog opens with the start and end that were drawn. */
  private endDraw({ event, refusal }: { event: SchedulerEvent; refusal: string | null }): void {
    this.moving = null;
    this.cdr.markForCheck();
    if (refusal) {
      const { summary, detail } = addRefusedMessage(refusal);
      this.notificationService.showWarning(summary, detail);
    } else {
      this.openEventDialog(false, event);
    }
  }

  private startMove(event: SchedulerEvent): void {
    if (event.editable === false) {
      this.announcementService.announce(lockedAnnouncement(event.title));
      return;
    }
    this.moving = { event, previous: event, refusal: null, by: 'keyboard' };
    this.announcementService.announcePlace(moveStartAnnouncement(event.title, this.currentView));
    this.cdr.markForCheck();
  }

  private onMoveKey(moving: MovingEvent & { previous: SchedulerEvent }, key: KeyboardEvent): void {
    const days = daysShown(this.currentDate, this.currentView, this.weekStart);
    const result = moveKeyResult(moving.event, key, { view: this.currentView, days, step: this.schedulerConfig.dragStep });
    if (!result) {
      return;
    }
    key.stopPropagation();
    if (key.key !== 'Tab') {
      key.preventDefault();
    }
    if (result.type === 'moved') {
      const { event, refusal } = this.placed(moving.previous, result.period);
      this.moving = { ...moving, event, refusal };
      this.announcementService.announcePlace(movePlaceAnnouncement(event, refusal));
      this.cdr.markForCheck();
    } else if (result.type === 'save') {
      this.endMove(moving);
    } else if (result.type === 'cancel') {
      this.stopMove();
    }
  }

  private refusalFor(event: SchedulerEvent): string | null {
    return changeRefusal(this.allowChange?.(event, { start: event.start, end: event.end }));
  }

  private stopMove(): void {
    if (this.moving) {
      this.announcementService.announcePlace(moveStopAnnouncement(this.moving.event.title));
      this.moving = null;
      this.cdr.markForCheck();
    }
  }

  private endMove({ event, previous, refusal }: { event: SchedulerEvent; previous: SchedulerEvent; refusal: string | null }): void {
    if (isSamePeriod(event, previous)) {
      this.stopMove();
      return;
    }
    this.moving = null;
    this.cdr.markForCheck();
    if (refusal) {
      const { summary, detail } = moveFailedMessage(event.title, refusal);
      this.notificationService.showWarning(summary, detail);
    } else if (event.repeat) {
      this.asking = { event, previous, refusal: null, by: 'mouse' };
    } else {
      this.place(event, previous, isMove(previous, event) ? 'moved' : 'resized');
    }
  }

  /** An event of a series in its new place, while the user chooses what to change. */
  asking: (MovingEvent & { previous: SchedulerEvent }) | null = null;

  get askingSeries(): SchedulerEvent | null {
    return this.schedulerEvents.find(event => event.id === this.asking?.event.seriesId) ?? null;
  }

  private isThere({ event }: MovingEvent, events: readonly SchedulerEvent[]): boolean {
    return events.some(other => other.id === (event.repeat ? event.seriesId : event.id));
  }

  stopAsking(): void {
    if (this.asking) {
      this.announcementService.announcePlace(moveStopAnnouncement(this.asking.event.title));
      this.asking = null;
      this.cdr.markForCheck();
    }
  }

  /** The user has chosen which events of a series move. */
  placeSeries(scope: SeriesScope): void {
    const [asking, series] = [this.asking, this.askingSeries];
    this.asking = null;
    if (!asking || !series) {
      return;
    }
    const { event, previous } = asking;
    const before = this.schedulerEvents;
    const change = changeSeries(series, event, scope, this.eventService.generateEventId(), before);
    const { summary, detail } = moveMessage(isMove(previous, event) ? 'moved' : 'resized', event);
    this.eventService.applySeriesChange(change);
    this.notificationService.showSuccessWithAction(summary, detail, { label: 'Undo', action: () => this.undoSeries(change, before, previous) });
    this.keepFocus(changedId(change, event.start));
    this.seriesChange.emit(change);
  }

  private undoSeries(change: SeriesChange, before: readonly SchedulerEvent[], previous: SchedulerEvent): void {
    const back = undoSeriesChange(change, before, this.schedulerEvents);
    this.dismissNotice();
    if (!back) {
      const { summary, detail } = undoFailedMessage(previous.title);
      this.notificationService.showWarning(summary, detail);
      return;
    }
    const { summary, detail } = moveMessage('undone', previous);
    this.eventService.applySeriesChange(back);
    this.notificationService.showSuccess(summary, detail);
    this.keepFocus(previous.id);
    this.seriesChange.emit(back);
  }

  /** Puts an event in its new place, tells the app, and offers to undo it. */
  private place(event: SchedulerEvent, previous: SchedulerEvent, change: 'moved' | 'resized' | 'undone'): void {
    const { summary, detail } = moveMessage(change, event);
    this.eventService.updateEvent(event, false);
    if (change === 'undone') {
      this.notificationService.showSuccess(summary, detail);
    } else {
      this.notificationService.showSuccessWithAction(summary, detail, { label: 'Undo', action: () => this.undoMove(previous) });
    }
    // Focus goes along with the event.
    this.keepFocus(event.id);
    this.eventUpdate.emit(event);
    (isMove(previous, event) ? this.eventDrop : this.eventResize).emit({ event, previous });
  }

  private undoMove({ id, start, end }: SchedulerEvent): void {
    // The event can have another title by now, or be gone.
    const event = this.eventService.getEventById(id);
    if (event) {
      this.dismissNotice();
      this.place({ ...event, start, end }, event, 'undone');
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
  openEventDialog(editMode: boolean, dateInfo?: { start: Date; end: Date; allDay?: boolean } | null, event?: SchedulerEvent): void {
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
        allDay: dateInfo.allDay ?? false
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
      (event
        ?? content?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
        ?? content?.querySelector<HTMLElement>('[data-event-id][tabindex="0"]'))?.focus();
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

  onSeriesSave(event: SchedulerEvent, scope: SeriesScope): void {
    const series = this.selectedSeries;
    if (series) {
      this.applySeriesChange(changeSeries(series, event, scope, this.eventService.generateEventId(), this.schedulerEvents), event);
    }
  }

  onSeriesDelete(scope: SeriesScope): void {
    const [series, event] = [this.selectedSeries, this.selectedEvent];
    if (series && event?.occurrence) {
      this.applySeriesChange(deleteFromSeries(series, event.occurrence, scope, this.schedulerEvents), event);
    }
  }

  private applySeriesChange(change: SeriesChange, event: SchedulerEvent): void {
    this.eventService.applySeriesChange(change, event.title);
    this.seriesChange.emit(change);
    this.closeEventDialog();
    this.keepFocus(changedId(change, event.start));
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
    return itemsInPeriod(this.shownEvents, periodRange(this.currentDate, 'list', this.weekStart));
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
