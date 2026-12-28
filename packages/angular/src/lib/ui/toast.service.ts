import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { AnnouncementService } from '../services/announcement.service';

export type ToastSeverity = 'success' | 'info' | 'warn' | 'error';

/** A message shown as a toast, and sent to `notifications$`. */
export interface SchedulerToast {
  id: number;
  severity: ToastSeverity;
  summary: string;
  detail?: string;
  /** Milliseconds before it hides itself; 0 keeps it until dismissed. */
  life: number;
  /** A button in the toast, such as "Undo". */
  action?: ToastAction;
}

export interface ToastAction {
  label: string;
  action: () => void;
}

let nextId = 1;

/**
 * The scheduler's toasts (decision 18), replacing PrimeNG's MessageService.
 * The scheduler shows them in its own toast region, and also sends every one to
 * `notifications$`, so an app can show them in its own toasts instead: set
 * `showBuiltIn` to false. Screen readers hear each message once, through the
 * scheduler's one announcer (P4); the toast region itself is visual.
 */
@Injectable({ providedIn: 'root' })
export class SchedulerToastService {
  private readonly announcements = inject(AnnouncementService);
  private readonly items = signal<SchedulerToast[]>([]);
  private readonly notifications = new Subject<SchedulerToast>();
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  /** The toasts on screen now. */
  readonly toasts = this.items.asReadonly();
  /** Every toast, for apps that show them their own way. */
  readonly notifications$: Observable<SchedulerToast> = this.notifications.asObservable();
  /** Show toasts in the scheduler's own region. Set to false when the app shows them itself. */
  readonly showBuiltIn = signal(true);

  show(message: { severity: ToastSeverity; summary: string; detail?: string; life?: number; action?: ToastAction }): SchedulerToast {
    // `life` left out or undefined means the default; 0 keeps the toast until it is dismissed.
    const toast: SchedulerToast = { id: nextId++, ...message, life: message.life ?? 5000 };
    this.notifications.next(toast);
    this.announcements.queueAnnouncement(
      [toast.summary, toast.detail].filter(Boolean).join('. '),
      toast.severity === 'error' ? 'assertive' : 'polite'
    );
    if (this.showBuiltIn()) {
      this.items.update(items => [...items, toast]);
      if (toast.life > 0) {
        this.timers.set(toast.id, setTimeout(() => this.dismiss(toast.id), toast.life));
      }
    }
    return toast;
  }

  /** Stops the clock while the mouse or the focus is on a toast. */
  hold(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
  }

  /** Starts the clock again, from the beginning. */
  release(id: number): void {
    const toast = this.items().find(item => item.id === id);
    if (toast && toast.life > 0) {
      this.hold(id);
      this.timers.set(id, setTimeout(() => this.dismiss(id), toast.life));
    }
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.items.update(items => items.filter(item => item.id !== id));
  }

  clear(): void {
    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();
    this.items.set([]);
  }
}
