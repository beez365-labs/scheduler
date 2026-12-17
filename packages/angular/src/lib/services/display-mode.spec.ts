import { TestBed } from '@angular/core/testing';
import { ErrorHandlerService } from './error-handler.service';
import { NotificationService } from './notification.service';
import { SchedulerToastService } from '../ui/toast.service';
import { AnnouncementService } from './announcement.service';

/** Owner testing: in Inline mode, success, info and warning appear inline, not as toasts. */
describe('One display mode for every message', () => {
  it('shows success, info and warning inline when errors are inline, and announces them once', () => {
    const errors = TestBed.inject(ErrorHandlerService);
    const notifications = TestBed.inject(NotificationService);
    const toasts = TestBed.inject(SchedulerToastService);
    const announcer = TestBed.inject(AnnouncementService);
    spyOn(announcer, 'queueAnnouncement');
    const inline: string[] = [];
    notifications.notification$.subscribe(n => n && inline.push(n.message));

    errors.setDisplayMode('inline');
    notifications.showSuccess('Saved');
    notifications.showInfo('Imported');
    notifications.showWarning('Almost full');

    expect(inline).toEqual(['Saved', 'Imported', 'Almost full']);
    expect(toasts.toasts()).toEqual([]);
    expect(announcer.queueAnnouncement).toHaveBeenCalledTimes(3);

    errors.setDisplayMode('toast');
    notifications.showSuccess('Saved again');
    expect(toasts.toasts().map(t => t.summary)).toEqual(['Saved again']);
  });
});
