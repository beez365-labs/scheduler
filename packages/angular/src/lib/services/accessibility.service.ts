import { Injectable, inject } from '@angular/core';
import { 
  AccessibilityConfig, 
  AriaAttributes, 
  LabelContext, 
  AriaPriority 
} from '../interfaces/accessibility.interfaces';
import { dayLabel } from '@beez365/scheduler-core';
import { AnnouncementService } from './announcement.service';

/**
 * AccessibilityService
 * 
 * Central hub for accessibility utilities and configurations.
 * Provides ARIA management, announcement utilities, and accessibility configuration.
 * 
 * This service follows WCAG 2.1 AA guidelines and modern accessibility best practices.
 */
@Injectable({
  providedIn: 'root'
})
export class AccessibilityService {
  private config: AccessibilityConfig = {
    enableKeyboardNavigation: true,
    enableScreenReaderSupport: true,
    focusTrapDialogs: true,
    announceChanges: true,
    supportHighContrast: true,
    respectReducedMotion: true
  };

  /** The one place that speaks to screen readers: its live regions are the only ones (proposal P4). */
  private readonly announcements = inject(AnnouncementService);

  constructor() {
    this.detectUserPreferences();
  }

  /**
   * Get current accessibility configuration
   */
  getConfig(): AccessibilityConfig {
    return { ...this.config };
  }

  /**
   * Update accessibility configuration
   */
  updateConfig(newConfig: Partial<AccessibilityConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.applyConfigChanges();
  }

  /**
   * Generate accessible labels based on context
   */
  generateAriaLabel(context: LabelContext): string {
    switch (context.elementType) {
      case 'date':
        return this.generateDateLabel(context);
      case 'event':
        return this.generateEventLabel(context);
      case 'button':
        return this.generateButtonLabel(context);
      case 'dialog':
        return this.generateDialogLabel(context);
      case 'navigation':
        return this.generateNavigationLabel(context);
      default:
        return context.content.toString();
    }
  }

  /**
   * Set ARIA attributes on an element
   */
  setAriaAttributes(element: HTMLElement, attributes: AriaAttributes): void {
    Object.entries(attributes).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === 'role' || key === 'tabindex') {
          element.setAttribute(key, value.toString());
        } else {
          element.setAttribute(key, value.toString());
        }
      } else {
        element.removeAttribute(key);
      }
    });
  }

  /**
   * Announce message to screen readers
   */
  announce(message: string, priority: AriaPriority = 'polite'): void {
    if (!this.config.enableScreenReaderSupport || !message.trim()) {
      return;
    }
    this.announcements.queueAnnouncement(message, priority);
  }


  /**
   * Announce error messages
   */
  announceError(error: string): void {
    this.announce(`Error: ${error}`, 'assertive');
  }

  /**
   * Announce success messages
   */
  announceSuccess(message: string): void {
    this.announce(`Success: ${message}`, 'polite');
  }

  /**
   * Check if an element is focusable
   */
  isFocusable(element: HTMLElement): boolean {
    const focusableSelectors = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ];

    return focusableSelectors.some(selector => element.matches(selector)) ||
           (element.tabIndex >= 0 && !element.hasAttribute('disabled'));
  }

  /**
   * Get all focusable elements within a container
   */
  getFocusableElements(container: HTMLElement): HTMLElement[] {
    const focusableSelectors = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ].join(', ');

    const elements = Array.from(container.querySelectorAll(focusableSelectors)) as HTMLElement[];
    
    return elements.filter(element => {
      return this.isVisible(element) && !element.hasAttribute('aria-hidden');
    });
  }

  /**
   * Check if an element is visible
   */
  isVisible(element: HTMLElement): boolean {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           element.offsetParent !== null;
  }

  /**
   * Get appropriate color contrast ratio
   */
  getContrastRatio(foreground: string, background: string): number {
    // Simplified contrast calculation - in production, use a proper color contrast library
    const getLuminance = (color: string): number => {
      // This is a simplified version - implement proper luminance calculation
      const hex = color.replace('#', '');
      const r = parseInt(hex.substr(0, 2), 16) / 255;
      const g = parseInt(hex.substr(2, 2), 16) / 255;
      const b = parseInt(hex.substr(4, 2), 16) / 255;
      
      const sRGB = [r, g, b].map(c => 
        c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
      );
      
      return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
    };

    const l1 = getLuminance(foreground);
    const l2 = getLuminance(background);
    
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  /**
   * Detect user accessibility preferences
   */
  private detectUserPreferences(): void {
    // Detect reduced motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.config.respectReducedMotion = true;
    }

    // Detect high contrast preference
    if (window.matchMedia('(prefers-contrast: high)').matches) {
      this.config.supportHighContrast = true;
    }

    // Listen for changes in preferences
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
      this.config.respectReducedMotion = e.matches;
      this.applyConfigChanges();
    });

    window.matchMedia('(prefers-contrast: high)').addEventListener('change', (e) => {
      this.config.supportHighContrast = e.matches;
      this.applyConfigChanges();
    });
  }

  /**
   * Apply configuration changes to the DOM
   */
  private applyConfigChanges(): void {
    const rootElement = document.documentElement;
    
    // Apply reduced motion
    if (this.config.respectReducedMotion) {
      rootElement.style.setProperty('--animation-duration', '0.01ms');
      rootElement.style.setProperty('--transition-duration', '0.01ms');
    } else {
      rootElement.style.removeProperty('--animation-duration');
      rootElement.style.removeProperty('--transition-duration');
    }

    // Apply high contrast mode
    if (this.config.supportHighContrast) {
      rootElement.classList.add('high-contrast');
    } else {
      rootElement.classList.remove('high-contrast');
    }
  }

  /**
   * Generate date-specific labels
   */
  private generateDateLabel(context: LabelContext): string {
    return dayLabel(context.content as Date, {
      isToday: context.context?.isToday,
      isSelected: context.context?.isSelected,
      eventCount: context.context?.events?.length ?? 0
    });
  }


  /**
   * Generate event-specific labels
   */
  private generateEventLabel(context: LabelContext): string {
    return `Event: ${context.content}`;
  }

  /**
   * Generate button-specific labels
   */
  private generateButtonLabel(context: LabelContext): string {
    return context.content.toString();
  }

  /**
   * Generate dialog-specific labels
   */
  private generateDialogLabel(context: LabelContext): string {
    return `${context.content} Dialog`;
  }

  /**
   * Generate navigation-specific labels
   */
  private generateNavigationLabel(context: LabelContext): string {
    return `Navigate to ${context.content}`;
  }
}
