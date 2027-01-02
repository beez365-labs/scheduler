import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef, ViewChild, AfterViewInit, ElementRef } from '@angular/core';


// Import our scheduler component
import { SchedulerComponent, SchedulerEvent, SeriesChange, applySeriesChange, SchedulerOptions, ErrorHandlerService, ErrorType, NotificationService, SuccessType, BeezIconComponent } from '@beez365/scheduler-angular';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    SchedulerComponent,
    BeezIconComponent
],
  changeDetection: ChangeDetectionStrategy.OnPush, // Enable OnPush for better performance
  template: `
    <div class="demo-app">
      <header class="demo-header">
        <div class="header-content">
          <button class="drawer-toggle" (click)="toggleDrawer()" [attr.aria-label]="drawerOpen ? 'Close controls' : 'Open controls'">
            <span class="toggle-icon">{{ drawerOpen ? '←' : '→' }}</span>
          </button>
          <div class="header-text">
            <h1>Scheduler for Angular Demo</h1>
            <p>A lightweight, accessible scheduler for Angular</p>
          </div>
          <div class="scheme-switch" role="group" aria-label="Colour mode">
            @for (option of schemeOptions; track option.value) {
              <button type="button" class="scheme-option"
                [attr.aria-pressed]="colorScheme === option.value"
                (click)="setColorScheme(option.value)">{{ option.label }}</button>
            }
          </div>
        </div>
      </header>
    
      <div class="demo-layout">
        <!-- Left Drawer -->
        <aside class="demo-drawer" [class.open]="drawerOpen">
          <div class="drawer-content">
            <h3>Demo Controls</h3>
            <div class="duration-controls">
              <label>Default Event Duration:</label>
              <div class="button-group">
                <button class="demo-button" [class.active]="schedulerOptions.defaultEventDuration === 15" (click)="setDefaultDuration(15)">15 min</button>
                <button class="demo-button" [class.active]="schedulerOptions.defaultEventDuration === 30" (click)="setDefaultDuration(30)">30 min</button>
                <button class="demo-button" [class.active]="schedulerOptions.defaultEventDuration === 60" (click)="setDefaultDuration(60)">60 min</button>
              </div>
            </div>
            <div class="action-controls">
              <button class="demo-button full-width" type="button" (click)="addSampleEvents()" [disabled]="isAddingSampleEvents">
                <beez-icon [name]="isAddingSampleEvents ? 'spinner' : 'plus'" />
                Add Sample Events ({{ events.length }} current)
              </button>
              <button class="demo-button full-width" (click)="clearAllEvents()">Clear All Events</button>
              <button class="demo-button full-width" (click)="goToToday()">Go to Today</button>
    
              <!-- Error Testing Section -->
              <h4 style="margin: 1rem 0 0.5rem 0; color: var(--beez-scheduler-error);">Error Testing</h4>
              <div class="display-mode-controls">
                <label>Display Mode:</label>
                <div class="button-group">
                  <button class="demo-button" [class.active]="currentDisplayMode === 'inline'" (click)="setDisplayMode('inline')">Inline</button>
                  <button class="demo-button" [class.active]="currentDisplayMode === 'toast'" (click)="setDisplayMode('toast')">Toast</button>
                </div>
              </div>
              <button class="demo-button full-width error-test" (click)="testNetworkError()">Test Network Error</button>
              <button class="demo-button full-width error-test" (click)="testValidationError()">Test Validation Error</button>
              <button class="demo-button full-width error-test" (click)="testApplicationError()">Test Application Error</button>
              <button class="demo-button full-width error-test" (click)="testUnknownError()">Test Unknown Error</button>
    
              <!-- Success Testing Section -->
              <h4 style="margin: 1rem 0 0.5rem 0; color: var(--beez-scheduler-success);">Success Testing</h4>
              <button class="demo-button full-width success-test" (click)="testSuccessNotification()">Test Success Message</button>
              <button class="demo-button full-width info-test" (click)="testInfoNotification()">Test Info Message</button>
              <button class="demo-button full-width warning-test" (click)="testWarningNotification()">Test Warning Message</button>
            </div>
          </div>
        </aside>
    
        <!-- Main Content -->
        <main class="demo-content" #demoContent [class.drawer-open]="drawerOpen">
          <div class="scheduler-container">
            <beez-scheduler
              #scheduler
              [options]="schedulerOptions"
              [events]="events"
              [height]="schedulerHeight"
              [editable]="true"
              [selectable]="true"
              (eventClick)="onEventClick($event)"
              (eventUpdate)="onEventUpdate($event)"
              (eventDelete)="onEventDelete($event)"
              (seriesChange)="onSeriesChange($event)"
              (viewChange)="onViewChange($event)"
              (dateChange)="onDateChange($event)">
            </beez-scheduler>
          </div>
        </main>
      </div>
    
    </div>
    `,
  styles: [`
    .scheme-switch {
      display: inline-flex;
      margin-left: auto;
      padding: 0.1875rem;
      border: 1px solid color-mix(in srgb, #ffffff 35%, transparent);
      border-radius: 8px;
      gap: 0.125rem;
    }

    .scheme-option {
      padding: 0.375rem 0.75rem;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: #ffffff;
      font: inherit;
      font-size: 0.8125rem;
      cursor: pointer;
    }

    .scheme-option:hover {
      background: color-mix(in srgb, #ffffff 15%, transparent);
    }

    .scheme-option[aria-pressed="true"] {
      background: #ffffff;
      color: #374151;
      font-weight: 600;
    }

    .scheme-option:focus-visible {
      outline: 2px solid #ffffff;
      outline-offset: 2px;
    }

    .demo-app {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      margin: 0;
      padding: 0;
      height: calc(100vh - 40px); /* the body has 20px padding */
      display: flex;
      flex-direction: column;
    }

    .demo-header {
      background: #6b7280;
      color: white;
      padding: 0.5rem 1rem;
      flex-shrink: 0;
      z-index: 1000;
    }

    .header-content {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .drawer-toggle {
      background: rgba(255, 255, 255, 0.2);
      border: 1px solid rgba(255, 255, 255, 0.3);
      color: white;
      padding: 0.5rem;
      border-radius: 4px;
      cursor: pointer;
      transition: background-color 0.2s;
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .drawer-toggle:hover {
      background: rgba(255, 255, 255, 0.3);
    }

    .toggle-icon {
      font-size: 16px;
      font-weight: bold;
    }

    .header-text {
      flex: 1;
    }

    .demo-header h1 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 500;
    }

    .demo-header p {
      margin: 0;
      opacity: 0.9;
      font-size: 0.8rem;
    }

    .demo-layout {
      display: flex;
      flex: 1;
      overflow: hidden;
    }

    .demo-drawer {
      width: 280px;
      background: var(--beez-scheduler-surface-muted);
      border-right: 1px solid var(--beez-scheduler-border);
      transition: transform 0.3s ease;
      overflow-y: auto;
      flex-shrink: 0;
      transform: translateX(-100%);
    }

    .demo-drawer.open {
      transform: translateX(0);
    }

    .drawer-content {
      padding: 1.5rem;
    }

    .drawer-content h3 {
      margin: 0 0 1.5rem 0;
      color: var(--beez-scheduler-text);
      font-size: 1.1rem;
    }

    .demo-content {
      flex: 1;
      padding: 1rem;
      overflow: auto;
      transition: margin-left 0.3s ease;
    }

    .demo-content.drawer-open {
      margin-left: 0;
    }

    .scheduler-container {
      background: var(--beez-scheduler-surface);
      border-radius: 8px;
      box-shadow: var(--beez-scheduler-shadow);
      height: fit-content;
    }

    .duration-controls {
      margin-bottom: 2rem;
    }

    .duration-controls label {
      display: block;
      margin-bottom: 0.75rem;
      font-weight: 500;
      color: var(--beez-scheduler-text-muted);
      font-size: 0.9rem;
    }

    .display-mode-controls {
      margin-bottom: 1rem;
    }

    .display-mode-controls label {
      display: block;
      margin-bottom: 0.75rem;
      font-weight: 500;
      color: var(--beez-scheduler-text-muted);
      font-size: 0.9rem;
    }

    .button-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .action-controls {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .demo-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      background: #6b7280;
      color: white;
      border: none;
      padding: 0.75rem 1rem;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.9rem;
      font-weight: 500;
      transition: all 0.2s;
      text-align: center;
    }

    .demo-button:hover {
      background: #4b5563;
      transform: translateY(-1px);
    }

    .demo-button.active {
      background: #374151;
      box-shadow: 0 2px 8px rgba(55, 65, 81, 0.3);
    }

    .demo-button.full-width {
      width: 100%;
    }

    /* Demo Spinner Styles */
    .demo-custom-spinner {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.1);
      border-radius: 4px;
      z-index: 10;
    }

    .demo-custom-spinner i {
      font-size: 1.2rem !important;
      color: #ffffff !important;
      animation: demo-spin 1s linear infinite;
    }

    @keyframes demo-spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .demo-button.error-test {
      background: #dc2626;
      color: white;
    }

    .demo-button.error-test:hover {
      background: #b91c1c;
    }

    .demo-button.success-test {
      background: #16a085;
      color: white;
    }

    .demo-button.success-test:hover {
      background: #138d75;
    }

    .demo-button.info-test {
      background: #2980b9;
      color: white;
    }

    .demo-button.info-test:hover {
      background: #21618c;
    }

    .demo-button.warning-test {
      background: #f39c12;
      color: white;
    }

    .demo-button.warning-test:hover {
      background: #d68910;
    }

    @media (max-width: 768px) {
      /* Above the drawer, so the button that closes it can be reached */
      .demo-header {
        position: relative;
        z-index: 1002;
      }

      .demo-drawer {
        width: 260px;
        position: fixed;
        top: 0;
        left: 0;
        height: 100vh;
        z-index: 1001;
        padding-top: 60px; /* Account for header */
      }

      .demo-content {
        margin-left: 0 !important;
      }

      .drawer-toggle {
        display: flex;
      }
    }
  `]
})
export class AppComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('scheduler') scheduler!: SchedulerComponent;
  @ViewChild('demoContent') demoContent!: ElementRef<HTMLElement>;

  /** The scheduler's height: the space left in the window, measured in fitScheduler(). */
  schedulerHeight = '500px';
  private resizeObserver?: ResizeObserver;
  
  title = 'Scheduler for Angular Demo';
  drawerOpen = window.innerWidth > 768; // Open by default, except on a phone, where it covers the scheduler
  
  // Loading states for demo operations
  isAddingSampleEvents = false;

  constructor(
    private cdr: ChangeDetectorRef,
    private errorHandler: ErrorHandlerService,
    private notificationService: NotificationService
  ) {}

  schedulerOptions: Partial<SchedulerOptions> = {
    defaultEventDuration: 30, // Centralized 30-minute default duration
    businessHours: {
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '17:00'
    },
    firstDayOfWeek: 0
  };

  events: SchedulerEvent[] = [];
  currentDisplayMode: 'inline' | 'toast' = 'inline';

  /**
   * Light, dark, or follow the device. The demo sets the page's standard CSS
   * color-scheme; the scheduler's theme follows it (decision 19).
   */
  readonly schemeOptions = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'light dark', label: 'Device' },
  ] as const;
  colorScheme: 'light' | 'dark' | 'light dark' = 'light dark';

  setColorScheme(scheme: 'light' | 'dark' | 'light dark'): void {
    this.colorScheme = scheme;
    document.documentElement.style.colorScheme = scheme;
    try {
      localStorage.setItem('beez-demo-color-scheme', scheme);
    } catch {
      // Storage can be unavailable (private mode); the choice then lasts for this visit.
    }
    this.cdr.markForCheck();
  }

  ngOnInit(): void {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('beez-demo-color-scheme');
    } catch {
      saved = null;
    }
    const option = this.schemeOptions.find(o => o.value === saved);
    this.setColorScheme(option ? option.value : 'light dark');
    // One display mode for every message from the start, not only after the switch is clicked.
    this.errorHandler.setDisplayMode(this.currentDisplayMode);
    // Initialize with empty events array to show scheduler immediately
    console.log('AppComponent ngOnInit called', this.events.length);
    this.cdr.detectChanges();
  }

  ngAfterViewInit(): void {
    // Ensure scheduler is properly initialized after view init
    console.log('AppComponent ngAfterViewInit called', this.scheduler);
    this.fitScheduler();
    // Refit when the window, the drawer or the scheduler's toolbar changes size.
    this.resizeObserver = new ResizeObserver(() => this.fitScheduler());
    this.resizeObserver.observe(this.demoContent.nativeElement);
    const toolbar = this.demoContent.nativeElement.querySelector('.scheduler-toolbar');
    if (toolbar) this.resizeObserver.observe(toolbar);
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  /**
   * Gives the scheduler the height left under its toolbar, so every view fills the window:
   * week, day and list exactly, month at least (it grows to show every week). Never under 400px.
   */
  private fitScheduler(): void {
    const area = this.demoContent?.nativeElement;
    const content = area?.querySelector('.scheduler-content');
    if (!area || !content) return;
    const top = content.getBoundingClientRect().top - area.getBoundingClientRect().top + area.scrollTop;
    const paddingBottom = parseFloat(getComputedStyle(area).paddingBottom) || 0;
    const border = 1; // the scheduler's bottom border
    const height = `${Math.max(400, Math.floor(area.clientHeight - top - paddingBottom - border))}px`;
    if (height !== this.schedulerHeight) {
      this.schedulerHeight = height;
      this.cdr.markForCheck();
    }
  }

  addSampleEvents(): void {
    console.log('Add sample events clicked');
    this.isAddingSampleEvents = true;
    
    try {
      console.log('🔄 Adding sample events...');
      
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      
      const nextWeek = new Date(today);
      nextWeek.setDate(today.getDate() + 7);

      // Generate a random ID to avoid conflicts
      const baseId = Math.random().toString(36).substr(2, 9);

    const newEvents: SchedulerEvent[] = [
      {
        id: `${baseId}-1`,
        title: 'Team Meeting',
        start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 9, 0),
        end: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 10, 0),
        description: 'Weekly team sync meeting'
      },
      {
        id: `${baseId}-locked`,
        title: 'Board meeting (locked)',
        start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 13, 0),
        end: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 14, 0),
        description: 'Only the office can move it',
        editable: false
      },
      // The first one is on the Monday of this week.
      {
        id: `${baseId}-training`,
        title: 'Training',
        start: new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() + 6) % 7, 7, 0),
        end: new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() + 6) % 7, 8, 0),
        repeat: { unit: 'week', days: [1, 3], count: 12 }
      },
      {
        id: `${baseId}-2`,
        title: 'Project Review',
        start: new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 14, 0),
        end: new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 15, 30),
        description: 'Quarterly project review with stakeholders',
        backgroundColor: '#b91c1c',
        textColor: '#ffffff'
      },
      {
        id: `${baseId}-conference`,
        title: 'Contoso conference',
        allDay: true,
        start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0),
        end: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2, 23, 59),
        backgroundColor: '#1d4ed8',
        textColor: '#ffffff'
      },
      {
        id: `${baseId}-3`,
        title: 'All Day Conference',
        start: new Date(nextWeek.getFullYear(), nextWeek.getMonth(), nextWeek.getDate(), 0, 0),
        end: new Date(nextWeek.getFullYear(), nextWeek.getMonth(), nextWeek.getDate(), 23, 59),
        description: 'Annual company conference',
        backgroundColor: '#0f766e',
        textColor: '#ffffff',
        allDay: true
      }
    ];

    // Add to existing events instead of replacing them
    this.events = [...this.events, ...newEvents];
    console.log('Events after adding:', this.events.length);
    this.cdr.detectChanges();
    } catch (error) {
      console.error('Error adding sample events:', error);
    } finally {
      this.isAddingSampleEvents = false;
      console.log('✅ Sample events added');
    }
  }

  clearAllEvents(): void {
    console.log('Clear all events clicked');
    this.events = [];
    console.log('Events after clearing:', this.events.length);
    this.cdr.detectChanges();
  }

  goToToday(): void {
    console.log('Go to today clicked');
    // Call the scheduler's built-in goToToday method
    if (this.scheduler) {
      this.scheduler.goToToday();
      console.log('Scheduler goToToday method called');
    } else {
      console.error('Scheduler component not available');
    }
    this.cdr.detectChanges();
  }

  toggleDrawer(): void {
    this.drawerOpen = !this.drawerOpen;
    this.cdr.detectChanges();
  }

  onEventClick(event: SchedulerEvent): void {
    console.log('Event clicked:', event);
    // The scheduler component should handle opening the dialog automatically
    // since editable is true, but let's ensure change detection runs
    this.cdr.detectChanges();
  }

  onEventCreate(event: SchedulerEvent): void {
    console.log('Event created:', event);
    this.events = [...this.events, event];
    this.cdr.detectChanges();
  }

  onEventUpdate(event: SchedulerEvent): void {
    console.log('Event updated:', event);
    const index = this.events.findIndex(e => e.id === event.id);
    if (index !== -1) {
      this.events = [
        ...this.events.slice(0, index),
        event,
        ...this.events.slice(index + 1)
      ];
    }
    this.cdr.detectChanges();
  }

  /** Everything in it belongs together: an app saves all of it, or nothing. */
  onSeriesChange(change: SeriesChange): void {
    this.events = applySeriesChange(this.events, change);
    this.cdr.detectChanges();
  }

  onEventDelete(eventId: string): void {
    console.log('Event deleted:', eventId);
    this.events = this.events.filter(e => e.id !== eventId);
    this.cdr.detectChanges();
  }

  setDefaultDuration(minutes: number): void {
    console.log('Setting default duration to:', minutes);
    this.schedulerOptions = {
      ...this.schedulerOptions,
      defaultEventDuration: minutes
    };
    if (this.scheduler) {
      this.scheduler.updateConfiguration(this.schedulerOptions);
    }
    this.cdr.detectChanges();
  }

  setDisplayMode(mode: 'inline' | 'toast'): void {
    console.log('Setting display mode to:', mode);
    this.currentDisplayMode = mode;
    this.errorHandler.setDisplayMode(mode);
    this.cdr.detectChanges();
  }

  onViewChange(view: string): void {
    console.log('View changed to:', view);
  }

  onDateChange(date: Date): void {
    console.log('Date changed to:', date);
  }

  // Error testing methods
  testNetworkError(): void {
    console.log('Testing network error...');
    this.errorHandler.handleSchedulerError(
      ErrorType.NETWORK,
      'Failed to fetch data from server. Please check your internet connection.',
      new Error('NetworkError: Connection timeout'),
      { action: 'loadEvents', component: 'DemoApp' }
    );
  }

  testValidationError(): void {
    console.log('Testing validation error...');
    this.errorHandler.handleSchedulerError(
      ErrorType.VALIDATION,
      'Invalid event data: Title is required and cannot be empty.',
      new Error('ValidationError: Missing required field'),
      { action: 'createEvent', component: 'DemoApp' }
    );
  }

  testApplicationError(): void {
    console.log('Testing application error...');
    this.errorHandler.handleSchedulerError(
      ErrorType.DATA,
      'Failed to process calendar data: Conflicting time slots detected.',
      new Error('DataError: Time conflict'),
      { action: 'updateEvent', component: 'DemoApp' }
    );
  }

  testUnknownError(): void {
    console.log('Testing unknown error...');
    this.errorHandler.handleSchedulerError(
      ErrorType.UNKNOWN,
      'Something went wrong unexpectedly. Please try again.',
      new Error('UnexpectedError: System fault'),
      { action: 'unknownOperation', component: 'DemoApp' }
    );
  }

  // Success notification testing methods
  testSuccessNotification(): void {
    console.log('Testing success notification...');
    console.log('NotificationService available:', !!this.notificationService);
    
    if (this.notificationService) {
      this.notificationService.showSuccess(
        'Operation Completed Successfully!',
        'Your demo action has been executed perfectly',
        { action: 'testSuccess', component: 'DemoApp' }
      );
      console.log('Success notification called');
    } else {
      console.error('NotificationService is not available');
    }
  }

  testInfoNotification(): void {
    console.log('Testing info notification...');
    console.log('NotificationService available:', !!this.notificationService);
    
    if (this.notificationService) {
      this.notificationService.showInfo(
        'Information Notice',
        'This is an informational message to keep you updated',
        { action: 'testInfo', component: 'DemoApp' }
      );
      console.log('Info notification called');
    } else {
      console.error('NotificationService is not available');
    }
  }

  testWarningNotification(): void {
    console.log('Testing warning notification...');
    console.log('NotificationService available:', !!this.notificationService);
    
    if (this.notificationService) {
      this.notificationService.showWarning(
        'Warning: Please Review',
        'This action may require your attention before proceeding',
        { action: 'testWarning', component: 'DemoApp' }
      );
      console.log('Warning notification called');
    } else {
      console.error('NotificationService is not available');
    }
  }
}
