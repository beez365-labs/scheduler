import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { NotificationService } from './notification.service';
import { SchedulerToastService } from '../ui/toast.service';

/** Owner testing 7.6 and 7.7: success, info and warning toasts close by themselves. */
describe('NotificationService toast lifetimes', () => {
  let notifications: NotificationService;
  let toasts: SchedulerToastService;

  beforeEach(() => {
    notifications = TestBed.inject(NotificationService);
    toasts = TestBed.inject(SchedulerToastService);
    notifications.configure({ displayMode: 'toast' });
  });

  it('closes success, info and warning toasts by themselves', fakeAsync(() => {
    notifications.showSuccess('Saved');
    notifications.showInfo('Imported');
    notifications.showWarning('Almost full');
    expect(toasts.toasts().length).toBe(3);
    tick(8000);
    expect(toasts.toasts()).toEqual([]);
  }));

  it('closes them when autoDismiss is passed as true, using the type\'s time', fakeAsync(() => {
    notifications.showSuccess('Event created', undefined, undefined, true);
    expect(toasts.toasts()[0].life).toBe(3000);
    tick(3000);
    expect(toasts.toasts()).toEqual([]);
  }));
});
