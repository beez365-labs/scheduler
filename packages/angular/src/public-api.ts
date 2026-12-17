/*
 * Public API Surface of scheduler-angular
 */

export * from './lib/scheduler-angular';
export * from './lib/components/scheduler/scheduler.component';
export * from './lib/components/calendar-view/calendar-view.component';
export * from './lib/components/timeline-view/timeline-view.component';
export * from './lib/components/event-dialog/event-dialog.component';
export * from './lib/components/confirmation-dialog/confirmation-dialog.component';
export * from './lib/components/error-display/error-display.component';
export * from './lib/services/event.service';
export * from './lib/services/scheduler.service';
export * from './lib/services/memory-management.service';
export * from './lib/services/error-handler.service';
export * from './lib/services/notification.service';
// Accessibility services (Phase 1)
export * from './lib/services/accessibility.service';
export * from './lib/services/keyboard-navigation.service';
export * from './lib/services/focus-management.service';
export * from './lib/services/announcement.service';
export * from './lib/models/event.model';
export * from './lib/models/scheduler-config.model';
export * from './lib/models/error.model';
export * from './lib/models/notification.model';
// Accessibility interfaces (Phase 1)
export * from './lib/interfaces/accessibility.interfaces';

// The scheduler's own controls and toasts (decision 18)
export * from './lib/ui';
// The theme (decisions 17 and 19)
export * from './lib/theme/scheduler-theme';
