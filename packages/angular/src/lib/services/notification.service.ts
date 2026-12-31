import { eventChangeMessage } from '@beez365/scheduler-core';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { 
  SchedulerNotification, 
  NotificationType, 
  NotificationSeverity, 
  NotificationConfig, 
  NotificationContext,
  NotificationAction,
  SuccessType,
  DEFAULT_NOTIFICATION_CONFIG 
} from '../models/notification.model';
import { SchedulerToastService, ToastSeverity } from '../ui/toast.service';
import { AnnouncementService } from './announcement.service';

/**
 * Service for managing all types of notifications in the scheduler
 * Supports success, info, warning, and error notifications with both toast and inline display
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private configSubject = new BehaviorSubject<NotificationConfig>(DEFAULT_NOTIFICATION_CONFIG);
  private notificationSubject = new BehaviorSubject<SchedulerNotification | null>(null);
  private notificationsSubject = new BehaviorSubject<SchedulerNotification[]>([]);

  // Public observables
  public readonly config$ = this.configSubject.asObservable();
  public readonly notification$ = this.notificationSubject.asObservable();
  public readonly notifications$ = this.notificationsSubject.asObservable();

  private notifications: SchedulerNotification[] = [];
  private notificationIdCounter = 1;

  /** The scheduler's own toasts (decision 18), replacing PrimeNG's MessageService. */
  private readonly toasts = inject(SchedulerToastService);
  private readonly announcements = inject(AnnouncementService);
  /** Which toast shows which notification, so one can be cleared on its own. */
  private readonly toastIds = new Map<string, number>();

  /**
   * Configure the notification service
   */
  configure(config: Partial<NotificationConfig>): void {
    const newConfig = { ...this.configSubject.value, ...config };
    this.configSubject.next(newConfig);
  }

  /**
   * Show a success notification
   */
  showSuccess(
    message: string, 
    detail?: string, 
    context?: NotificationContext,
    autoDismiss?: boolean
  ): void {
    const notification = this.createNotification(
      NotificationType.SUCCESS,
      message,
      detail,
      context,
      autoDismiss
    );
    this.displayNotification(notification);
  }

  /**
   * Show a success notification for specific scheduler operations
   */
  showSuccessForOperation(
    successType: SuccessType,
    context?: NotificationContext,
    customMessage?: string
  ): void {
    const { message, detail } = this.getSuccessMessage(successType, context);
    this.showSuccess(customMessage || message, detail, context, true);
  }

  /**
   * Show a success notification with a button, such as "Undo". It stays longer, so there is time to press it.
   */
  showSuccessWithAction(message: string, detail: string, action: NotificationAction, context?: NotificationContext): void {
    const notification = this.createNotification(NotificationType.SUCCESS, message, detail, context, true);
    this.displayNotification({ ...notification, dismissMs: Math.max(notification.dismissMs ?? 0, 10_000), actions: [action] });
  }

  /**
   * Show an info notification
   */
  showInfo(
    message: string, 
    detail?: string, 
    context?: NotificationContext,
    autoDismiss?: boolean
  ): void {
    const notification = this.createNotification(
      NotificationType.INFO,
      message,
      detail,
      context,
      autoDismiss
    );
    this.displayNotification(notification);
  }

  /**
   * Show a warning notification
   */
  showWarning(
    message: string, 
    detail?: string, 
    context?: NotificationContext,
    autoDismiss?: boolean
  ): void {
    const notification = this.createNotification(
      NotificationType.WARNING,
      message,
      detail,
      context,
      autoDismiss
    );
    this.displayNotification(notification);
  }

  /**
   * Show an error notification
   */
  showError(
    message: string, 
    detail?: string, 
    context?: NotificationContext,
    autoDismiss?: boolean
  ): void {
    const notification = this.createNotification(
      NotificationType.ERROR,
      message,
      detail,
      context,
      autoDismiss
    );
    this.displayNotification(notification);
  }

  /**
   * Clear all notifications
   */
  clearAll(): void {
    this.notifications = [];
    this.notificationsSubject.next([]);
    this.notificationSubject.next(null);
    this.toasts.clear();
    this.toastIds.clear();
  }

  /**
   * Clear a specific notification
   */
  clearNotification(notificationId: string): void {
    this.notifications = this.notifications.filter(n => n.notificationId !== notificationId);
    this.notificationsSubject.next([...this.notifications]);
    
    const toastId = this.toastIds.get(notificationId);
    if (toastId !== undefined) {
      this.toasts.dismiss(toastId);
      this.toastIds.delete(notificationId);
    }
  }

  /**
   * Get current notifications
   */
  getNotifications(): SchedulerNotification[] {
    return [...this.notifications];
  }

  /**
   * Create a notification object
   */
  private createNotification(
    type: NotificationType,
    message: string,
    detail?: string,
    context?: NotificationContext,
    autoDismiss?: boolean
  ): SchedulerNotification {
    const config = this.configSubject.value;
    const notificationId = `notification-${this.notificationIdCounter++}`;
    
    // How long each type stays by default.
    const typeDefaults: Record<NotificationType, { autoDismiss: boolean; ms: number }> = {
      [NotificationType.SUCCESS]: { autoDismiss: true, ms: config.defaultSuccessDismissMs || 3000 },
      [NotificationType.INFO]: { autoDismiss: true, ms: config.defaultInfoDismissMs || 5000 },
      [NotificationType.WARNING]: { autoDismiss: true, ms: config.defaultWarningDismissMs || 8000 },
      [NotificationType.ERROR]: { autoDismiss: config.errorAutoDismiss || false, ms: config.defaultErrorDismissMs || 8000 },
    };
    const defaults = typeDefaults[type];
    // An explicit autoDismiss decides whether it closes; the type still decides how soon.
    const shouldAutoDismiss = autoDismiss ?? defaults.autoDismiss;
    const dismissMs = shouldAutoDismiss ? defaults.ms : 0;

    return {
      type,
      message,
      detail,
      timestamp: new Date(),
      context,
      notificationId,
      autoDismiss: shouldAutoDismiss,
      dismissMs,
      severity: this.mapTypeToSeverity(type)
    };
  }

  /**
   * Display the notification based on configuration
   */
  private displayNotification(notification: SchedulerNotification): void {
    const config = this.configSubject.value;
    
    // Add to notifications list
    this.addToNotificationsList(notification);
    
    // Display based on mode
    if (config.displayMode === 'toast' || config.displayMode === 'both') {
      this.showToastNotification(notification);
    }
    
    if (config.displayMode === 'inline' || config.displayMode === 'both') {
      this.notificationSubject.next(notification);
      // Toasts are announced by the toast service; an inline-only message is announced here, once.
      if (config.displayMode === 'inline') {
        this.announcements.queueAnnouncement([notification.message, notification.detail].filter(Boolean).join('. '), 'polite');
      }
    }
  }

  /**
   * Add notification to the list with max limit
   */
  private addToNotificationsList(notification: SchedulerNotification): void {
    const config = this.configSubject.value;
    this.notifications.unshift(notification);
    
    // Limit number of notifications
    if (config.maxNotifications && this.notifications.length > config.maxNotifications) {
      this.notifications = this.notifications.slice(0, config.maxNotifications);
    }
    
    this.notificationsSubject.next([...this.notifications]);
  }

  /**
   * Show toast notification using PrimeNG MessageService
   */
  private showToastNotification(notification: SchedulerNotification): void {
    
    const toast = this.toasts.show({
      severity: this.mapTypeToToastSeverity(notification.type),
      summary: notification.message,
      detail: notification.detail,
      life: notification.autoDismiss ? notification.dismissMs : 3000, // Default to 3 seconds if not auto-dismiss
      action: notification.actions?.[0]
    });
    if (notification.notificationId) {
      this.toastIds.set(notification.notificationId, toast.id);
    }
  }

  /**
   * Map notification type to severity
   */
  private mapTypeToSeverity(type: NotificationType): NotificationSeverity {
    switch (type) {
      case NotificationType.SUCCESS:
        return NotificationSeverity.MEDIUM;
      case NotificationType.INFO:
        return NotificationSeverity.LOW;
      case NotificationType.WARNING:
        return NotificationSeverity.MEDIUM;
      case NotificationType.ERROR:
        return NotificationSeverity.HIGH;
      default:
        return NotificationSeverity.MEDIUM;
    }
  }

  /**
   * Map notification type to toast severity
   */
  private mapTypeToToastSeverity(type: NotificationType): ToastSeverity {
    switch (type) {
      case NotificationType.SUCCESS:
        return 'success';
      case NotificationType.INFO:
        return 'info';
      case NotificationType.WARNING:
        return 'warn';
      case NotificationType.ERROR:
        return 'error';
      default:
        return 'info';
    }
  }

  /**
   * Get predefined success messages for common operations
   */
  private getSuccessMessage(successType: SuccessType, context?: NotificationContext): { message: string; detail?: string } {
    switch (successType) {
      case SuccessType.EVENT_CREATED:
        return {
          message: eventChangeMessage('created', '').summary,
          detail: context?.eventId ? eventChangeMessage('created', context.eventId).detail : 'Your new event has been added to the calendar'
        };
      
      case SuccessType.EVENT_UPDATED:
        return {
          message: eventChangeMessage('updated', '').summary,
          detail: context?.eventId ? eventChangeMessage('updated', context.eventId).detail : 'Your event changes have been saved'
        };
      
      case SuccessType.EVENT_DELETED:
        return {
          message: eventChangeMessage('deleted', '').summary,
          detail: context?.eventId ? eventChangeMessage('deleted', context.eventId).detail : 'The event has been removed from your calendar'
        };
      
      case SuccessType.EVENTS_IMPORTED:
        const importCount = context?.data?.['count'] || 'Multiple';
        return {
          message: 'Events Imported Successfully',
          detail: `${importCount} events have been imported to your calendar`
        };
      
      case SuccessType.EVENTS_EXPORTED:
        const exportCount = context?.data?.['count'] || 'Multiple';
        return {
          message: 'Events Exported Successfully',
          detail: `${exportCount} events have been exported successfully`
        };
      
      case SuccessType.CONFIG_SAVED:
        return {
          message: 'Configuration Saved',
          detail: 'Your scheduler settings have been updated'
        };
      
      case SuccessType.DATA_SYNCED:
        return {
          message: 'Data Synchronized',
          detail: 'Your calendar data has been synchronized successfully'
        };
      
      case SuccessType.OPERATION_COMPLETED:
        return {
          message: 'Operation Completed Successfully',
          detail: context?.action ? `${context.action} completed successfully` : 'The operation has been completed'
        };
      
      default:
        return {
          message: 'Operation Successful',
          detail: 'The operation completed successfully'
        };
    }
  }
}
