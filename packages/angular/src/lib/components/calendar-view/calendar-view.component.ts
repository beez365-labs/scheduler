import { isRepeating } from '@beez365/scheduler-core';
import { BeezIconComponent } from '../../ui';
import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnInit, OnChanges, SimpleChanges, ChangeDetectorRef, AfterViewChecked, ViewChild, ElementRef } from '@angular/core';

import { MovingEvent, SchedulerEvent } from '../../models/event.model';
import {
  WeekStart, buildMonthGrid, dateKey, dayLabel, eventCountLabel, eventKeyAction, eventLabel, formatMonthYear, formatTime24,
  isDayCovered, isSameDay, isSameMonth, itemsOnDay, monthFocusAfterChange, monthGridLabel, nextMonthFocus,
  selectionAnnouncement, showingAnnouncement, startOfDay, weekdayNames
} from '@beez365/scheduler-core';
import { AnnouncementService } from '../../services/announcement.service';
import { installSchedulerTheme } from '../../theme/scheduler-theme';

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: SchedulerEvent[];
}

@Component({
  selector: 'app-calendar-view',
  standalone: true,
  imports: [BeezIconComponent],
  template: `
    <div class="calendar-view"
      role="grid"
      [attr.aria-label]="getCalendarAriaLabel()"
      [attr.aria-rowcount]="calendarWeeks.length + 1"
      [attr.aria-colcount]="7">
      <div class="calendar-header" role="rowgroup">
        <div class="day-names" role="row" aria-rowindex="1">
          @for (day of dayNames; track day) {
            <div
              class="day-name"
            role="columnheader">{{ day }}</div>
          }
        </div>
      </div>
      <div class="calendar-grid"
        role="rowgroup"
        (keydown)="onGridKeyDown($event)"
        #grid>
        @for (week of calendarWeeks; track trackByWeek(weekIndex, week); let weekIndex = $index) {
          <div
            class="week-row"
            role="row"
            [attr.aria-rowindex]="weekIndex + 2">
            @for (day of week; track trackByDay(dayIndex, day); let dayIndex = $index) {
              <div
                class="day-cell"
                role="gridcell"
                [class.other-month]="!day.isCurrentMonth"
                [class.today]="day.isToday"
                [class.selected]="isSelected(day)"
                [class.move-target]="isMoveTarget(day)"
                [class.move-refused]="isMoveTarget(day) && !!moving?.refusal"
                [attr.aria-label]="getDayAriaLabel(day)"
                [attr.aria-selected]="isSelected(day)"
                [attr.aria-current]="day.isToday ? 'date' : null"
                [attr.tabindex]="isFocusTarget(day) ? 0 : -1"
                [attr.data-date]="dateKey(day.date)"
                [attr.aria-rowindex]="weekIndex + 2"
                [attr.aria-colindex]="dayIndex + 1"
                (focusin)="onCellFocus(day)"
                (click)="onDayClick(day, $event)"
                (dblclick)="onDayDoubleClick(day, $event)">
                <div class="day-number">{{ day.date.getDate() }}</div>
                <div class="day-events"
                  [attr.aria-label]="getEventsAriaLabel(day.events)">
                  @for (event of day.events; track trackByEvent($index, event)) {
                    <div
                      class="event-item"
                      [class.is-moving]="moving?.event?.id === event.id"
                      [attr.aria-keyshortcuts]="moveShortcut(event)"
                      [attr.aria-label]="getEventAriaLabel(event)"
                      role="button"
                      [attr.tabindex]="isFocusTarget(day) ? 0 : -1"
                      [attr.data-event-id]="event.id"
                      [style.background-color]="event.backgroundColor || 'var(--beez-scheduler-event-background)'"
                      [style.color]="event.textColor || 'var(--beez-scheduler-event-text)'"
                      (click)="onEventClick(event, $event)"
                      (keydown)="onEventKeyDown(event, $event)"
                      (dblclick)="onEventDoubleClick(event, $event)">
                      <span class="event-title">@if (isRepeating(event)) {<beez-icon name="repeat" />&ngsp;}{{ event.title }}</span>
                      @if (!event.allDay) {
                        <span class="event-time">
                          {{ formatTime(event.start) }}
                        </span>
                      }
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
    `,
  styles: [`
    .calendar-view {
      width: 100%;
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
    }

    .calendar-header {
      border-bottom: 1px solid var(--beez-scheduler-border);
      background: var(--beez-scheduler-surface-muted);
    }

    .day-names {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
    }

    .day-name {
      padding: 0.75rem 0.25rem;
      overflow: hidden;
      text-align: center;
      font-weight: 600;
      color: var(--beez-scheduler-text-muted);
      border-right: 1px solid var(--beez-scheduler-border);
    }

    .day-name:last-child {
      border-right: none;
    }

    .calendar-grid {
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
    }

    .week-row {
      flex: 1 0 auto;
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      min-height: 120px;
    }

    beez-icon {
      vertical-align: -0.125em;
    }

    .day-cell {
      user-select: none;
      border: 1px solid var(--beez-scheduler-border);
      border-top: none;
      border-left: none;
      padding: 4px;
      cursor: pointer;
      transition: background-color 0.2s, border-color 0.2s;
      position: relative;
      background-color: var(--beez-scheduler-surface);
    }

    .day-cell:hover {
      background-color: var(--beez-scheduler-surface-muted);
    }

    .day-cell:first-child {
      border-left: 1px solid var(--beez-scheduler-border);
    }

    .day-cell.other-month {
      background-color: var(--beez-scheduler-surface-muted);
      color: var(--beez-scheduler-text-muted);
    }

    .day-cell.other-month:hover {
      background-color: var(--beez-scheduler-surface-muted);
    }

    .day-cell.today {
      background-color: var(--beez-scheduler-today);
      border-color: var(--beez-scheduler-today-text);
      box-shadow: inset 0 0 0 2px var(--beez-scheduler-today-text);
    }

    .day-cell.today .day-number {
      color: var(--beez-scheduler-today-text);
      font-weight: 700;
    }

    .day-cell.today:hover {
      background-color: color-mix(in srgb, var(--beez-scheduler-primary) 20%, var(--beez-scheduler-surface));
    }

    .day-cell.selected {
      background-color: var(--beez-scheduler-primary-soft);
    }

    .day-cell:focus {
      outline: none;
    }

    .day-cell:focus-visible {
      outline: 3px solid var(--beez-scheduler-primary);
      outline-offset: -3px;
      position: relative;
      z-index: 1;
    }

    .day-number {
      font-weight: 500;
      margin-bottom: 4px;
      font-size: 14px;
    }

    .day-events {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .event-item {
      padding: 2px 6px;
      border-radius: 3px;
      font-size: 12px;
      line-height: 1.2;
      cursor: pointer;
      transition: opacity 0.2s;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .event-item:hover {
      opacity: 0.8;
    }

    /* Events that the mouse can move */
    .event-item[aria-keyshortcuts] {
      cursor: grab;
      user-select: none;
    }

    :host-context(.is-dragging) .day-cell,
    :host-context(.is-dragging) .event-item {
      cursor: grabbing;
    }

    /* Pale in its old place while it moves */
    .event-item.is-moving {
      opacity: 0.45;
    }

    /* Where the event that moves would go */
    .day-cell.move-target {
      background-color: var(--beez-scheduler-primary-soft);
      box-shadow: inset 0 0 0 2px var(--beez-scheduler-primary);
    }

    .day-cell.move-refused {
      background-color: var(--beez-scheduler-error-soft);
      box-shadow: inset 0 0 0 2px var(--beez-scheduler-error);
    }

    .event-item:focus-visible {
      outline: 2px solid var(--beez-scheduler-focus-ring);
      outline-offset: 1px;
    }

    .event-title {
      font-weight: 500;
    }

    .event-time {
      font-size: 11px;
      margin-left: 4px;
    }

    @media (max-width: 768px) {
      .day-cell {
        min-height: 80px;
      }
      
      .event-item {
        font-size: 10px;
        padding: 1px 4px;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CalendarViewComponent implements OnInit, OnChanges, AfterViewChecked {
  /** Adds the theme variables to the page once (decisions 17 and 19). */
  private readonly themeInstalled = installSchedulerTheme();

  @Input() currentDate: Date = new Date();
  @Input() events: readonly SchedulerEvent[] = [];
  readonly isRepeating = isRepeating;
  @Input() firstDayOfWeek: WeekStart = 0;
  /** The event that moves, in the place it would get. */
  @Input() moving: MovingEvent | null = null;
  /** The user can move events that are not locked. */
  @Input() canMove = false;

  /** An event was clicked, or opened with Enter or Space. */
  @Output() eventClick = new EventEmitter<SchedulerEvent>();
  @Output() dayDoubleClick = new EventEmitter<{ date: Date; events: SchedulerEvent[] }>();
  /** A day was chosen: one click, or Space. */
  @Output() daySelect = new EventEmitter<Date>();
  @Output() eventDoubleClick = new EventEmitter<SchedulerEvent>();
  /**
   * Emitted when keyboard navigation moves focus to a date in another month.
   * The parent should show that month by updating `currentDate`.
   */
  @Output() navigateToDate = new EventEmitter<Date>();

  @ViewChild('grid', { static: false }) gridRef?: ElementRef<HTMLElement>;

  /** Column headers, in the order of the grid (they follow `firstDayOfWeek`). */
  dayNames: string[] = weekdayNames(0);
  calendarWeeks: CalendarDay[][] = [];

  /** The one day that is in the Tab order, with its events (roving tabindex). Compared by value, never by reference. */
  focusedDate: Date = startOfDay(new Date());
  /** True when browser focus should move to `focusedDate` once that cell is rendered. */
  private pendingFocus = false;
  private selectedDate: Date | null = null;

  // Performance optimization: Cache for event lookups
  private eventsCache = new Map<string, SchedulerEvent[]>();

  constructor(
    private cdr: ChangeDetectorRef,
    private announcementService: AnnouncementService
  ) {}

  ngOnInit(): void {
    this.dayNames = weekdayNames(this.firstDayOfWeek);
    this.generateCalendar();
    this.keepFocusedDateInMonth();

    this.announcementService.announceStateChange({
      changeType: 'navigation',
      description: `Calendar loaded. ${showingAnnouncement(this.getMonthLabel())}`,
      priority: 'polite'
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['events']) {
      this.eventsCache.clear();
    }
    if (changes['firstDayOfWeek']) {
      this.dayNames = weekdayNames(this.firstDayOfWeek);
    }
    if (changes['currentDate'] || changes['events'] || changes['firstDayOfWeek']) {
      this.generateCalendar();
    }
    if (changes['currentDate']) {
      this.keepFocusedDateInMonth();
    }
  }

  ngAfterViewChecked(): void {
    // Move browser focus only after Angular has rendered the target cell,
    // and only once the month shown matches the month of the focused date.
    if (!this.pendingFocus || !isSameMonth(this.focusedDate, this.currentDate)) {
      return;
    }
    const cell = this.gridRef?.nativeElement.querySelector<HTMLElement>(
      `[data-date="${this.dateKey(this.focusedDate)}"]`
    );
    if (cell) {
      this.pendingFocus = false;
      if (document.activeElement !== cell) {
        cell.focus();
      }
    }
  }

  private generateCalendar(): void {
    this.calendarWeeks = buildMonthGrid(this.currentDate, { weekStart: this.firstDayOfWeek }).map(week =>
      week.map(day => ({ ...day, events: this.getEventsForDayOptimized(day.date) }))
    );
  }

  private getEventsForDayOptimized(date: Date): SchedulerEvent[] {
    const key = dateKey(date);
    let dayEvents = this.eventsCache.get(key);
    if (!dayEvents) {
      dayEvents = itemsOnDay(this.events, date);
      this.eventsCache.set(key, dayEvents);
    }
    return dayEvents;
  }

  // Keyboard navigation

  /**
   * Keyboard handling for the grid, following the WAI-ARIA date grid pattern:
   * arrows move by day or week, Home/End to the start/end of the week,
   * Page Up/Down by month (with Shift, by year), Enter adds an event, Space selects.
   */
  onGridKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target?.classList.contains('day-cell')) {
      return;
    }

    const move = nextMonthFocus(this.focusedDate, this.currentDate, event, this.firstDayOfWeek);
    if (move) {
      event.preventDefault();
      this.moveFocusTo(move.date, move.periodChanged);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const day = this.findDay(this.focusedDate);
      this.dayDoubleClick.emit({ date: new Date(this.focusedDate), events: day?.events ?? [] });
    } else if (event.key === ' ') {
      event.preventDefault();
      const day = this.findDay(this.focusedDate);
      if (day) {
        this.onDayClick(day);
      }
    }
  }

  private moveFocusTo(date: Date, periodChanged: boolean): void {
    this.focusedDate = startOfDay(date);
    this.pendingFocus = true;

    if (periodChanged) {
      if (this.navigateToDate.observed) {
        // The parent owns currentDate; it will pass the new month back in.
        this.navigateToDate.emit(new Date(this.focusedDate));
      } else {
        this.currentDate = new Date(this.focusedDate);
        this.generateCalendar();
      }
      this.announcementService.announceStateChange({
        changeType: 'navigation',
        description: showingAnnouncement(formatMonthYear(this.focusedDate)),
        priority: 'polite'
      });
    }

    this.cdr.markForCheck();
  }

  /** Keep the Tab stop inside the month shown, for example after the toolbar changes month. */
  private keepFocusedDateInMonth(): void {
    this.focusedDate = monthFocusAfterChange(this.focusedDate, this.currentDate);
  }

  isFocusTarget(day: CalendarDay): boolean {
    return isSameDay(day.date, this.focusedDate);
  }

  /** Keeps the Tab stop on the day the user clicked or tabbed to, or whose event has focus. */
  onCellFocus(day: CalendarDay): void {
    if (!isSameDay(day.date, this.focusedDate)) {
      this.focusedDate = startOfDay(day.date);
      this.cdr.markForCheck();
    }
  }

  onDayClick(day: CalendarDay, mouseEvent?: MouseEvent): void {
    this.focusedDate = startOfDay(day.date);
    this.selectedDate = new Date(day.date);

    this.announcementService.announce(selectionAnnouncement(this.getDayAriaLabel(day), day.events.length));

    // The second click of a double-click is not another choice.
    if (!mouseEvent || mouseEvent.detail <= 1) {
      this.daySelect.emit(new Date(day.date));
    }

    this.cdr.markForCheck();
  }

  onDayDoubleClick(day: CalendarDay, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dayDoubleClick.emit({ date: day.date, events: day.events });
  }

  onEventClick(event: SchedulerEvent, mouseEvent: Event): void {
    mouseEvent.stopPropagation();
    this.eventClick.emit(event);
  }

  /** Keys on a focused event: Enter and Space open it, Escape goes back to its day. */
  onEventKeyDown(event: SchedulerEvent, keyEvent: KeyboardEvent): void {
    const action = eventKeyAction(keyEvent);
    // M is for the scheduler itself, which knows if the event can move.
    if (!action || action === 'move') {
      return;
    }
    keyEvent.preventDefault();
    keyEvent.stopPropagation();
    if (action === 'open') {
      this.eventClick.emit(event);
    } else {
      (keyEvent.currentTarget as HTMLElement).closest<HTMLElement>('[role="gridcell"]')?.focus();
    }
  }

  onEventDoubleClick(event: SchedulerEvent, mouseEvent: Event): void {
    mouseEvent.stopPropagation();
    this.eventDoubleClick.emit(event);
  }

  /** For screen readers: the key that moves this event. */
  moveShortcut(event: SchedulerEvent): string | null {
    return this.canMove && event.editable !== false && !event.repeat ? 'M' : null;
  }

  formatTime(date: Date): string {
    return formatTime24(date);
  }


  // Performance: TrackBy functions for better DOM reuse
  trackByWeek(index: number, week: CalendarDay[]): string {
    return week.length > 0 ? week[0].date.toISOString() : index.toString();
  }

  trackByDay(index: number, day: CalendarDay): string {
    return day.date.toISOString();
  }

  trackByEvent(index: number, event: SchedulerEvent): string {
    return event.id || `${event.title}-${event.start.getTime()}`;
  }

  // Accessibility labels

  getCalendarAriaLabel(): string {
    return monthGridLabel(this.currentDate);
  }


  private getMonthLabel(): string {
    return formatMonthYear(this.currentDate);
  }


  getDayAriaLabel(day: CalendarDay): string {
    return dayLabel(day.date, { isToday: day.isToday, isSelected: this.isSelected(day), eventCount: day.events.length });
  }


  getEventAriaLabel(event: SchedulerEvent): string {
    return eventLabel(event);
  }


  getEventsAriaLabel(events: SchedulerEvent[]): string {
    return eventCountLabel(events.length);
  }


  /** A day the moving event would be on. */
  isMoveTarget(day: CalendarDay): boolean {
    return !!this.moving && isDayCovered(this.moving.event, day.date);
  }

  isSelected(day: CalendarDay): boolean {
    return !!this.selectedDate && isSameDay(day.date, this.selectedDate);
  }

  // Date helpers (all comparisons by value, from the core)

  dateKey(date: Date): string {
    return dateKey(date);
  }

  private findDay(date: Date): CalendarDay | undefined {
    for (const week of this.calendarWeeks) {
      const day = week.find(d => isSameDay(d.date, date));
      if (day) {
        return day;
      }
    }
    return undefined;
  }
}
