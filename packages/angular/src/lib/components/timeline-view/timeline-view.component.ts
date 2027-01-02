import { isRepeating } from '@beez365/scheduler-core';
import { BeezIconComponent } from '../../ui';
import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnInit, OnChanges, SimpleChanges, ChangeDetectorRef, AfterViewInit, AfterViewChecked, ViewChild, ElementRef } from '@angular/core';

import { MovingEvent, SchedulerEvent } from '../../models/event.model';
import {
  WeekStart, dateKey, eventBox, eventKeyAction, eventLabel, formatHourLabel, formatSlotTime, formatTime24, formatWeekdayShort,
  DaySegment, LongEventBar, OverlapPlacement, daySegments, layoutLongEvents, longEventLabel, longEventTimes, longEventsLabel, nextBarFocus,
  isBusinessSlot, isCurrentSlot, isDayShown, isSameDay, itemsInSlot, layoutOverlaps, itemsStartingInSlot, nextTimelineFocus,
  parseTime, slotIndexAt, slotLabel, startOfDay, timeSlots, timelineDays, timelineFocusAfterChange,
  timelineGridLabel
} from '@beez365/scheduler-core';
import { installSchedulerTheme } from '../../theme/scheduler-theme';

@Component({
  selector: 'app-timeline-view',
  standalone: true,
  imports: [BeezIconComponent],
  template: `
    <div class="timeline-view">
      <div class="timeline-header">
        <div class="time-column"></div>
        <div class="days-header">
          @for (day of days; track trackByDay($index, day)) {
            <div class="day-header">
              <div class="day-name">{{ getDayName(day.date) }}</div>
              <div class="day-number">{{ day.date.getDate() }}</div>
            </div>
          }
        </div>
      </div>
      @if (longEvents.length > 0) {
        <div class="long-events">
          <div class="long-events-label" aria-hidden="true">All day</div>
          <div class="long-events-bars"
            role="group"
            [attr.aria-label]="getLongEventsLabel()"
            [style.grid-template-columns]="'repeat(' + days.length + ', minmax(0, 1fr))'">
            @for (bar of longEvents; track bar.item.id || $index; let index = $index) {
              <div
                class="long-event"
                [class.is-moving]="moving?.event?.id === bar.item.id"
                [attr.aria-keyshortcuts]="moveShortcut(bar.item)"
                role="button"
                [class.continues-before]="bar.continuesBefore"
                [class.continues-after]="bar.continuesAfter"
                [attr.aria-label]="getLongEventAriaLabel(bar.item)"
                [attr.tabindex]="bar === longEventFocusTarget ? 0 : -1"
                [attr.data-event-id]="bar.item.id"
                [style.grid-column]="(bar.column + 1) + ' / span ' + bar.span"
                [style.grid-row]="bar.row + 1"
                [style.background-color]="bar.item.backgroundColor || 'var(--beez-scheduler-event-background)'"
                [style.color]="bar.item.textColor || 'var(--beez-scheduler-event-text)'"
                (focus)="focusedLongEventId = bar.item.id"
                (click)="onEventClick(bar.item, $event)"
                (dblclick)="onEventDoubleClick(bar.item, $event)"
                (keydown)="onLongEventKeyDown(bar.item, index, $event)">
                @if (longEventTimes(bar); as times) {
                  @if (times.start) { <span class="long-event-time">{{ times.start }}</span> }
                  @if (isRepeating(bar.item)) { <beez-icon name="repeat" /> }
                  {{ bar.item.title }}
                  @if (times.end) { <span class="long-event-time">{{ times.end }}</span> }
                }
                @if (moveShortcut(bar.item) && !bar.continuesAfter) {
                  <div class="resize-handle" aria-hidden="true"></div>
                }
              </div>
            }
            @if (moving && longGhost; as ghost) {
              <div class="move-ghost" [class.refused]="!!moving?.refusal" aria-hidden="true"
                [style.grid-column]="(ghost.column + 1) + ' / span ' + ghost.span"
                [style.grid-row]="ghost.row + 1">{{ moving?.refusal ?? ghost.item.title }}</div>
            }
          </div>
        </div>
      }
      <div class="timeline-body" #timelineBody>
        <div class="time-slots"
          role="grid"
          [attr.aria-label]="getGridAriaLabel()"
          (keydown)="onGridKeyDown($event)"
          #slotsGrid>
          @for (slot of timeSlots; track trackBySlot($index, slot); let slotIndex = $index) {
            <div class="time-slot" role="row">
              <div class="time-label" role="rowheader" [attr.aria-label]="getSlotTimeLabel(slot.time)">
                {{ slot.label }}
                @if (!slot.label) {
                  <span class="visually-hidden">{{ getSlotTimeLabel(slot.time) }}</span>
                }
              </div>
              <div class="slot-row" role="presentation">
                @for (day of days; track trackByDay($index, day)) {
                  <div
                    class="day-slot"
                    role="gridcell"
                    [attr.tabindex]="isFocusTarget(day.date, slotIndex) ? 0 : -1"
                    [attr.data-slot]="slotKey(day.date, slotIndex)"
                    [attr.aria-label]="getSlotAriaLabel(day.date, slot.time)"
                    (focusin)="onSlotFocus(day.date, slotIndex)"
                    [class.business-hour]="isBusinessHour(day.date, slot.time)"
                    [class.current-time]="isCurrentTime(day.date, slot.time)"
                    (click)="onSlotClick(day.date, slot.time, $event)"
                    (dblclick)="onSlotDoubleClick(day.date, slot.time)">
                    @for (segment of getSegmentsStartingInSlot(day.date, slot.time); track trackByEvent($index, segment.item)) {
                      @let event = segment.item;
                      <div
                        class="event-block"
                        [class.is-moving]="moving?.event?.id === event.id"
                        [attr.aria-keyshortcuts]="moveShortcut(event)"
                        role="button"
                        [attr.aria-label]="getEventAriaLabel(event)"
                        [attr.tabindex]="isFocusTarget(day.date, slotIndex) ? 0 : -1"
                        [attr.data-event-id]="event.id"
                        [style.background-color]="event.backgroundColor || 'var(--beez-scheduler-event-background)'"
                        [style.color]="event.textColor || 'var(--beez-scheduler-event-text)'"
                        [style.height.px]="calculateEventHeight(segment)"
                        [style.top.px]="calculateEventTop(segment, slot.time)"
                        [style.left]="eventLeft(segment, day.date)"
                        [style.width]="eventWidth(segment, day.date)"
                        (click)="onEventClick(event, $event)"
                        (keydown)="onEventKeyDown(event, $event)"
                        (dblclick)="onEventDoubleClick(event, $event)">
                        <div class="event-title">@if (isRepeating(event)) {<beez-icon name="repeat" />&ngsp;}{{ event.title }}</div>
                        <div class="event-time">
                          {{ formatTime(event.start) }} - {{ formatTime(event.end) }}
                        </div>
                        @if (moveShortcut(event) && isLastPart(segment)) {
                          <div class="resize-handle" aria-hidden="true"></div>
                        }
                      </div>
                    }
                    @for (segment of getGhostsStartingInSlot(day.date, slot.time); track $index) {
                      <div class="move-ghost" [class.refused]="!!moving?.refusal" aria-hidden="true"
                        [style.height.px]="calculateEventHeight(segment)"
                        [style.top.px]="calculateEventTop(segment, slot.time)">
                        {{ moving?.refusal ?? formatTime(segment.item.start) + ' - ' + formatTime(segment.item.end) }}
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </div>
    </div>
    `,
  styles: [`
    .timeline-view {
      width: 100%;
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      position: relative;
      min-height: 0; /* Critical for flex child to constrain height */
    }

    .timeline-header {
      display: flex;
      border-bottom: 1px solid var(--beez-scheduler-border);
      background: var(--beez-scheduler-surface-muted);
      flex-shrink: 0;
      position: relative;
      z-index: 10;
      height: 80px;
    }

    .time-column {
      width: 80px;
      flex-shrink: 0;
    }

    .days-header {
      display: flex;
      flex: 1;
    }

    .day-header {
      flex: 1;
      box-sizing: border-box;
      min-width: 0; /* equal days, above their times, also in a narrow window */
      padding: 0.75rem 0.25rem;
      text-align: center;
      border-right: 1px solid var(--beez-scheduler-border);
    }

    .day-header:last-child {
      border-right: none;
    }

    .day-name {
      font-weight: 600;
      font-size: 14px;
      color: var(--beez-scheduler-text);
    }

    .day-number {
      font-size: 18px;
      font-weight: 500;
      margin-top: 4px;
      color: var(--beez-scheduler-text-muted);
    }

    /* Whole days and events of 24 hours or more. After three rows it scrolls, so the hours stay visible */
    .long-events {
      flex-shrink: 0;
      display: flex;
      max-height: 91px;
      overflow: hidden auto;
      border-bottom: 1px solid var(--beez-scheduler-border);
      background: var(--beez-scheduler-surface);
    }

    .long-events-label {
      flex: none;
      box-sizing: border-box;
      width: 80px;
      padding: 10px 8px 0 0;
      color: var(--beez-scheduler-text-muted);
      font-size: 12px;
      font-weight: 500;
      line-height: 1.2;
      text-align: right;
    }

    .long-events-bars {
      flex: 1;
      min-width: 0;
      display: grid;
      grid-auto-rows: 24px;
      row-gap: 3px;
      padding: 6px 0;
    }

    .long-event {
      position: relative;
      box-sizing: border-box;
      min-width: 0;
      margin: 0 2px;
      padding: 4px 8px;
      overflow: hidden;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;
      line-height: 16px;
      text-overflow: ellipsis;
      white-space: nowrap;
      cursor: pointer;
    }

    .long-event:hover {
      opacity: 0.8;
    }

    .long-event:focus-visible {
      outline: 2px solid var(--beez-scheduler-focus-ring);
      outline-offset: 1px;
    }

    /* Straight where it goes on in the week before or after */
    .long-event.continues-before {
      margin-left: 0;
      border-start-start-radius: 0;
      border-end-start-radius: 0;
    }

    .long-event.continues-after {
      margin-right: 0;
      border-start-end-radius: 0;
      border-end-end-radius: 0;
    }

    .long-event-time {
      font-weight: 400;
    }

    .timeline-body {
      flex: 1 1 auto;
      overflow-y: auto;
      overflow-x: hidden;
      scroll-behavior: smooth;
      min-height: 0; /* Critical for flex child to enable scrolling */
      max-height: calc(100vh - 200px); /* Fallback constraint */
    }
    
    .timeline-body::-webkit-scrollbar {
      width: 6px;
    }
    
    .timeline-body::-webkit-scrollbar-track {
      background: var(--beez-scheduler-surface-muted);
      border-radius: 3px;
    }
    
    .timeline-body::-webkit-scrollbar-thumb {
      background: var(--beez-scheduler-border);
      border-radius: 3px;
    }
    
    .timeline-body::-webkit-scrollbar-thumb:hover {
      background: var(--beez-scheduler-text-muted);
    }

    .time-slots {
      /* Content will naturally expand and be scrolled by parent */
      min-height: calc(48 * 60px); /* 48 slots * 60px = 2880px total height */
    }

    .time-slot {
      display: flex;
      min-height: 60px;
      border-bottom: 1px solid var(--beez-scheduler-surface-muted); /* Light border for 30-minute marks */
    }

    .time-slot:nth-child(even) {
      border-bottom: 1px solid var(--beez-scheduler-border); /* Darker border for hour marks (:00) */
    }

    .time-label {
      box-sizing: border-box; /* as wide as the space next to the day names, whatever the app's own styles are */
      width: 80px;
      padding: 8px;
      font-size: 12px;
      color: var(--beez-scheduler-text-muted);
      text-align: right;
      border-right: 1px solid var(--beez-scheduler-border);
      flex-shrink: 0;
      font-weight: 500;
      min-height: 20px; /* Ensure consistent height even when empty */
    }

    /* The half hours have no visible label, only one for screen readers */
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .slot-row {
      display: flex;
      flex: 1;
    }

    beez-icon {
      vertical-align: -0.125em;
    }

    .day-slot {
      user-select: none;
      flex: 1;
      box-sizing: border-box;
      min-width: 0;
      border-right: 1px solid var(--beez-scheduler-surface-muted);
      position: relative;
      cursor: pointer;
      transition: background-color 0.2s;
    }

    .day-slot:hover {
      background-color: var(--beez-scheduler-surface-muted);
    }

    .day-slot:last-child {
      border-right: none;
    }

    .day-slot.business-hour {
      background-color: var(--beez-scheduler-surface-muted);
    }

    .day-slot.current-time {
      background-color: var(--beez-scheduler-primary-soft);
    }

    .day-slot:focus {
      outline: none;
    }

    .day-slot:focus-visible {
      outline: 3px solid var(--beez-scheduler-primary);
      outline-offset: -3px;
      z-index: 2;
    }

    /* left and width come from the overlap layout, so events at the same time sit side by side */
    .event-block {
      position: absolute;
      box-sizing: border-box;
      border-radius: 4px;
      padding: 4px 8px;
      cursor: pointer;
      transition: opacity 0.2s;
      z-index: 1;
      border: 1px solid color-mix(in srgb, var(--beez-scheduler-shadow-color) 10%, transparent);
      overflow: hidden;
    }

    .event-block:hover {
      opacity: 0.8;
    }

    /* Events that the mouse can move */
    .event-block[aria-keyshortcuts],
    .long-event[aria-keyshortcuts] {
      cursor: grab;
      user-select: none;
    }

    :host-context(.is-dragging) .day-slot,
    :host-context(.is-dragging) .event-block,
    :host-context(.is-dragging) .long-event {
      cursor: grabbing;
    }

    /* The edge of an event, the lower one between the hours: the mouse pulls it to change the end */
    .resize-handle {
      position: absolute;
      right: 0;
      bottom: 0;
      left: 0;
      height: 8px;
      cursor: ns-resize;
    }

    .resize-handle::after {
      content: '';
      position: absolute;
      bottom: 2px;
      left: calc(50% - 12px);
      width: 24px;
      height: 3px;
      border-radius: 2px;
      background: currentColor;
      opacity: 0;
    }

    .long-event:hover .resize-handle::after,
    .long-event:focus .resize-handle::after,
    .event-block:hover .resize-handle::after,
    .event-block:focus .resize-handle::after {
      opacity: 0.9;
    }

    .long-event .resize-handle {
      top: 0;
      left: auto;
      width: 8px;
      height: auto;
      cursor: ew-resize;
    }

    .long-event .resize-handle::after {
      top: 6px;
      bottom: 6px;
      left: 3px;
      width: 3px;
      height: auto;
    }

    :host-context(.is-resizing-days) .long-event,
    :host-context(.is-resizing-days) .long-events-bars {
      cursor: ew-resize;
    }

    :host-context(.is-resizing) .day-slot,
    :host-context(.is-resizing) .event-block,
    :host-context(.is-resizing) .time-label {
      cursor: ns-resize;
    }

    /* An event that moves: pale in its old place, and a frame in the new one */
    .event-block.is-moving,
    .long-event.is-moving {
      opacity: 0.45;
    }

    .move-ghost {
      box-sizing: border-box;
      z-index: 3;
      overflow: hidden;
      padding: 2px 8px;
      border: 2px solid var(--beez-scheduler-primary);
      border-radius: 4px;
      background: var(--beez-scheduler-primary-soft);
      color: var(--beez-scheduler-text);
      font-size: 12px;
      font-weight: 600;
      line-height: 1.2;
      pointer-events: none;
    }

    .move-ghost.refused {
      border-color: var(--beez-scheduler-error);
      border-style: dashed;
      background: var(--beez-scheduler-error-soft);
      color: var(--beez-scheduler-error);
    }

    .day-slot .move-ghost {
      position: absolute;
      left: 2px;
      width: calc(100% - 4px);
    }

    .long-events-bars .move-ghost {
      margin: 0 2px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .event-block:focus-visible {
      outline: 2px solid var(--beez-scheduler-focus-ring);
      outline-offset: 1px;
      z-index: 2;
    }

    .event-title {
      font-weight: 500;
      font-size: 12px;
      line-height: 1.2;
      margin-bottom: 2px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .event-time {
      font-size: 11px;
      line-height: 1.2;
    }

    @media (max-width: 768px) {
      .time-column {
        width: 60px;
      }
      
      .long-events-label {
        width: 60px;
        font-size: 10px;
      }

      .time-label {
        width: 60px;
        font-size: 10px;
      }
      
      .day-header {
        padding: 0.5rem 0.125rem;
      }
      
      .day-name {
        font-size: 12px;
      }
      
      .day-number {
        font-size: 16px;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TimelineViewComponent implements OnInit, OnChanges, AfterViewInit, AfterViewChecked {
  /** Adds the theme variables to the page once (decisions 17 and 19). */
  private readonly themeInstalled = installSchedulerTheme();

  @Input() currentDate: Date = new Date();
  @Input() events: readonly SchedulerEvent[] = [];
  readonly isRepeating = isRepeating;
  @Input() viewType: 'week' | 'day' = 'week';
  /** The day a week starts on: 0 is Sunday, 1 is Monday. */
  @Input() firstDayOfWeek: WeekStart = 0;
  /** The event that moves, in the place it would get. */
  @Input() moving: MovingEvent | null = null;
  /** The user can move events that are not locked. */
  @Input() canMove = false;
  @Input() slotDuration: number = 30; // minutes
  /** Highlighted hours; `days` are the days of the week that have them (Monday to Friday by default). */
  @Input() businessHours: { start: string; end: string; days?: readonly number[] } = { start: '09:00', end: '17:00' };

  /** A time was chosen: one click, or Space. */
  @Output() slotClick = new EventEmitter<{ date: Date; time: string }>();
  @Output() slotDoubleClick = new EventEmitter<{ date: Date; time: string }>();
  /** An event was clicked, or opened with Enter or Space. */
  @Output() eventClick = new EventEmitter<SchedulerEvent>();
  @Output() eventDoubleClick = new EventEmitter<SchedulerEvent>();
  /**
   * Emitted when keyboard navigation moves focus to a day outside the days shown.
   * The parent should show that day or week by updating `currentDate`.
   */
  @Output() navigateToDate = new EventEmitter<Date>();

  @ViewChild('timelineBody', { static: false }) timelineBody!: ElementRef<HTMLDivElement>;
  @ViewChild('slotsGrid', { static: false }) slotsGrid?: ElementRef<HTMLElement>;

  /** The one slot in the Tab order, with the events that start in it (roving tabindex): a day, compared by value, and a slot index. */
  focusedDate: Date = startOfDay(new Date());
  focusedSlotIndex = 0;
  private focusInitialised = false;
  /** True when browser focus should move to the focused slot once it is rendered. */
  private pendingFocus = false;

  private revealedMove: MovingEvent | null = null;

  /** Whole days and events of 24 hours or more, as bars above the hours. */
  longEvents: LongEventBar<SchedulerEvent>[] = [];
  /** The long event in the Tab order, when it is still shown (otherwise the first). */
  focusedLongEventId: string | null = null;

  days: { date: Date }[] = [];
  timeSlots: { time: string; label: string }[] = [];

  // Performance optimization: Cache for event calculations
  private eventSlotCache = new Map<string, SchedulerEvent[]>();
  private lastUpdateTime = 0;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.generateDays();
    this.generateTimeSlots();
    this.keepFocusInView();
  }

  ngAfterViewChecked(): void {
    // With the keyboard, the new place stays in the part of the hours that is visible. The mouse scrolls by itself.
    if (this.moving?.by === 'keyboard' && this.moving !== this.revealedMove) {
      this.revealedMove = this.moving;
      const ghost = this.slotsGrid?.nativeElement.querySelector<HTMLElement>('.move-ghost');
      if (ghost) {
        this.revealSlot(ghost);
      }
    }
    // Move browser focus only after Angular has rendered the target slot.
    if (!this.pendingFocus || !this.isDayShown(this.focusedDate)) {
      return;
    }
    const slot = this.slotsGrid?.nativeElement.querySelector<HTMLElement>(
      `[data-slot="${this.slotKey(this.focusedDate, this.focusedSlotIndex)}"]`
    );
    if (slot) {
      this.pendingFocus = false;
      if (document.activeElement !== slot) {
        // The body uses smooth scrolling; reveal the slot instantly so focus and view stay in step.
        slot.focus({ preventScroll: true });
      }
      this.revealSlot(slot);
    }
  }

  /** Scrolls the timeline just enough to show a slot or a new place, without animation. */
  private revealSlot(slot: HTMLElement): void {
    const body = this.timelineBody?.nativeElement;
    if (!body) {
      return;
    }
    const slotRect = slot.getBoundingClientRect();
    const bodyRect = body.getBoundingClientRect();
    if (slotRect.top < bodyRect.top) {
      body.scrollTo({ top: body.scrollTop - (bodyRect.top - slotRect.top), behavior: 'instant' });
    } else if (slotRect.bottom > bodyRect.bottom) {
      body.scrollTo({ top: body.scrollTop + (slotRect.bottom - bodyRect.bottom), behavior: 'instant' });
    }
  }

  ngAfterViewInit(): void {
    // Scroll to current hour after the view is rendered
    this.scrollToCurrentHour();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Optimize: Only regenerate when necessary
    if (changes['currentDate'] || changes['viewType'] || changes['slotDuration'] || changes['firstDayOfWeek']) {
      this.generateDays();
      this.generateTimeSlots();
      this.keepFocusInView();
      
      // Scroll to current hour when view type changes (e.g., switching to week view)
      if (changes['viewType'] && this.timelineBody) {
        // Use setTimeout to ensure DOM is updated
        setTimeout(() => this.scrollToCurrentHour(), 100);
      }
    }
    
    // Clear cache when events change
    if (changes['events'] || changes['currentDate'] || changes['viewType'] || changes['firstDayOfWeek']) {
      this.placementCache.clear();
      this.longEvents = layoutLongEvents(this.events, this.days.map(d => d.date));
    }
    if (changes['events']) {
      this.eventSlotCache.clear();
    }
  }

  // Long events

  get longEventFocusTarget(): LongEventBar<SchedulerEvent> | undefined {
    return this.longEvents.find(bar => bar.item.id === this.focusedLongEventId) ?? this.longEvents[0];
  }

  getLongEventsLabel(): string {
    return longEventsLabel(this.longEvents.length);
  }

  getLongEventAriaLabel(event: SchedulerEvent): string {
    return longEventLabel(event);
  }

  longEventTimes(bar: LongEventBar<SchedulerEvent>): { start: string; end: string } {
    return longEventTimes(bar.item, bar);
  }

  /** The arrows, Home and End move between long events; Enter and Space open one. */
  onLongEventKeyDown(event: SchedulerEvent, index: number, keyEvent: KeyboardEvent): void {
    if (eventKeyAction(keyEvent) === 'open') {
      keyEvent.preventDefault();
      this.eventClick.emit(event);
      return;
    }
    const next = nextBarFocus(index, this.longEvents.length, keyEvent);
    if (next !== null) {
      keyEvent.preventDefault();
      const bars = (keyEvent.currentTarget as HTMLElement).parentElement;
      bars?.querySelectorAll<HTMLElement>('[data-event-id]')[next]?.focus();
    }
  }

  // Keyboard navigation

  /**
   * Keyboard handling for the time grid: Up/Down move by slot, Left/Right by day,
   * Home/End to the first or last day shown, Ctrl+Home/End to the first or last slot,
   * Page Up/Down to the previous or next week (or day), Enter adds an event, and Space selects.
   */
  onGridKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target?.classList.contains('day-slot')) {
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      this.onSlotDoubleClick(new Date(this.focusedDate), this.focusedTime);
      return;
    }

    if (event.key === ' ') {
      event.preventDefault();
      this.onSlotClick(new Date(this.focusedDate), this.focusedTime);
      return;
    }

    const move = nextTimelineFocus(
      { date: this.focusedDate, slotIndex: this.focusedSlotIndex },
      event,
      { view: this.viewType, days: this.days.map(d => d.date), slotCount: this.timeSlots.length }
    );
    if (!move) {
      return;
    }
    event.preventDefault();
    this.moveFocusTo(move.date, move.slotIndex, move.periodChanged);
  }

  /** The time of the slot in the Tab order, as `HH:mm`. */
  get focusedTime(): string {
    return this.timeSlots[this.focusedSlotIndex].time;
  }

  private moveFocusTo(date: Date, slotIndex: number, periodChanged: boolean): void {
    this.focusedDate = startOfDay(date);
    this.focusedSlotIndex = slotIndex;
    this.pendingFocus = true;

    if (periodChanged) {
      if (this.navigateToDate.observed) {
        // The parent owns currentDate; it will pass the new week or day back in.
        this.navigateToDate.emit(new Date(this.focusedDate));
      } else {
        this.currentDate = new Date(this.focusedDate);
        this.generateDays();
      }
    }

    this.cdr.markForCheck();
  }

  /**
   * Keep the Tab stop on a day that is shown. The first time, start at the current
   * time if today is shown, otherwise at the start of business hours.
   */
  private keepFocusInView(): void {
    if (!this.days.length || !this.timeSlots.length) {
      return;
    }
    if (!this.focusInitialised) {
      this.focusInitialised = true;
      const now = new Date();
      if (this.isDayShown(now)) {
        this.focusedDate = startOfDay(now);
        this.focusedSlotIndex = this.slotIndexFor(now.getHours(), now.getMinutes());
      } else {
        const { hours, minutes } = parseTime(this.businessHours.start);
        this.focusedDate = startOfDay(this.days[0].date);
        this.focusedSlotIndex = this.slotIndexFor(hours, minutes);
      }
      return;
    }
    // Keep the same weekday and time when the toolbar changes week.
    const focus = timelineFocusAfterChange(
      { date: this.focusedDate, slotIndex: this.focusedSlotIndex },
      this.days.map(d => d.date),
      this.timeSlots.length
    );
    this.focusedDate = focus.date;
    this.focusedSlotIndex = focus.slotIndex;
  }

  isFocusTarget(date: Date, slotIndex: number): boolean {
    return slotIndex === this.focusedSlotIndex && isSameDay(date, this.focusedDate);
  }

  /** Keeps the Tab stop on the slot the user clicked or tabbed to, or whose event has focus. */
  onSlotFocus(date: Date, slotIndex: number): void {
    if (!this.isFocusTarget(date, slotIndex)) {
      this.focusedDate = startOfDay(date);
      this.focusedSlotIndex = slotIndex;
      this.cdr.markForCheck();
    }
  }

  slotKey(date: Date, slotIndex: number): string {
    return `${dateKey(date)}-${slotIndex}`;
  }

  getGridAriaLabel(): string {
    return timelineGridLabel(this.viewType);
  }

  getSlotTimeLabel(time: string): string {
    return formatSlotTime(this.minutesOf(time));
  }

  getSlotAriaLabel(date: Date, time: string): string {
    return slotLabel(date, this.minutesOf(time), this.getSegmentsStartingInSlot(date, time).map(segment => segment.item.title));
  }

  getEventAriaLabel(event: SchedulerEvent): string {
    return eventLabel(event);
  }

  /** Minutes since midnight for an `HH:mm` slot time. */
  private minutesOf(time: string): number {
    const { hours, minutes } = parseTime(time);
    return hours * 60 + minutes;
  }

  private slotIndexFor(hours: number, minutes: number): number {
    return Math.min(slotIndexAt(hours, minutes, this.slotDuration), this.timeSlots.length - 1);
  }

  private isDayShown(date: Date): boolean {
    return isDayShown(this.days.map(d => d.date), date);
  }

  private generateDays(): void {
    this.days = timelineDays(this.currentDate, this.viewType, this.firstDayOfWeek).map(date => ({ date }));
  }

  private generateTimeSlots(): void {
    this.timeSlots = timeSlots(this.slotDuration).map(slot => ({
      time: slot.time,
      label: formatHourLabel(slot.minutes)
    }));
  }

  /** Each day's events between the hours, with their side-by-side placement (from the core). */
  private readonly placementCache = new Map<string, Map<DaySegment<SchedulerEvent>, OverlapPlacement<DaySegment<SchedulerEvent>>>>();

  private placementsOf(date: Date): Map<DaySegment<SchedulerEvent>, OverlapPlacement<DaySegment<SchedulerEvent>>> {
    const key = dateKey(date);
    let day = this.placementCache.get(key);
    if (!day) {
      day = new Map(layoutOverlaps(daySegments(this.events, date)).map(placement => [placement.item, placement]));
      this.placementCache.set(key, day);
    }
    return day;
  }

  /** Where an event starts across its day column: events at the same time sit side by side. */
  eventLeft(segment: DaySegment<SchedulerEvent>, date: Date): string {
    const { column, columns } = this.placementsOf(date).get(segment)!;
    return `calc(${(column / columns) * 100}% + 2px)`;
  }

  eventWidth(segment: DaySegment<SchedulerEvent>, date: Date): string {
    const { columns } = this.placementsOf(date).get(segment)!;
    return `calc(${100 / columns}% - 4px)`;
  }

  getEventsForSlot(date: Date, time: string): SchedulerEvent[] {
    return itemsInSlot(this.events, date, this.minutesOf(time), this.slotDuration);
  }

  /** The events drawn in a slot, each cut to the day: a night shift has a part on both days. */
  getSegmentsStartingInSlot(date: Date, time: string): DaySegment<SchedulerEvent>[] {
    return itemsStartingInSlot(Array.from(this.placementsOf(date).keys()), date, this.minutesOf(time), this.slotDuration);
  }

  /** The part where the event ends: not the first day of one that goes past midnight. */
  isLastPart(segment: DaySegment<SchedulerEvent>): boolean {
    return segment.end.getTime() === new Date(segment.item.end).getTime();
  }

  /** The parts of the moving event's new place, drawn in the slot they start in. */
  getGhostsStartingInSlot(date: Date, time: string): DaySegment<SchedulerEvent>[] {
    return this.moving ? itemsStartingInSlot(daySegments([this.moving.event], date), date, this.minutesOf(time), this.slotDuration) : [];
  }

  /** The new place of a long event that moves, in the row it has now. */
  get longGhost(): LongEventBar<SchedulerEvent> | null {
    const bar = this.moving && layoutLongEvents([this.moving.event], this.days.map(d => d.date))[0];
    return bar ? { ...bar, row: this.longEvents.find(other => other.item.id === bar.item.id)?.row ?? 0 } : null;
  }

  calculateEventHeight(segment: DaySegment<SchedulerEvent>): number {
    return eventBox(segment, 0, this.slotDuration).height;
  }

  calculateEventTop(segment: DaySegment<SchedulerEvent>, slotTime: string): number {
    return eventBox(segment, this.minutesOf(slotTime), this.slotDuration).top;
  }

  isBusinessHour(date: Date, time: string): boolean {
    return isBusinessSlot(date, this.minutesOf(time), this.businessHours);
  }

  isCurrentTime(date: Date, time: string): boolean {
    return isCurrentSlot(date, this.minutesOf(time), this.slotDuration);
  }

  getDayName(date: Date): string {
    return formatWeekdayShort(date);
  }

  onSlotClick(date: Date, time: string, mouseEvent?: MouseEvent): void {
    // The second click of a double-click is not another choice.
    if (mouseEvent && mouseEvent.detail > 1) {
      return;
    }
    this.slotClick.emit({ date, time });
  }

  onSlotDoubleClick(date: Date, time: string): void {
    this.slotDoubleClick.emit({ date, time });
  }

  onEventClick(event: SchedulerEvent, mouseEvent: Event): void {
    mouseEvent.stopPropagation();
    this.eventClick.emit(event);
  }

  /** Keys on a focused event: Enter and Space open it, Escape goes back to its time slot. */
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

  private scrollToCurrentHour(): void {
    if (!this.timelineBody?.nativeElement) {
      return;
    }

    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    
    // Calculate which slot index corresponds to the current time
    // Each hour has 2 slots (30-minute intervals), so:
    // Hour 0 = slots 0,1; Hour 1 = slots 2,3; etc.
    const slotsPerHour = 60 / this.slotDuration; // Should be 2 for 30-minute intervals
    const currentSlotIndex = (currentHour * slotsPerHour) + Math.floor(currentMinute / this.slotDuration);
    
    // Each slot is 60px high
    const slotHeight = 60;
    const scrollPosition = currentSlotIndex * slotHeight;
    
    // Offset to center the current hour in the view (show some hours above)
    const viewportHeight = this.timelineBody.nativeElement.clientHeight;
    const offsetPosition = Math.max(0, scrollPosition - (viewportHeight / 3));
    
    // Smooth scroll to the calculated position
    this.timelineBody.nativeElement.scrollTo({
      top: offsetPosition,
      behavior: 'smooth'
    });
  }

  // Performance: TrackBy functions for better DOM reuse
  trackByDay(index: number, day: { date: Date }): string {
    return day.date.toISOString();
  }

  trackBySlot(index: number, slot: { time: string; label: string }): string {
    return slot.time;
  }

  trackByEvent(index: number, event: SchedulerEvent): string {
    return event.id || `${event.title}-${event.start.getTime()}`;
  }
}
