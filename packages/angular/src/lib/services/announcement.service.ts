import { Injectable } from '@angular/core';
import { 
  AriaPriority, 
  StateChange, 
  NavigationContext 
} from '../interfaces/accessibility.interfaces';
import { countLabel, eventChangeAnnouncement, formatLongDate, formatMonthYear } from '@beez365/scheduler-core';

/**
 * AnnouncementService
 * 
 * Manages screen reader announcements and live regions for dynamic content.
 * Provides contextual announcements for navigation, state changes, and user actions.
 * 
 * Implements WCAG 2.1 live region requirements:
 * - Polite announcements for non-critical updates
 * - Assertive announcements for errors and important information
 * - Contextual announcements for navigation and state changes
 * - Batch announcement management to prevent announcement flooding
 */
@Injectable({
  providedIn: 'root'
})
export class AnnouncementService {
  private politeRegion: HTMLElement | null = null;
  private assertiveRegion: HTMLElement | null = null;
  private statusRegion: HTMLElement | null = null;
  private announcementQueue: { message: string; priority: AriaPriority; timestamp: number; replaceable?: boolean }[] = [];
  private isProcessingQueue = false;
  private lastAnnouncement = '';
  private lastAnnouncementTime = 0;
  private readonly ANNOUNCEMENT_DELAY = 500; // Delay between announcements
  private readonly DUPLICATE_THRESHOLD = 2000; // Prevent duplicate announcements within 2 seconds

  constructor() {
    this.initializeLiveRegions();
  }

  /**
   * Create a live region with specified priority
   */
  createLiveRegion(priority: AriaPriority): HTMLElement {
    const region = document.createElement('div');
    region.setAttribute('aria-live', priority);
    region.setAttribute('aria-atomic', 'true');
    region.className = 'sr-only';
    region.style.cssText = this.getScreenReaderOnlyStyles();
    
    document.body.appendChild(region);
    return region;
  }

  /**
   * Announce a message to screen readers
   */
  announce(message: string, region?: HTMLElement): void {
    if (!message.trim()) {
      return;
    }

    // Prevent duplicate announcements
    const now = Date.now();
    if (message === this.lastAnnouncement && (now - this.lastAnnouncementTime) < this.DUPLICATE_THRESHOLD) {
      return;
    }

    const targetRegion = region || this.politeRegion;
    if (targetRegion) {
      this.queueAnnouncement(message, 'polite');
    }
  }

  /**
   * Announce navigation changes
   */
  announceNavigation(context: NavigationContext): void {
    switch (context.componentType) {
      case 'calendar':
        this.announceCalendarNavigation(context);
        break;
      case 'dialog':
        this.announceDialogNavigation(context);
        break;
      case 'menu':
        this.announceMenuNavigation(context);
        break;
      default:
        break;
    }
  }

  /**
   * Announce state changes
   */
  announceStateChange(change: StateChange): void {
    const message = this.buildStateChangeMessage(change);
    
    if (change.priority === 'assertive' && this.assertiveRegion) {
      this.clearRegion(this.assertiveRegion);
      setTimeout(() => {
        this.assertiveRegion!.textContent = message;
      }, 100);
    } else {
      this.queueAnnouncement(message, change.priority);
    }
  }

  /**
   * Announces where something is while it moves. A newer place replaces one that is still
   * waiting to be read, so a screen reader doesn't fall behind quick key presses.
   */
  announcePlace(message: string): void {
    this.announcementQueue = this.announcementQueue.filter(waiting => !waiting.replaceable);
    this.announcementQueue.push({ message, priority: 'polite', timestamp: Date.now(), replaceable: true });
    if (!this.isProcessingQueue) {
      this.processAnnouncementQueue();
    }
  }

  /**
   * Queue an announcement for batch processing
   */
  queueAnnouncement(message: string, priority: AriaPriority = 'polite'): void {
    this.announcementQueue.push({
      message,
      priority,
      timestamp: Date.now()
    });

    if (!this.isProcessingQueue) {
      this.processAnnouncementQueue();
    }
  }

  /**
   * Flush all queued announcements immediately
   */
  flushAnnouncements(): void {
    while (this.announcementQueue.length > 0) {
      const announcement = this.announcementQueue.shift();
      if (announcement) {
        this.makeImmediateAnnouncement(announcement.message, announcement.priority);
      }
    }
  }

  /**
   * Announce calendar-specific events
   */
  announceCalendarEvent(eventType: 'created' | 'updated' | 'deleted', eventTitle: string, date?: Date): void {
    this.queueAnnouncement(eventChangeAnnouncement(eventType, eventTitle, date), 'polite');
  }


  /**
   * Announce month/year changes
   */
  announceMonthChange(month: number, year: number): void {
    this.queueAnnouncement(`Viewing ${formatMonthYear(new Date(year, month, 1))}`, 'polite');
  }


  /**
   * Announce view changes (month, week, day)
   */
  announceViewChange(viewType: 'month' | 'week' | 'day'): void {
    const message = `Switched to ${viewType} view`;
    this.queueAnnouncement(message, 'polite');
  }

  /**
   * Announce date selection
   */
  announceDateSelection(date: Date, hasEvents: boolean = false, eventCount: number = 0): void {
    let message = `Selected ${this.formatDateForAnnouncement(date)}`;
    
    if (hasEvents) {
      message += `, ${countLabel(eventCount)}`;
    }
    
    this.queueAnnouncement(message, 'polite');
  }

  /**
   * Announce error messages
   */
  announceError(error: string): void {
    const message = `Error: ${error}`;
    
    if (this.assertiveRegion) {
      this.clearRegion(this.assertiveRegion);
      setTimeout(() => {
        this.assertiveRegion!.textContent = message;
      }, 100);
    }
  }

  /**
   * Announce success messages
   */
  announceSuccess(message: string): void {
    const successMessage = `Success: ${message}`;
    this.queueAnnouncement(successMessage, 'polite');
  }

  /**
   * Announce loading states
   */
  announceLoading(isLoading: boolean, context?: string): void {
    const message = isLoading 
      ? `Loading${context ? ` ${context}` : ''}...`
      : `Finished loading${context ? ` ${context}` : ''}`;
    
    if (this.statusRegion) {
      this.statusRegion.textContent = message;
    }
  }

  /**
   * Clear all live regions
   */
  clearAllRegions(): void {
    if (this.politeRegion) this.clearRegion(this.politeRegion);
    if (this.assertiveRegion) this.clearRegion(this.assertiveRegion);
    if (this.statusRegion) this.clearRegion(this.statusRegion);
  }

  /**
   * Initialize live regions
   */
  private initializeLiveRegions(): void {
    // Create polite live region
    this.politeRegion = this.createLiveRegion('polite');
    this.politeRegion.id = 'beez-scheduler-polite-region';

    // Create assertive live region
    this.assertiveRegion = this.createLiveRegion('assertive');
    this.assertiveRegion.id = 'beez-scheduler-assertive-region';

    // Create status region
    this.statusRegion = document.createElement('div');
    this.statusRegion.setAttribute('aria-live', 'polite');
    this.statusRegion.setAttribute('aria-atomic', 'false');
    this.statusRegion.setAttribute('role', 'status');
    this.statusRegion.id = 'beez-scheduler-status-region';
    this.statusRegion.className = 'sr-only';
    this.statusRegion.style.cssText = this.getScreenReaderOnlyStyles();
    document.body.appendChild(this.statusRegion);
  }

  /**
   * Process the announcement queue
   */
  private async processAnnouncementQueue(): Promise<void> {
    this.isProcessingQueue = true;

    while (this.announcementQueue.length > 0) {
      const announcement = this.announcementQueue.shift();
      if (announcement) {
        this.makeImmediateAnnouncement(announcement.message, announcement.priority);
        await this.delay(this.ANNOUNCEMENT_DELAY);
      }
    }

    this.isProcessingQueue = false;
  }

  /**
   * Make an immediate announcement
   */
  private makeImmediateAnnouncement(message: string, priority: AriaPriority): void {
    const region = priority === 'assertive' ? this.assertiveRegion : this.politeRegion;
    
    if (region) {
      this.clearRegion(region);
      setTimeout(() => {
        region!.textContent = message;
        this.lastAnnouncement = message;
        this.lastAnnouncementTime = Date.now();
      }, 100);
    }
  }

  /**
   * Clear a live region
   */
  private clearRegion(region: HTMLElement): void {
    region.textContent = '';
  }

  /**
   * Build state change message
   */
  private buildStateChangeMessage(change: StateChange): string {
    let message = change.description;
    
    if (change.context) {
      if (change.context.target) {
        message += ` for ${change.context.target}`;
      }
      
      if (change.context.previousValue && change.context.newValue) {
        message += `, changed from ${change.context.previousValue} to ${change.context.newValue}`;
      }
    }
    
    return message;
  }

  /**
   * Announce calendar navigation
   */
  private announceCalendarNavigation(context: NavigationContext): void {
    if (context.availableActions.includes('month-navigation')) {
      this.queueAnnouncement('Use Page Up and Page Down to navigate between months', 'polite');
    }
    
    if (context.availableActions.includes('date-navigation')) {
      this.queueAnnouncement('Use arrow keys to navigate between dates', 'polite');
    }
  }

  /**
   * Announce dialog navigation
   */
  private announceDialogNavigation(context: NavigationContext): void {
    this.queueAnnouncement('Dialog opened. Use Tab to navigate, Escape to close', 'polite');
  }

  /**
   * Announce menu navigation
   */
  private announceMenuNavigation(context: NavigationContext): void {
    this.queueAnnouncement('Menu opened. Use arrow keys to navigate, Escape to close', 'polite');
  }

  /**
   * Format date for announcement
   */
  private formatDateForAnnouncement(date: Date): string {
    if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
      return 'Invalid date';
    }
    return formatLongDate(date);
  }


  /**
   * Get screen reader only CSS styles
   */
  private getScreenReaderOnlyStyles(): string {
    return `
      position: absolute !important;
      left: -10000px !important;
      width: 1px !important;
      height: 1px !important;
      overflow: hidden !important;
      clip: rect(1px, 1px, 1px, 1px) !important;
      clip-path: inset(50%) !important;
      white-space: nowrap !important;
    `;
  }

  /**
   * Delay utility for announcement queue processing
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Cleanup method for service destruction
   */
  ngOnDestroy(): void {
    if (this.politeRegion && this.politeRegion.parentNode) {
      this.politeRegion.parentNode.removeChild(this.politeRegion);
    }
    if (this.assertiveRegion && this.assertiveRegion.parentNode) {
      this.assertiveRegion.parentNode.removeChild(this.assertiveRegion);
    }
    if (this.statusRegion && this.statusRegion.parentNode) {
      this.statusRegion.parentNode.removeChild(this.statusRegion);
    }
  }
}
