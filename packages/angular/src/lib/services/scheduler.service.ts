import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SchedulerConfig, DEFAULT_SCHEDULER_CONFIG, ViewType } from '../models/scheduler-config.model';
import { stepPeriod } from '@beez365/scheduler-core';

@Injectable({
  providedIn: 'root'
})
export class SchedulerService {
  private configSubject = new BehaviorSubject<SchedulerConfig>(DEFAULT_SCHEDULER_CONFIG as SchedulerConfig);
  public config$ = this.configSubject.asObservable();

  private currentViewSubject = new BehaviorSubject<ViewType>('month');
  public currentView$ = this.currentViewSubject.asObservable();

  private currentDateSubject = new BehaviorSubject<Date>(new Date());
  public currentDate$ = this.currentDateSubject.asObservable();

  constructor() {}

  // Configuration methods
  updateConfig(config: Partial<SchedulerConfig>): void {
    const currentConfig = this.configSubject.value;
    const newConfig = { ...currentConfig, ...config };
    this.configSubject.next(newConfig);
  }

  getConfig(): SchedulerConfig {
    return this.configSubject.value;
  }

  // View methods
  setView(view: ViewType): void {
    this.currentViewSubject.next(view);
  }

  getCurrentView(): ViewType {
    return this.currentViewSubject.value;
  }

  // Date navigation methods
  goToDate(date: Date): void {
    this.currentDateSubject.next(new Date(date));
  }

  today(): void {
    this.currentDateSubject.next(new Date());
  }

  prev(): void {
    this.currentDateSubject.next(stepPeriod(this.currentDateSubject.value, this.currentViewSubject.value, -1));
  }


  next(): void {
    this.currentDateSubject.next(stepPeriod(this.currentDateSubject.value, this.currentViewSubject.value, 1));
  }


  // Utility methods
  formatDate(date: Date): string {
    const config = this.configSubject.value;
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  formatTime(date: Date): string {
    const config = this.configSubject.value;
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  isBusinessDay(date: Date): boolean {
    const config = this.configSubject.value;
    const dayOfWeek = date.getDay();
    return config.businessHours.daysOfWeek.includes(dayOfWeek);
  }

  isWeekend(date: Date): boolean {
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6;
  }

  getCurrentDate(): Date {
    return new Date(this.currentDateSubject.value);
  }
}
