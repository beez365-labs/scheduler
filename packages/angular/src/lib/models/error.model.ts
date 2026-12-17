/**
 * Error handling models for the Scheduler for Angular
 */

/**
 * Represents a scheduler-specific error with context and user-friendly messaging
 */
export interface SchedulerError {
  /** Categorized error type for appropriate handling */
  type: ErrorType;
  
  /** User-friendly error message */
  message: string;
  
  /** Original error object for debugging */
  originalError?: any;
  
  /** When the error occurred */
  timestamp: Date;
  
  /** Contextual information about where/when the error occurred */
  context?: ErrorContext;
  
  /** Whether this error can be recovered from automatically */
  recoverable?: boolean;
  
  /** Unique identifier for error tracking */
  errorId?: string;
  
  /** Severity level of the error */
  severity?: ErrorSeverity;
}

/**
 * Categories of errors for appropriate handling strategies
 */
export enum ErrorType {
  /** Invalid data, configuration, or user input */
  VALIDATION = 'validation',
  
  /** Network requests, API calls, connectivity issues */
  NETWORK = 'network',
  
  /** Invalid scheduler configuration or setup */
  CONFIGURATION = 'configuration',
  
  /** Angular component lifecycle or rendering errors */
  COMPONENT = 'component',
  
  /** Data parsing, transformation, or format errors */
  DATA = 'data',
  
  /** Permission or authentication errors */
  PERMISSION = 'permission',
  
  /** Uncategorized errors requiring investigation */
  UNKNOWN = 'unknown'
}

/**
 * Error severity levels for prioritization and handling
 */
export enum ErrorSeverity {
  /** Low impact, user can continue normally */
  LOW = 'low',
  
  /** Medium impact, some functionality affected */
  MEDIUM = 'medium',
  
  /** High impact, significant functionality lost */
  HIGH = 'high',
  
  /** Critical impact, application unusable */
  CRITICAL = 'critical'
}

/**
 * Contextual information captured when an error occurs
 */
export interface ErrorContext {
  /** Component or service where the error originated */
  component?: string;
  
  /** Specific action or operation being performed */
  action?: string;
  
  /** Relevant event ID if the error is event-related */
  eventId?: string;
  
  /** User identifier for debugging (if available) */
  userId?: string;
  
  /** Current scheduler view when error occurred */
  currentView?: string;
  
  /** Current date being displayed */
  currentDate?: Date;
  
  /** Browser user agent string */
  userAgent?: string;
  
  /** Current URL or route */
  url?: string;
  
  /** Additional custom context data */
  metadata?: Record<string, any>;
}

/**
 * Configuration options for error handling behavior
 */
export interface ErrorHandlerConfig {
  /** Whether to log errors to console for debugging */
  enableConsoleLogging?: boolean;
  
  /** Maximum number of automatic retry attempts */
  maxRetryAttempts?: number;
  
  /** Delay between retry attempts in milliseconds */
  retryDelayMs?: number;
  
  /** Whether to use exponential backoff for retries */
  useExponentialBackoff?: boolean;
  
  /** Custom error message provider function */
  customMessageProvider?: (error: SchedulerError) => string;
  
  /** Whether to capture detailed context information */
  captureDetailedContext?: boolean;
  
  /** Function to generate unique error IDs */
  errorIdGenerator?: () => string;
  
  /** Display mode for error messages */
  displayMode?: 'inline' | 'toast';
  
  /** Auto-dismiss time for toast messages (in milliseconds) */
  toastAutoDismissMs?: number;
}

/**
 * Result of an error recovery attempt
 */
export interface ErrorRecoveryResult {
  /** Whether the recovery was successful */
  success: boolean;
  
  /** Updated data if recovery was successful */
  data?: any;
  
  /** Error that occurred during recovery (if any) */
  error?: SchedulerError;
  
  /** Additional recovery context */
  context?: Record<string, any>;
}

/**
 * Error recovery strategy definition
 */
export interface ErrorRecoveryStrategy {
  /** Error types this strategy can handle */
  errorTypes: ErrorType[];
  
  /** Function to attempt recovery */
  recover: (error: SchedulerError) => Promise<ErrorRecoveryResult>;
  
  /** Whether this strategy should be attempted automatically */
  automatic?: boolean;
  
  /** Maximum number of recovery attempts */
  maxAttempts?: number;
}
