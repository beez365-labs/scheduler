/**
 * Notification models for the Scheduler for Angular
 * Supports success, info, warning, and error notifications
 */

/**
 * Represents a scheduler notification (success, info, warning, error)
 */
export interface SchedulerNotification {
  /** Type of notification */
  type: NotificationType;
  
  /** User-friendly notification message */
  message: string;
  
  /** Optional detailed description */
  detail?: string;
  
  /** When the notification occurred */
  timestamp: Date;
  
  /** Contextual information about the operation */
  context?: NotificationContext;
  
  /** Unique identifier for notification tracking */
  notificationId?: string;
  
  /** Whether notification should auto-dismiss */
  autoDismiss?: boolean;
  
  /** Auto-dismiss time in milliseconds */
  dismissMs?: number;
  
  /** Severity level for styling */
  severity?: NotificationSeverity;
  
  /** Action buttons for the notification */
  actions?: NotificationAction[];
}

/**
 * Types of notifications
 */
export enum NotificationType {
  /** Successful operations */
  SUCCESS = 'success',
  
  /** Informational messages */
  INFO = 'info',
  
  /** Warning messages */
  WARNING = 'warning',
  
  /** Error messages */
  ERROR = 'error'
}

/**
 * Notification severity levels
 */
export enum NotificationSeverity {
  /** Low importance */
  LOW = 'low',
  
  /** Medium importance */
  MEDIUM = 'medium',
  
  /** High importance */
  HIGH = 'high',
  
  /** Critical importance */
  CRITICAL = 'critical'
}

/**
 * Context information for notifications
 */
export interface NotificationContext {
  /** Component that triggered the notification */
  component?: string;
  
  /** Action that was performed */
  action?: string;
  
  /** Event ID if related to an event operation */
  eventId?: string;
  
  /** User ID if applicable */
  userId?: string;
  
  /** Additional context data */
  data?: Record<string, any>;
  
  /** Operation duration in milliseconds */
  duration?: number;
}

/**
 * Action button for notifications
 */
export interface NotificationAction {
  /** Button label */
  label: string;
  
  /** Action to perform when clicked */
  action: () => void;
  
  /** Button style */
  style?: 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'danger';
  
  /** Whether this action dismisses the notification */
  dismisses?: boolean;
  
  /** Icon for the button */
  icon?: string;
}

/**
 * Configuration for the notification service
 */
export interface NotificationConfig {
  /** Default display mode */
  displayMode?: 'toast' | 'inline' | 'both';
  
  /** Default auto-dismiss time for success notifications */
  defaultSuccessDismissMs?: number;
  
  /** Default auto-dismiss time for info notifications */
  defaultInfoDismissMs?: number;
  
  /** Default auto-dismiss time for warning notifications */
  defaultWarningDismissMs?: number;
  
  /** Whether errors should auto-dismiss (usually false) */
  errorAutoDismiss?: boolean;
  
  /** Default auto-dismiss time for error notifications */
  defaultErrorDismissMs?: number;
  
  /** Maximum number of notifications to show simultaneously */
  maxNotifications?: number;
  
  /** Whether to show notification sounds */
  enableSounds?: boolean;
  
  /** Whether to enable desktop notifications */
  enableDesktopNotifications?: boolean;
  
  /** Position for toast notifications */
  toastPosition?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  
  /** Animation settings */
  animations?: {
    enabled?: boolean;
    duration?: number;
    easing?: string;
  };
}

/**
 * Success notification helper types
 */
export enum SuccessType {
  /** Event was created successfully */
  EVENT_CREATED = 'event_created',
  
  /** Event was updated successfully */
  EVENT_UPDATED = 'event_updated',
  
  /** Event was deleted successfully */
  EVENT_DELETED = 'event_deleted',
  
  /** Events were imported successfully */
  EVENTS_IMPORTED = 'events_imported',
  
  /** Events were exported successfully */
  EVENTS_EXPORTED = 'events_exported',
  
  /** Configuration was saved successfully */
  CONFIG_SAVED = 'config_saved',
  
  /** Data was synchronized successfully */
  DATA_SYNCED = 'data_synced',
  
  /** Operation completed successfully */
  OPERATION_COMPLETED = 'operation_completed'
}

/**
 * Default notification configuration
 */
export const DEFAULT_NOTIFICATION_CONFIG: NotificationConfig = {
  displayMode: 'toast',
  defaultSuccessDismissMs: 3000,
  defaultInfoDismissMs: 5000,
  defaultWarningDismissMs: 8000,
  errorAutoDismiss: false,
  defaultErrorDismissMs: 0, // Never auto-dismiss errors
  maxNotifications: 5,
  enableSounds: false,
  enableDesktopNotifications: false,
  toastPosition: 'top-right',
  animations: {
    enabled: true,
    duration: 300,
    easing: 'ease-in-out'
  }
};
