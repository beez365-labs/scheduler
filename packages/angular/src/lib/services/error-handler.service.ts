import { ErrorHandler, Injectable, Optional, inject } from '@angular/core';
import { BehaviorSubject, Observable, Subject, timer } from 'rxjs';
import { 
  SchedulerError, 
  ErrorType, 
  ErrorSeverity, 
  ErrorContext, 
  ErrorHandlerConfig,
  ErrorRecoveryResult,
  ErrorRecoveryStrategy
} from '../models/error.model';
import { NotificationService } from './notification.service';
import { SchedulerToastService } from '../ui/toast.service';
import { errorTitle } from '@beez365/scheduler-core';

/**
 * Global error handler service for the Scheduler for Angular
 * Implements Angular's ErrorHandler interface and provides scheduler-specific error management
 */
@Injectable({
  providedIn: 'root'
})
export class ErrorHandlerService implements ErrorHandler {
  private readonly errorSubject = new BehaviorSubject<SchedulerError | null>(null);
  private readonly configSubject = new BehaviorSubject<ErrorHandlerConfig>({
    enableConsoleLogging: true,
    maxRetryAttempts: 3,
    retryDelayMs: 1000,
    useExponentialBackoff: true,
    captureDetailedContext: true,
    displayMode: 'inline',
    toastAutoDismissMs: 5000,
    errorIdGenerator: () => this.generateErrorId()
  });

  private readonly recoveryStrategies: ErrorRecoveryStrategy[] = [];
  private readonly errorHistory: SchedulerError[] = [];
  private readonly maxHistorySize = 100;

  /** Observable stream of scheduler errors */
  public readonly error$: Observable<SchedulerError | null> = this.errorSubject.asObservable();
  
  /** Configuration observable */
  public readonly config$: Observable<ErrorHandlerConfig> = this.configSubject.asObservable();

  /** The scheduler's own toasts (decision 18), replacing PrimeNG's MessageService. */
  private readonly toasts = inject(SchedulerToastService);

  constructor(
    @Optional() private notificationService?: NotificationService
  ) {
    this.initializeDefaultRecoveryStrategies();
  }

  /**
   * Angular ErrorHandler implementation - handles uncaught errors
   */
  handleError(error: any): void {
    const schedulerError = this.createSchedulerError(error);
    this.processError(schedulerError);
  }

  /**
   * Handle scheduler-specific errors with full context
   */
  handleSchedulerError(
    type: ErrorType,
    message: string,
    originalError?: any,
    context?: Partial<ErrorContext>
  ): void {
    const schedulerError: SchedulerError = {
      type,
      message,
      originalError,
      timestamp: new Date(),
      context: this.enrichContext(context),
      recoverable: this.isRecoverable(type, originalError),
      errorId: this.generateErrorId(),
      severity: this.determineSeverity(type, originalError)
    };

    this.processError(schedulerError);
  }

  /**
   * Update error handler configuration
   */
  updateConfig(config: Partial<ErrorHandlerConfig>): void {
    const currentConfig = this.configSubject.value;
    const newConfig = { ...currentConfig, ...config };
    this.configSubject.next(newConfig);
  }

  /**
   * Set display mode for error messages
   */
  setDisplayMode(mode: 'inline' | 'toast', autoDismissMs: number = 5000): void {
    this.updateConfig({ 
      displayMode: mode,
      toastAutoDismissMs: autoDismissMs 
    });
    // One display mode for every message: success, info and warning follow errors.
    this.notificationService?.configure({ displayMode: mode });
  }

  /**
   * Register a custom error recovery strategy
   */
  registerRecoveryStrategy(strategy: ErrorRecoveryStrategy): void {
    this.recoveryStrategies.push(strategy);
  }

  /**
   * Get error history for debugging
   */
  getErrorHistory(): SchedulerError[] {
    return [...this.errorHistory];
  }

  /**
   * Clear error history
   */
  clearErrorHistory(): void {
    this.errorHistory.length = 0;
  }

  /**
   * Clear current error state
   */
  clearCurrentError(): void {
    this.errorSubject.next(null);
  }

  /**
   * Create a SchedulerError from any error object
   */
  private createSchedulerError(error: any, context?: Partial<ErrorContext>): SchedulerError {
    const errorType = this.categorizeError(error);
    const message = this.createUserFriendlyMessage(error, errorType);

    return {
      type: errorType,
      message,
      originalError: error,
      timestamp: new Date(),
      context: this.enrichContext(context),
      recoverable: this.isRecoverable(errorType, error),
      errorId: this.generateErrorId(),
      severity: this.determineSeverity(errorType, error)
    };
  }

  /**
   * Process and distribute an error through the system
   */
  private async processError(error: SchedulerError): Promise<void> {
    // Add to history
    this.addToHistory(error);

    // Log error if enabled
    if (this.configSubject.value.enableConsoleLogging) {
      this.logError(error);
    }

    // Attempt automatic recovery if applicable
    if (error.recoverable) {
      const recovered = await this.attemptRecovery(error);
      if (recovered.success) {
        // Recovery successful, don't propagate error
        return;
      }
    }

    // Display error based on configuration
    const config = this.configSubject.value;
    if (config.displayMode === 'toast') {
      this.showToastError(error);
    } else {
      // Emit error to subscribers for inline display
      this.errorSubject.next(error);
    }
  }

  /**
   * Display error as a floating toast notification
   */
  private showToastError(error: SchedulerError): void {
    const config = this.configSubject.value;
    
    // Every error is shown as an error, in the error colour, whatever its severity (decision 17).
    this.toasts.show({
      severity: 'error',
      summary: errorTitle(error.type),
      detail: error.message,
      life: config.toastAutoDismissMs || 5000
    });
  }





  /**
   * Categorize an error based on its properties
   */
  private categorizeError(error: any): ErrorType {
    if (!error) return ErrorType.UNKNOWN;

    // Network errors
    if (error.name === 'HttpErrorResponse' || 
        error.message?.includes('NetworkError') ||
        error.message?.includes('fetch')) {
      return ErrorType.NETWORK;
    }

    // Validation errors
    if (error.name === 'ValidationError' ||
        error.message?.includes('validation') ||
        error.message?.includes('invalid')) {
      return ErrorType.VALIDATION;
    }

    // Configuration errors
    if (error.message?.includes('configuration') ||
        error.message?.includes('config')) {
      return ErrorType.CONFIGURATION;
    }

    // Data errors
    if (error.name === 'SyntaxError' ||
        error.name === 'TypeError' ||
        error.message?.includes('parse') ||
        error.message?.includes('format')) {
      return ErrorType.DATA;
    }

    // Permission errors
    if (error.status === 401 || error.status === 403 ||
        error.message?.includes('permission') ||
        error.message?.includes('unauthorized')) {
      return ErrorType.PERMISSION;
    }

    // Component errors (Angular specific)
    if (error.ngErrorToken || error.message?.includes('ExpressionChangedAfterItHasBeenCheckedError')) {
      return ErrorType.COMPONENT;
    }

    return ErrorType.UNKNOWN;
  }

  /**
   * Create user-friendly error messages
   */
  private createUserFriendlyMessage(error: any, type: ErrorType): string {
    const config = this.configSubject.value;
    
    // Use custom message provider if available
    if (config.customMessageProvider) {
      const customMessage = config.customMessageProvider({
        type,
        message: '',
        originalError: error,
        timestamp: new Date()
      });
      if (customMessage) return customMessage;
    }

    // Default user-friendly messages by error type
    switch (type) {
      case ErrorType.NETWORK:
        return 'Unable to connect to the server. Please check your internet connection and try again.';
      
      case ErrorType.VALIDATION:
        return 'The information provided is not valid. Please check your input and try again.';
      
      case ErrorType.CONFIGURATION:
        return 'There is a configuration issue with the scheduler. Please contact your administrator.';
      
      case ErrorType.DATA:
        return 'There was a problem processing the calendar data. Please try refreshing the page.';
      
      case ErrorType.PERMISSION:
        return 'You do not have permission to perform this action. Please contact your administrator.';
      
      case ErrorType.COMPONENT:
        return 'A display issue occurred. Please try refreshing the page.';
      
      default:
        return 'An unexpected error occurred. Please try again or contact support if the problem persists.';
    }
  }

  /**
   * Enrich error context with additional information
   */
  private enrichContext(context?: Partial<ErrorContext>): ErrorContext {
    const baseContext: ErrorContext = {
      userAgent: navigator.userAgent,
      url: window.location.href,
      ...context
    };

    // Add scheduler-specific context if available
    if (this.configSubject.value.captureDetailedContext) {
      // This will be enhanced as we integrate with other services
      baseContext.metadata = {
        screenResolution: `${screen.width}x${screen.height}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        language: navigator.language,
        ...context?.metadata
      };
    }

    return baseContext;
  }

  /**
   * Determine if an error is potentially recoverable
   */
  private isRecoverable(type: ErrorType, error?: any): boolean {
    switch (type) {
      case ErrorType.NETWORK:
        // Network errors might be temporary
        return true;
      
      case ErrorType.VALIDATION:
        // Validation errors might be auto-correctable
        return false; // Usually need user intervention
      
      case ErrorType.DATA:
        // Data errors might be retryable
        return true;
      
      default:
        return false;
    }
  }

  /**
   * Determine error severity
   */
  private determineSeverity(type: ErrorType, error?: any): ErrorSeverity {
    switch (type) {
      case ErrorType.NETWORK:
        return error?.status >= 500 ? ErrorSeverity.HIGH : ErrorSeverity.MEDIUM;
      
      case ErrorType.VALIDATION:
        return ErrorSeverity.LOW;
      
      case ErrorType.CONFIGURATION:
        return ErrorSeverity.HIGH;
      
      case ErrorType.COMPONENT:
        return ErrorSeverity.MEDIUM;
      
      case ErrorType.PERMISSION:
        return ErrorSeverity.MEDIUM;
      
      default:
        return ErrorSeverity.MEDIUM;
    }
  }

  /**
   * Attempt automatic error recovery
   */
  private async attemptRecovery(error: SchedulerError): Promise<ErrorRecoveryResult> {
    const applicableStrategies = this.recoveryStrategies.filter(strategy =>
      strategy.errorTypes.includes(error.type) && strategy.automatic
    );

    for (const strategy of applicableStrategies) {
      try {
        const result = await strategy.recover(error);
        if (result.success) {
          return result;
        }
      } catch (recoveryError) {
        // Recovery attempt failed, continue to next strategy
        console.warn('Recovery strategy failed:', recoveryError);
      }
    }

    return { success: false };
  }

  /**
   * Initialize default recovery strategies
   */
  private initializeDefaultRecoveryStrategies(): void {
    // Network retry strategy
    this.registerRecoveryStrategy({
      errorTypes: [ErrorType.NETWORK],
      automatic: true,
      maxAttempts: 3,
      recover: async (error: SchedulerError) => {
        const config = this.configSubject.value;
        const delay = config.retryDelayMs || 1000;
        
        // Wait before retry
        await timer(delay).toPromise();
        
        // This would typically re-execute the failed operation
        // For now, we'll return a successful recovery to demonstrate the pattern
        return { success: false }; // Will be implemented when integrating with services
      }
    });
  }

  /**
   * Add error to history with size management
   */
  private addToHistory(error: SchedulerError): void {
    this.errorHistory.unshift(error);
    
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory.splice(this.maxHistorySize);
    }
  }

  /**
   * Log error to console with formatting
   */
  private logError(error: SchedulerError): void {
    const logLevel = error.severity === ErrorSeverity.CRITICAL ? 'error' :
                    error.severity === ErrorSeverity.HIGH ? 'error' :
                    error.severity === ErrorSeverity.MEDIUM ? 'warn' : 'info';

    console.group(`🚨 Scheduler Error [${error.type}] - ${error.errorId}`);
    console[logLevel]('Message:', error.message);
    console.info('Context:', error.context);
    console.info('Timestamp:', error.timestamp);
    if (error.originalError) {
      console.error('Original Error:', error.originalError);
    }
    console.groupEnd();
  }

  /**
   * Generate unique error ID
   */
  private generateErrorId(): string {
    return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear current error
   */
  clearError(): void {
    this.errorSubject.next(null);
  }
}
