import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnInit, AfterViewInit, OnDestroy, ElementRef, ViewChild, inject, DOCUMENT } from '@angular/core';

import { FormsModule } from '@angular/forms';

// PrimeNG imports

import { SchedulerEvent } from '../../models/event.model';
import { SchedulerConfig } from '../../models/scheduler-config.model';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';

// Accessibility services
import { AccessibilityService } from '../../services/accessibility.service';
import { FocusManagementService } from '../../services/focus-management.service';
import { AnnouncementService } from '../../services/announcement.service';
import { KeyboardNavigationService } from '../../services/keyboard-navigation.service';
import {
  ChangeAnswer, Period, RepeatDraft, RepeatIssue, SeriesScope, ValidationIssue, WeekStart, changeRefusal, changeSeries, eventPlaceLabel, fromRepeatDraft, isEventValid, isSamePeriod,
  repeatSentence, roundToNearestMinutes, toRepeatDraft, validateEvent, validateRepeat, validationAnnouncement
} from '@beez365/scheduler-core';
import { SeriesDialogComponent } from './series-dialog.component';
import { RepeatFieldsComponent } from './repeat-fields.component';
import { installSchedulerTheme } from '../../theme/scheduler-theme';
import { BeezButtonComponent, BeezDialogComponent, BeezIconComponent } from '../../ui';

@Component({
  selector: 'app-event-dialog',
  standalone: true,
  imports: [
    FormsModule,
    BeezDialogComponent,
    BeezButtonComponent,
    BeezIconComponent,
    ConfirmationDialogComponent,
    RepeatFieldsComponent,
    SeriesDialogComponent
],
  template: `
    <beez-dialog
      [visible]="visible"
      [header]="isLocked ? 'Event' : isEditMode ? 'Edit Event' : 'Create Event'"
      width="550px"
      [describedBy]="validationErrors.length > 0 ? errorsId : null"
      [attr.id]="dialogId"
      (opened)="onDialogShow()"
      (closed)="onDialogHide()">
    
      @if (eventData && isLocked) {
        <div class="event-form">
          <div class="form-section">
            <h4 class="section-title">{{ eventData.title }}</h4>
            <div>{{ getPlaceLabel() }}</div>
            @if (series?.repeat) {
              <div><beez-icon name="repeat" /> {{ seriesSentence }}</div>
            }
            @if (eventData.description) {
              <div>{{ eventData.description }}</div>
            }
          </div>
          <p class="theme-colours-note">This event is locked. It can not be changed here.</p>
        </div>
      } @else if (eventData) {
        <div class="event-form" #dialogContent>
          <!-- Title and Description Section -->
          <div class="form-section">
            <div class="field">
              <label for="title">Title *</label>
              <input
                #titleInput
                id="title"
                autofocus
                [(ngModel)]="eventData.title"
                placeholder="Event title"
                [attr.aria-required]="'true'"
                [attr.aria-invalid]="hasFieldError('title')"
                [attr.aria-describedby]="hasFieldError('title') ? errorsId : null"
                class="text-input" />
            </div>
            <div class="field">
              <label for="description">Description</label>
              <textarea
                id="description"
                [(ngModel)]="eventData.description"
                placeholder="Event description"
                rows="2"
                [attr.aria-describedby]="hasFieldError('description') ? errorsId : null"
                [attr.aria-invalid]="hasFieldError('description')"
                class="text-input textarea-field">
              </textarea>
            </div>
          </div>
          <!-- Date and Time Section -->
          <div class="form-section">
            <div class="date-type-toggle">
              <button
                type="button"
                class="toggle-button"
                [class.active]="!eventData.allDay"
                (click)="setEventType(false)">
                <beez-icon name="clock" />
                Timed Event
              </button>
              <button
                type="button"
                class="toggle-button"
                [class.active]="eventData.allDay"
                (click)="setEventType(true)">
                <beez-icon name="calendar" />
                All Day
              </button>
            </div>
            <!-- Timed Event Controls -->
            @if (!eventData.allDay) {
              <div class="date-controls">
                <div class="datetime-grid">
                  <div class="datetime-row">
                    <label class="row-label">Start</label>
                    <div class="field">
                      <input
                        id="startDate"
                        type="date"
                        [(ngModel)]="startDateOnly"
                        (change)="onStartDateOnlyChange($event)"
                        [attr.aria-required]="'true'"
                        [attr.aria-invalid]="hasFieldError('start')"
                        [attr.aria-describedby]="hasFieldError('start') ? errorsId : null"
                        class="date-input" />
                    </div>
                    <div class="field">
                      <input
                        id="startTime"
                        type="time"
                        [(ngModel)]="startTimeOnly"
                        (change)="onStartTimeOnlyChange($event)"
                        [attr.aria-required]="'true'"
                        [attr.aria-invalid]="hasFieldError('start')"
                        [attr.aria-describedby]="hasFieldError('start') ? errorsId : null"
                        class="time-input" />
                    </div>
                  </div>
                  <div class="datetime-row">
                    <label class="row-label">End</label>
                    <div class="field">
                      <input
                        id="endDate"
                        type="date"
                        [(ngModel)]="endDateOnly"
                        (change)="onEndDateOnlyChange($event)"
                        [attr.aria-required]="'true'"
                        [attr.aria-invalid]="hasFieldError('end')"
                        [attr.aria-describedby]="hasFieldError('end') ? errorsId : null"
                        class="date-input" />
                    </div>
                    <div class="field">
                      <input
                        id="endTime"
                        type="time"
                        [(ngModel)]="endTimeOnly"
                        (change)="onEndTimeOnlyChange($event)"
                        [attr.aria-required]="'true'"
                        [attr.aria-invalid]="hasFieldError('end')"
                        [attr.aria-describedby]="hasFieldError('end') ? errorsId : null"
                        class="time-input" />
                    </div>
                  </div>
                </div>
              </div>
            }
            <!-- All Day Event Controls -->
            @if (eventData && eventData.allDay) {
              <div class="date-controls">
                <div class="allday-grid">
                  <div class="field">
                    <label for="allDayStartDate">Start Date *</label>
                    <input
                      id="allDayStartDate"
                      type="date"
                      [(ngModel)]="startDateOnly"
                      (change)="onStartDateOnlyChange($event)"
                      [attr.aria-required]="'true'"
                      [attr.aria-invalid]="hasFieldError('start')"
                      [attr.aria-describedby]="hasFieldError('start') ? errorsId : null"
                      class="date-input" />
                  </div>
                  <div class="field">
                    <label for="allDayEndDate">End Date *</label>
                    <input
                      id="allDayEndDate"
                      type="date"
                      [(ngModel)]="endDateOnly"
                      (change)="onEndDateOnlyChange($event)"
                      [attr.aria-required]="'true'"
                      [attr.aria-invalid]="hasFieldError('end')"
                      [attr.aria-describedby]="hasFieldError('end') ? errorsId : null"
                      class="date-input" />
                  </div>
                </div>
              </div>
            }
          </div>
          <!-- An event that was changed alone does not repeat itself. -->
          @if (series || !eventData.seriesId) {
            <div class="form-section">
              <app-repeat-fields [(draft)]="repeat" [start]="ruleStart" [weekStart]="weekStart" [issues]="repeatIssues" [errorsId]="errorsId"
                [sentence]="repeatText" />
            </div>
          }
          <!-- Colors Section -->
          <div class="form-section">
            <h4 class="section-title">Appearance</h4>
            <div class="color-grid">
              <div class="color-field">
                <label for="backgroundColor">Background</label>
                <input
                  id="backgroundColor"
                  type="color"
                  [ngModel]="eventData.backgroundColor || themeEventColours.background"
                  (ngModelChange)="eventData.backgroundColor = $event"
                  [attr.aria-label]="'Event background color'"
                  class="color-input" />
              </div>
              <div class="color-field">
                <label for="textColor">Text Color</label>
                <input
                  id="textColor"
                  type="color"
                  [ngModel]="eventData.textColor || themeEventColours.text"
                  (ngModelChange)="eventData.textColor = $event"
                  [attr.aria-label]="'Event text color'"
                  class="color-input" />
              </div>
            </div>
            @if (eventData.backgroundColor || eventData.textColor) {
              <button beezButton variant="text" size="small" class="theme-colours-button" (click)="useThemeColours()">
                Use theme colours
              </button>
            } @else {
              <p class="theme-colours-note">Uses the theme's colours. Pick a colour to give this event its own.</p>
            }
          </div>
          @if (validationErrors.length > 0) {
            <div class="validation-errors"
              [attr.id]="errorsId"
              role="alert"
              aria-live="polite">
              @for (error of validationErrors; track error) {
                <div class="error-message">
                  {{ error }}
                </div>
              }
            </div>
          }
        </div>
      }
    
      <div beezDialogFooter class="dialog-footer">
        @if (isEditMode && !isLocked) {
          <button beezButton variant="danger" class="delete-button" (click)="confirmDelete()" [disabled]="isSaving || isDeleting">
            <beez-icon [name]="isDeleting ? 'spinner' : 'trash'" />
            Delete
          </button>
        }

        <div class="footer-actions">
          <button beezButton variant="outlined" (click)="onClose()" [disabled]="isSaving || isDeleting">
            <beez-icon name="close" />
            {{ isLocked ? 'Close' : 'Cancel' }}
          </button>
          @if (!isLocked) {
            <button beezButton variant="primary" (click)="onSave()" [disabled]="isSaving || isDeleting">
              <beez-icon [name]="isSaving ? 'spinner' : 'check'" />
              Save
            </button>
          }
        </div>
      </div>
    </beez-dialog>
    
    <app-series-dialog
      [visible]="!!series && (!!changing || showConfirmDialog)"
      [series]="series"
      [event]="event"
      [changed]="changing"
      (confirm)="onSeriesConfirm($event)"
      (cancel)="onSeriesCancel()" />

    <!-- Enhanced Confirmation Dialog -->
    <lib-confirmation-dialog
      [visible]="showConfirmDialog && !series"
      [eventData]="eventData"
      title="Delete Event"
      message="Are you sure you want to delete this event?"
      (confirm)="onConfirmDelete()"
      (cancel)="onCancelDelete()">
    </lib-confirmation-dialog>
    `,
  styles: [`
    .theme-colours-note {
      margin: 0.5rem 0 0;
      font-size: 0.8125rem;
      color: var(--beez-scheduler-text-muted);
    }

    .theme-colours-button {
      margin-top: 0.5rem;
    }

    .event-form {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .form-section {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      background: var(--beez-scheduler-surface-muted);
      padding: 1rem;
      border-radius: 6px;
      border: 1px solid var(--beez-scheduler-border);
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .field label {
      font-weight: 600;
      color: var(--beez-scheduler-text);
      font-size: 0.875rem;
    }

    .checkbox-field {
      flex-direction: row;
      align-items: center;
      gap: 0.75rem;
    }

    .section-title {
      margin: 0 0 0.5rem 0;
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--beez-scheduler-text);
      border-bottom: 1px solid var(--beez-scheduler-border);
      padding-bottom: 0.5rem;
    }

    .date-type-toggle {
      display: flex;
      gap: 0.25rem;
      margin-bottom: 1rem;
      background: var(--beez-scheduler-surface-muted);
      padding: 0.25rem;
      border-radius: 6px;
      border: 1px solid var(--beez-scheduler-border);
      width: fit-content;
    }

    .toggle-button {
      padding: 0.5rem 0.75rem;
      border: none;
      background: transparent;
      color: var(--beez-scheduler-text-muted);
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.8rem;
      font-weight: 500;
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.375rem;
      white-space: nowrap;
      min-width: 100px;
    }

    .toggle-button:hover {
      background: var(--beez-scheduler-border);
      color: var(--beez-scheduler-text);
    }

    .toggle-button.active {
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-primary);
      box-shadow: 0 1px 3px color-mix(in srgb, var(--beez-scheduler-shadow-color) 10%, transparent);
    }

    .toggle-button.active:hover {
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-primary-hover);
    }

    .toggle-button i {
      font-size: 0.875rem;
    }

    .date-controls {
      margin-top: 0.5rem;
    }

    .datetime-grid {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .datetime-row {
      display: grid;
      grid-template-columns: auto 2fr 1fr;
      gap: 0.75rem;
      align-items: end;
    }

    .row-label {
      font-weight: 600;
      color: var(--beez-scheduler-text);
      font-size: 0.875rem;
      align-self: center;
      min-width: 40px;
    }

    .allday-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }

    .color-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }

    .color-field {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .color-field label {
      font-weight: 600;
      color: var(--beez-scheduler-text);
      font-size: 0.875rem;
      min-width: 80px;
      flex-shrink: 0;
    }

    .validation-errors {
      background-color: var(--beez-scheduler-error-soft);
      border: 1px solid var(--beez-scheduler-error);
      border-radius: 4px;
      padding: 0.75rem;
      margin-top: 0.5rem;
    }

    .error-message {
      color: var(--beez-scheduler-error);
      font-size: 0.875rem;
      margin-bottom: 0.25rem;
    }

    .error-message:last-child {
      margin-bottom: 0;
    }

    .dialog-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
    }

    .footer-actions {
      display: flex;
      gap: 0.75rem;
      align-items: center;
      margin-left: auto;
    }

    /* Input Styling */
    .text-input {
      box-sizing: border-box;
      width: 100%;
      padding: 0.75rem;
      border: 1px solid var(--beez-scheduler-border);
      border-radius: 4px;
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-text);
      font: inherit;
      font-size: 0.875rem;
      transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
    }

    .text-input:focus {
      outline: none;
      border-color: var(--beez-scheduler-primary);
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--beez-scheduler-primary) 20%, transparent);
    }

    .text-input[aria-invalid="true"] {
      border-color: var(--beez-scheduler-error);
    }

    .textarea-field {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid var(--beez-scheduler-border);
      border-radius: 4px;
      font-size: 0.875rem;
      font-family: inherit;
      transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
      resize: vertical;
      box-sizing: border-box;
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-text);
      line-height: 1.5;
      min-height: 2.5rem;
    }

    .textarea-field:focus {
      outline: none;
      border-color: var(--beez-scheduler-primary);
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--beez-scheduler-primary) 20%, transparent);
      background: var(--beez-scheduler-surface);
    }

    .textarea-field::placeholder {
      color: var(--beez-scheduler-text-muted);
      opacity: 1;
    }

    /* Input Field Styling */
    .date-input,
    .time-input,
    .color-input {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid var(--beez-scheduler-border);
      border-radius: 6px;
      font-size: 0.875rem;
      transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
      box-sizing: border-box;
      background: var(--beez-scheduler-surface);
      color: var(--beez-scheduler-text);
    }

    .date-input:focus,
    .time-input:focus,
    .color-input:focus {
      outline: none;
      border-color: var(--beez-scheduler-primary);
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--beez-scheduler-primary) 20%, transparent);
    }

    .time-input {
      font-family: 'SF Mono', Monaco, 'Cascadia Code', 'Roboto Mono', Consolas, 'Courier New', monospace;
      letter-spacing: 0.5px;
      background: linear-gradient(to right, var(--beez-scheduler-surface-muted) 0%, var(--beez-scheduler-surface) 100%);
      border-left: 3px solid var(--beez-scheduler-primary);
    }

    .time-input:focus {
      background: var(--beez-scheduler-surface);
      border-left-color: var(--beez-scheduler-primary);
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--beez-scheduler-primary) 20%, transparent), inset 2px 0 0 var(--beez-scheduler-primary);
    }

    .date-input::-webkit-calendar-picker-indicator,
    .time-input::-webkit-calendar-picker-indicator {
      cursor: pointer;
      opacity: 0.7;
    }

    .date-input::-webkit-calendar-picker-indicator:hover,
    .time-input::-webkit-calendar-picker-indicator:hover {
      opacity: 1;
    }

    .color-input {
      height: 40px;
      width: 60px;
      padding: 4px;
      cursor: pointer;
      flex-shrink: 0;
    }

    .color-input::-webkit-color-swatch-wrapper {
      padding: 0;
    }

    .color-input::-webkit-color-swatch {
      border: none;
      border-radius: 2px;
    }

    /* Responsive Design */
    @media (max-width: 768px) {
      .datetime-row {
        grid-template-columns: 1fr;
        gap: 0.5rem;
      }

      .row-label {
        font-weight: 700;
        margin-bottom: 0.25rem;
      }

      .allday-grid,
      .color-grid {
        grid-template-columns: 1fr;
      }

      .color-field {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
      }

      .color-field label {
        min-width: auto;
      }

      .color-input {
        width: 100%;
        max-width: 120px;
      }
      
      .dialog-footer {
        flex-direction: column;
        gap: 0.75rem;
      }
      
      .footer-actions {
        width: 100%;
        justify-content: flex-end;
      }

      .form-section {
        padding: 0.75rem;
      }

      .section-title {
        font-size: 0.9rem;
      }

      .toggle-button {
        font-size: 0.75rem;
        padding: 0.4rem 0.6rem;
        min-width: 85px;
      }

      .toggle-button i {
        font-size: 0.8rem;
      }

      .date-type-toggle {
        width: 100%;
        justify-content: center;
      }

      .event-form {
        gap: 1rem;
      }
    }

  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EventDialogComponent implements OnInit, AfterViewInit, OnDestroy {
  /** Adds the theme variables to the page once (decisions 17 and 19). */
  private readonly themeInstalled = installSchedulerTheme();
  private readonly document = inject(DOCUMENT);

  @ViewChild('dialogContent', { static: false }) dialogContent!: ElementRef;
  @ViewChild('titleInput', { static: false }) titleInput!: ElementRef;

  @Input() visible: boolean = false;
  @Input() isEditMode: boolean = false;
  @Input() event: SchedulerEvent | null = null;
  /** The event with the rule, when `event` is one of its series. */
  @Input() series: SchedulerEvent | null = null;
  @Input() weekStart: WeekStart = 0;
  @Input() defaultEventDuration: number = 30; // Default to 30 minutes if not provided

  /** Asked when a new or changed time is saved: see the scheduler's `allowChange`. */
  @Input() allowChange?: (event: SchedulerEvent, place: Period) => ChangeAnswer;

  @Output() save = new EventEmitter<SchedulerEvent>();
  @Output() delete = new EventEmitter<string>();
  /** An event of a series was changed or deleted, and what the user chose. */
  @Output() seriesSave = new EventEmitter<{ event: SchedulerEvent; scope: SeriesScope }>();
  @Output() seriesDelete = new EventEmitter<SeriesScope>();
  @Output() close = new EventEmitter<void>();

  eventData: SchedulerEvent | null = null;
  validationErrors: string[] = [];
  /** The issues behind `validationErrors`, with the fields each one is about. */
  private validationIssues: ValidationIssue[] = [];
  
  // Loading states for operations
  isSaving = false;
  isDeleting = false;
  
  // Confirmation dialog state
  showConfirmDialog = false;
  
  // Accessibility state
  private previouslyFocusedElement: HTMLElement | null = null;
  public dialogId = `event-dialog-${Math.random().toString(36).substring(2, 9)}`;
  public titleId = `event-title-${Math.random().toString(36).substring(2, 9)}`;
  public errorsId = `event-errors-${Math.random().toString(36).substring(2, 9)}`;
  
  // Separate date and time fields for better UX
  startDateOnly: string = '';
  startTimeOnly: string = '';
  endDateOnly: string = '';
  endTimeOnly: string = '';
  
  // Legacy datetime-local strings (for backward compatibility if needed)
  startDateString: string = '';
  endDateString: string = '';

  constructor(
    private accessibilityService: AccessibilityService,
    private focusManagementService: FocusManagementService,
    private announcementService: AnnouncementService,
    private keyboardNavigationService: KeyboardNavigationService
  ) {}

  ngOnInit(): void {
    // Initialize accessibility features
    this.setupAccessibility();
  }

  ngAfterViewInit(): void {
    // Setup focus management after view initialization
    if (this.visible) {
      this.setupDialogFocus();
    }
  }

  ngOnDestroy(): void {
    // Cleanup accessibility features
    this.cleanupAccessibility();
  }

  /**
   * Setup accessibility features for the dialog
   */
  private setupAccessibility(): void {
    // The announcement service sets up live regions automatically
    // No need to manually create them
  }

  /**
   * Cleanup accessibility resources
   */
  private cleanupAccessibility(): void {
    // Restore focus if needed
    if (this.previouslyFocusedElement) {
      this.focusManagementService.restoreFocus(this.previouslyFocusedElement);
      this.previouslyFocusedElement = null;
    }
  }

  /**
   * Handle dialog show event
   */
  onDialogShow(): void {
    // Store previously focused element
    this.previouslyFocusedElement = this.focusManagementService.saveFocus();
    
    // Setup focus management
    this.setupDialogFocus();
    
    // Announce dialog opening
    const dialogType = this.isEditMode ? 'Edit Event' : 'Create Event';
    this.announcementService.announce(`${dialogType} dialog opened`);
  }

  /**
   * Handle dialog hide event
   */
  onDialogHide(): void {
    // Announce dialog closing
    this.announcementService.announce('Dialog closed');
    
    // Restore focus to previously focused element
    this.cleanupAccessibility();
    
    // Call the original close handler
    this.onClose();
  }

  /**
   * Setup focus management for the dialog
   */
  private setupDialogFocus(): void {
    // Focus the first input field (title) after a short delay
    setTimeout(() => {
      if (this.titleInput?.nativeElement) {
        this.titleInput.nativeElement.focus();
      }
    }, 100);
  }

  /**
   * Check if a field has validation errors
   */
  hasFieldError(fieldName: string): boolean {
    return this.validationIssues.some(issue => (issue.fields as string[]).includes(fieldName));
  }


  /**
   * Announce validation errors to screen readers
   */
  private announceValidationErrors(): void {
    const message = validationAnnouncement([...this.validationIssues, ...this.repeatIssues]);
    if (message) {
      this.announcementService.announce(message);
    }
  }


  /**
   * The theme's event colours, as hex for the colour pickers. An event without
   * its own colours uses the theme's, so it follows light and dark mode.
   */
  themeEventColours = { background: '#7c3aed', text: '#ffffff' }; // theme-check: allow (picker fallback until the theme is read)

  /** Clears the event's own colours, so it uses the theme's again. */
  useThemeColours(): void {
    if (!this.eventData) {
      return;
    }
    const { backgroundColor, textColor, ...withoutColours } = this.eventData;
    this.eventData = withoutColours as SchedulerEvent;
  }

  private readThemeEventColours(): { background: string; text: string } {
    return {
      background: this.resolveColour('var(--beez-scheduler-event-background)') ?? this.themeEventColours.background,
      text: this.resolveColour('var(--beez-scheduler-event-text)') ?? this.themeEventColours.text
    };
  }

  /** Resolves a CSS colour, such as a theme variable, to `#rrggbb`; null when it cannot. */
  private resolveColour(cssColour: string): string | null {
    const document = this.document;
    if (!document?.body || typeof getComputedStyle !== 'function') {
      return null;
    }
    const probe = document.createElement('span');
    probe.style.color = cssColour;
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    const canvas = document.createElement('canvas').getContext?.('2d');
    if (!canvas || !resolved) {
      return null;
    }
    // The canvas turns any colour syntax (rgb, oklab, color()) into #rrggbb.
    canvas.fillStyle = '#000000'; // theme-check: allow (canvas reset)
    canvas.fillStyle = resolved;
    return /^#[0-9a-f]{6}$/i.test(canvas.fillStyle) ? canvas.fillStyle : null;
  }

  ngOnChanges(): void {
    this.themeEventColours = this.readThemeEventColours();
    
    if (this.event) {
      this.eventData = {
        ...this.event
      };
      this.updateDateStrings();
    } else if (this.visible) {
      // Create default event data if opening dialog without existing event
      const now = new Date();
      const roundedStart = this.roundToNearest30Minutes(now);
      const defaultEnd = new Date(roundedStart.getTime() + this.defaultEventDuration * 60 * 1000);
      
      this.eventData = {
        id: '',
        title: '',
        start: roundedStart,
        end: defaultEnd,
        description: '',
        allDay: false
      };
      this.updateDateStrings();
    }
    this.repeat = this.series ? toRepeatDraft(this.series.repeat, new Date(this.series.start)) : toRepeatDraft(this.eventData?.repeat);
    this.changing = null;
    this.validationErrors = [];
    this.validationIssues = [];
    this.repeatIssues = [];
  }

  private updateDateStrings(): void {
    if (this.eventData) {
      // Update separate date and time fields
      this.startDateOnly = this.dateToDateOnly(this.eventData.start);
      this.startTimeOnly = this.dateToTimeOnly(this.eventData.start);
      this.endDateOnly = this.dateToDateOnly(this.eventData.end);
      this.endTimeOnly = this.dateToTimeOnly(this.eventData.end);
      
      // Keep legacy fields for backward compatibility
      this.startDateString = this.dateToDateTimeLocal(this.eventData.start);
      this.endDateString = this.dateToDateTimeLocal(this.eventData.end);
    }
  }

  /** `yyyy-mm-ddTHH:mm` in local time; empty while the date or the time is not filled in. */
  private dateToDateTimeLocal(date: Date): string {
    const d = new Date(date);
    if (isNaN(d.getTime())) {
      return '';
    }
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  private dateToDateOnly(date: Date): string {
    return this.dateToDateTimeLocal(date).slice(0, 10);
  }

  private dateToTimeOnly(date: Date): string {
    return this.dateToDateTimeLocal(date).slice(11, 16);
  }

  private combineDateAndTime(dateStr: string, timeStr: string): Date {
    return new Date(`${dateStr}T${timeStr}`);
  }

  onStartDateChange(event: any): void {
    if (this.eventData) {
      this.eventData.start = new Date(event.target.value);
    }
  }

  onEndDateChange(event: any): void {
    if (this.eventData) {
      this.eventData.end = new Date(event.target.value);
    }
  }

  // New separate date/time handlers
  onStartDateOnlyChange(event: any): void {
    if (this.eventData) {
      this.eventData.start = this.combineDateAndTime(event.target.value, this.startTimeOnly);
      this.updateLegacyDateStrings();
    }
  }

  onStartTimeOnlyChange(event: any): void {
    if (this.eventData) {
      this.startTimeOnly = event.target.value;
      this.eventData.start = this.combineDateAndTime(this.startDateOnly, this.startTimeOnly);
      this.updateLegacyDateStrings();
    }
  }

  onEndDateOnlyChange(event: any): void {
    if (this.eventData) {
      this.eventData.end = this.combineDateAndTime(event.target.value, this.endTimeOnly);
      this.updateLegacyDateStrings();
    }
  }

  onEndTimeOnlyChange(event: any): void {
    if (this.eventData) {
      this.endTimeOnly = event.target.value;
      this.eventData.end = this.combineDateAndTime(this.endDateOnly, this.endTimeOnly);
      this.updateLegacyDateStrings();
    }
  }

  private updateLegacyDateStrings(): void {
    if (this.eventData) {
      this.startDateString = this.dateToDateTimeLocal(this.eventData.start);
      this.endDateString = this.dateToDateTimeLocal(this.eventData.end);
    }
  }

  onClose(): void {
    this.close.emit();
  }

  onSave(): void {
    
    if (this.eventData && this.validateEvent()) {
      if (this.series) {
        this.changing = this.withRule(this.eventData);
        return;
      }
      this.isSaving = true;
      
      try {
        
        // Announce save operation
        const action = this.isEditMode ? 'Updating' : 'Creating';
        this.announcementService.announce(`${action} event: ${this.eventData.title}`);
        
        this.save.emit(this.withRule(this.eventData));
        
        // Close the dialog after successful save
        this.onClose();
      } catch (error) {
        console.error('Error saving event:', error);
        this.announcementService.announce('Error saving event. Please try again.');
      } finally {
        this.isSaving = false;
      }
    }
  }

  confirmDelete(): void {
    if (!this.eventData) return;
    
    this.announcementService.announce(`Delete confirmation dialog opened for event: ${this.eventData.title}`);
    this.showConfirmDialog = true;
  }

  onConfirmDelete(): void {
    if (!this.eventData) return;
    
    this.showConfirmDialog = false;
    this.isDeleting = true;
    
    try {
      
      // Announce delete operation
      this.announcementService.announce(`Deleting event: ${this.eventData.title}`);
      
      this.delete.emit(this.eventData.id);
      
      // Close the dialog after successful delete
      this.onClose();
    } catch (error) {
      console.error('Error deleting event:', error);
      this.announcementService.announce('Error deleting event. Please try again.');
    } finally {
      this.isDeleting = false;
    }
  }

  onCancelDelete(): void {
    this.announcementService.announce('Delete operation cancelled');
    this.showConfirmDialog = false;
  }

  setEventType(isAllDay: boolean): void {
    if (!this.eventData) return;

    this.eventData.allDay = isAllDay;
    
    if (isAllDay) {
      // Convert to all-day event: set times to start and end of day
      // From the date fields: the times may not be filled in.
      const startDate = this.combineDateAndTime(this.startDateOnly, '00:00');
      const endDate = this.combineDateAndTime(this.endDateOnly, '00:00');
      
      this.eventData.start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate(), 0, 0, 0);
      this.eventData.end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59);
    } else {
      // Convert to timed event: set reasonable default times
      const startDate = new Date(this.eventData.start);
      const now = new Date();
      
      // If converting from all-day, set start time to current hour or 9 AM, whichever is later
      const defaultHour = Math.max(now.getHours(), 9);
      this.eventData.start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate(), defaultHour, 0, 0);
      this.eventData.end = new Date(this.eventData.start.getTime() + this.defaultEventDuration * 60 * 1000);
    }
    
    this.updateDateStrings();
  }

  private validateEvent(): boolean {
    this.validationIssues = validateEvent(this.eventData);
    this.repeatIssues = this.eventData ? validateRepeat(this.repeat, this.ruleStart) : [];
    this.validationErrors = [...this.validationIssues, ...this.repeatIssues].map(issue => issue.message);
    if (this.validationErrors.length > 0) {
      this.announceValidationErrors();
      return false;
    }
    const event = this.eventData;
    const isSameTime = this.isEditMode && !!this.event && !!event && isSamePeriod(this.event, event);
    const refusal = event && !isSameTime ? changeRefusal(this.allowChange?.(event, { start: event.start, end: event.end })) : null;
    if (refusal) {
      this.validationErrors = [refusal];
      this.announcementService.announce(refusal);
    }
    return !refusal;
  }

  repeat: RepeatDraft = toRepeatDraft();
  repeatIssues: RepeatIssue[] = [];
  /** An event of a series as it was changed, while the user chooses what to change. */
  changing: SchedulerEvent | null = null;

  /** The rule is that of the series, which begins with its first event. */
  get ruleStart(): Date | null {
    return this.series ? new Date(this.series.start) : this.eventData?.start ?? null;
  }

  private withRule({ repeat: previous, ...event }: SchedulerEvent): SchedulerEvent {
    const rule = fromRepeatDraft(this.repeat, this.ruleStart ?? event.start, previous);
    return rule ? { ...event, repeat: rule } : event;
  }

  onSeriesConfirm(scope: SeriesScope): void {
    const event = this.changing;
    this.onSeriesCancel();
    if (event) {
      this.seriesSave.emit({ event, scope });
    } else {
      this.seriesDelete.emit(scope);
    }
    this.onClose();
  }

  onSeriesCancel(): void {
    this.changing = null;
    this.showConfirmDialog = false;
  }

  /** The rule in words, while it can be read. */
  get repeatText(): string {
    const event = this.eventData;
    if (!event || validateEvent({ ...event, title: 'x' }).length || validateRepeat(this.repeat, this.ruleStart).length) {
      return '';
    }
    // For a series: as it is when all of it is changed.
    const changed = this.withRule(event);
    return repeatSentence(this.series ? changeSeries(this.series, changed, 'all', '').update[0] : changed);
  }

  get seriesSentence(): string {
    return this.series ? repeatSentence(this.series) : '';
  }

  /** The app has locked this event: people can read it, and nothing else. */
  get isLocked(): boolean {
    return this.isEditMode && this.event?.editable === false;
  }

  getPlaceLabel(): string {
    return this.eventData ? eventPlaceLabel(this.eventData) : '';
  }


  isValid(): boolean {
    return isEventValid(this.eventData);
  }


  /** Rounds to the nearest 30 minutes: 14:14 to 14:00, 14:15 to 14:30, 14:45 to 15:00. */
  private roundToNearest30Minutes(date: Date): Date {
    return roundToNearestMinutes(date, 30);
  }

}
