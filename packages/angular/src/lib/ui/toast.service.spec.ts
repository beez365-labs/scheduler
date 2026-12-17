import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { AnnouncementService } from '../services/announcement.service';
import { SchedulerToast, SchedulerToastService } from './toast.service';

describe('SchedulerToastService', () => {
  let service: SchedulerToastService;
  let announcements: AnnouncementService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SchedulerToastService);
    announcements = TestBed.inject(AnnouncementService);
    spyOn(announcements, 'queueAnnouncement');
  });

  it('shows a toast, reads it out once, and hides it after its life', fakeAsync(() => {
    service.show({ severity: 'success', summary: 'Event saved', detail: 'Site visit', life: 3000 });
    expect(service.toasts().map(t => t.summary)).toEqual(['Event saved']);
    expect(announcements.queueAnnouncement).toHaveBeenCalledOnceWith('Event saved. Site visit', 'polite');
    tick(3000);
    expect(service.toasts()).toEqual([]);
  }));

  it('reads errors out assertively', () => {
    service.show({ severity: 'error', summary: 'Connection Error' });
    expect(announcements.queueAnnouncement).toHaveBeenCalledWith('Connection Error', 'assertive');
  });

  it('sends every toast to notifications$, and can leave showing them to the app', () => {
    const received: SchedulerToast[] = [];
    service.notifications$.subscribe(t => received.push(t));
    service.showBuiltIn.set(false);
    service.show({ severity: 'info', summary: 'Imported' });
    expect(received.map(t => t.summary)).toEqual(['Imported']);
    expect(service.toasts()).toEqual([]);
  });

  it('dismisses one toast or all of them', () => {
    const first = service.show({ severity: 'info', summary: 'One', life: 0 });
    service.show({ severity: 'info', summary: 'Two', life: 0 });
    service.dismiss(first.id);
    expect(service.toasts().map(t => t.summary)).toEqual(['Two']);
    service.clear();
    expect(service.toasts()).toEqual([]);
  });
});

describe('SchedulerToastService lifetimes (from hands-on testing)', () => {
  it('uses the default life when a caller passes life: undefined', fakeAsync(() => {
    const service = TestBed.inject(SchedulerToastService);
    service.show({ severity: 'success', summary: 'Saved', life: undefined });
    expect(service.toasts()[0].life).toBe(5000);
    tick(5000);
    expect(service.toasts()).toEqual([]);
  }));
});
