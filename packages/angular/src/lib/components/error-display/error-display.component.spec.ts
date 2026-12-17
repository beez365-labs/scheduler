import { TestBed } from '@angular/core/testing';
import { ErrorDisplayComponent } from './error-display.component';
import { ErrorSeverity, ErrorType, SchedulerError } from '../../models/error.model';
import { ErrorHandlerService } from '../../services/error-handler.service';
import { SchedulerToastService } from '../../ui/toast.service';

const error = (severity: ErrorSeverity, type = ErrorType.NETWORK) => ({
  errorId: 'e1', type, severity, message: 'Failed to fetch', timestamp: new Date(), recoverable: true,
}) as unknown as SchedulerError;

describe('Errors are always shown as errors (decision 17)', () => {
  it('uses the same error look and a title by kind, whatever the severity', () => {
    const fixture = TestBed.createComponent(ErrorDisplayComponent);
    for (const severity of [ErrorSeverity.LOW, ErrorSeverity.MEDIUM, ErrorSeverity.HIGH]) {
      fixture.componentRef.setInput('error', error(severity));
      fixture.detectChanges();
      const box = fixture.nativeElement.querySelector('.error-container') as HTMLElement;
      expect(getComputedStyle(box).borderLeftColor).toBe(getComputedStyle(fixture.nativeElement.querySelector('.error-title')).color);
      expect(fixture.nativeElement.querySelector('.error-title').textContent.trim()).toBe('Connection Error');
    }
  });

  it('shows error toasts as errors, even for a low-severity error', async () => {
    const toasts = TestBed.inject(SchedulerToastService);
    const handler = TestBed.inject(ErrorHandlerService);
    spyOn(toasts, 'show').and.callThrough();
    handler.updateConfig({ displayMode: 'toast', enableConsoleLogging: false });
    handler.handleSchedulerError(ErrorType.VALIDATION, 'Title is required');
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(toasts.show).toHaveBeenCalledWith(jasmine.objectContaining({ severity: 'error', summary: 'Validation Error' }));
  });
});
