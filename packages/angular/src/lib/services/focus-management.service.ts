import { Injectable } from '@angular/core';
import { FocusTrap, FocusStyles } from '../interfaces/accessibility.interfaces';

/**
 * FocusManagementService
 * 
 * Manages focus states and transitions throughout the scheduler application.
 * Provides focus trap functionality for dialogs and focus restoration capabilities.
 * 
 * Implements WCAG 2.1 focus management requirements:
 * - Visible focus indicators
 * - Focus trapping in modal dialogs
 * - Focus restoration when dialogs close
 * - Logical focus order management
 */
@Injectable({
  providedIn: 'root'
})
export class FocusManagementService {
  private focusStack: (HTMLElement | null)[] = [];
  private activeFocusTraps = new Set<FocusTrap>();
  private focusStyles: FocusStyles = {
    outlineColor: 'var(--beez-scheduler-focus-ring)',
    outlineWidth: 2,
    outlineOffset: 2,
    outlineStyle: 'solid',
    borderRadius: 4
  };

  constructor() {
    this.initializeFocusStyles();
  }

  /**
   * Save the currently focused element to the focus stack
   */
  saveFocus(): HTMLElement | null {
    const activeElement = document.activeElement as HTMLElement;
    this.focusStack.push(activeElement);
    return activeElement;
  }

  /**
   * Restore focus to a specific element or the last saved focus
   */
  restoreFocus(element?: HTMLElement): void {
    let targetElement = element;
    
    if (!targetElement && this.focusStack.length > 0) {
      targetElement = this.focusStack.pop() || undefined;
    }
    
    if (targetElement && this.isVisible(targetElement) && this.isFocusable(targetElement)) {
      // Small delay to ensure the element is ready to receive focus
      setTimeout(() => {
        targetElement!.focus();
      }, 0);
    } else {
      // Fallback to the first focusable element in the body
      this.focusFirstFocusableElement();
    }
  }

  /**
   * Create a focus trap for a modal dialog
   */
  createFocusTrap(container: HTMLElement): FocusTrap {
    const previousFocus = document.activeElement as HTMLElement;
    
    const focusTrap: FocusTrap = {
      container,
      previousFocus,
      isActive: false,
      activate: () => this.activateFocusTrap(focusTrap),
      deactivate: () => this.deactivateFocusTrap(focusTrap),
      updateFocusableElements: () => this.updateFocusableElements(focusTrap)
    };

    return focusTrap;
  }

  /**
   * Destroy a focus trap and restore focus
   */
  destroyFocusTrap(trap: FocusTrap): void {
    this.deactivateFocusTrap(trap);
    
    if (trap.previousFocus && this.isVisible(trap.previousFocus) && this.isFocusable(trap.previousFocus)) {
      trap.previousFocus.focus();
    }
  }

  /**
   * Ensure an element has visible focus indicators
   */
  ensureVisibleFocus(element: HTMLElement): void {
    if (!element.classList.contains('focus-visible')) {
      element.classList.add('focus-visible');
    }
    
    this.applyFocusStyles(element);
  }

  /**
   * Set custom focus styles for an element
   */
  setFocusStyles(element: HTMLElement, styles: FocusStyles): void {
    const computedStyles = { ...this.focusStyles, ...styles };
    
    element.style.setProperty('--focus-outline-color', computedStyles.outlineColor || 'var(--beez-scheduler-focus-ring)');
    element.style.setProperty('--focus-outline-width', `${computedStyles.outlineWidth || 2}px`);
    element.style.setProperty('--focus-outline-offset', `${computedStyles.outlineOffset || 2}px`);
    element.style.setProperty('--focus-outline-style', computedStyles.outlineStyle || 'solid');
    element.style.setProperty('--focus-border-radius', `${computedStyles.borderRadius || 4}px`);
    
    if (computedStyles.boxShadow) {
      element.style.setProperty('--focus-box-shadow', computedStyles.boxShadow);
    }
  }

  /**
   * Update global focus styles
   */
  updateGlobalFocusStyles(styles: Partial<FocusStyles>): void {
    this.focusStyles = { ...this.focusStyles, ...styles };
    this.applyGlobalFocusStyles();
  }

  /**
   * Focus the first focusable element in a container
   */
  focusFirstFocusableElement(container: HTMLElement = document.body): boolean {
    const focusableElements = this.getFocusableElements(container);
    
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
      return true;
    }
    
    return false;
  }

  /**
   * Focus the last focusable element in a container
   */
  focusLastFocusableElement(container: HTMLElement = document.body): boolean {
    const focusableElements = this.getFocusableElements(container);
    
    if (focusableElements.length > 0) {
      focusableElements[focusableElements.length - 1].focus();
      return true;
    }
    
    return false;
  }

  /**
   * Check if focus is currently trapped
   */
  isFocusTrapped(): boolean {
    return this.activeFocusTraps.size > 0;
  }

  /**
   * Get the current focus trap container
   */
  getCurrentFocusTrapContainer(): HTMLElement | null {
    for (const trap of this.activeFocusTraps) {
      if (trap.isActive) {
        return trap.container;
      }
    }
    return null;
  }

  /**
   * Activate a focus trap
   */
  private activateFocusTrap(trap: FocusTrap): void {
    if (trap.isActive) {
      return;
    }

    trap.isActive = true;
    this.activeFocusTraps.add(trap);

    // Add event listener for tab key trapping
    trap.container.addEventListener('keydown', this.handleFocusTrapKeydown.bind(this, trap));
    
    // Focus the first focusable element in the trap
    this.focusFirstFocusableElement(trap.container);
  }

  /**
   * Deactivate a focus trap
   */
  private deactivateFocusTrap(trap: FocusTrap): void {
    if (!trap.isActive) {
      return;
    }

    trap.isActive = false;
    this.activeFocusTraps.delete(trap);

    // Remove event listener
    trap.container.removeEventListener('keydown', this.handleFocusTrapKeydown.bind(this, trap));
  }

  /**
   * Handle keydown events for focus trapping
   */
  private handleFocusTrapKeydown(trap: FocusTrap, event: KeyboardEvent): void {
    if (event.key !== 'Tab') {
      return;
    }

    const focusableElements = this.getFocusableElements(trap.container);
    
    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    if (event.shiftKey) {
      // Shift + Tab (backward)
      if (document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      }
    } else {
      // Tab (forward)
      if (document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }
  }

  /**
   * Update focusable elements for a focus trap
   */
  private updateFocusableElements(trap: FocusTrap): void {
    // This method can be called when the DOM inside the trap changes
    // The actual focusable elements are retrieved dynamically in handleFocusTrapKeydown
  }

  /**
   * Initialize focus styles in the document
   */
  private initializeFocusStyles(): void {
    this.applyGlobalFocusStyles();
  }

  /**
   * Apply global focus styles to the document
   */
  private applyGlobalFocusStyles(): void {
    const rootElement = document.documentElement;
    
    rootElement.style.setProperty('--focus-outline-color', this.focusStyles.outlineColor || 'var(--beez-scheduler-focus-ring)');
    rootElement.style.setProperty('--focus-outline-width', `${this.focusStyles.outlineWidth || 2}px`);
    rootElement.style.setProperty('--focus-outline-offset', `${this.focusStyles.outlineOffset || 2}px`);
    rootElement.style.setProperty('--focus-outline-style', this.focusStyles.outlineStyle || 'solid');
    rootElement.style.setProperty('--focus-border-radius', `${this.focusStyles.borderRadius || 4}px`);
    
    // Add global focus styles if they don't exist
    if (!document.getElementById('beez-scheduler-focus-styles')) {
      const styleElement = document.createElement('style');
      styleElement.id = 'beez-scheduler-focus-styles';
      styleElement.textContent = `
        .focus-visible,
        *:focus-visible {
          outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color) !important;
          outline-offset: var(--focus-outline-offset) !important;
          border-radius: var(--focus-border-radius) !important;
        }
        
        /* High contrast mode support */
        @media (prefers-contrast: high) {
          .focus-visible,
          *:focus-visible {
            outline: 3px solid CanvasText !important;
            outline-offset: 2px !important;
          }
        }
        
        /* Remove default focus outlines for mouse users */
        *:focus:not(.focus-visible) {
          outline: none;
        }
      `;
      document.head.appendChild(styleElement);
    }
  }

  /**
   * Apply focus styles to a specific element
   */
  private applyFocusStyles(element: HTMLElement): void {
    element.style.setProperty('--focus-outline-color', this.focusStyles.outlineColor || 'var(--beez-scheduler-focus-ring)');
    element.style.setProperty('--focus-outline-width', `${this.focusStyles.outlineWidth || 2}px`);
    element.style.setProperty('--focus-outline-offset', `${this.focusStyles.outlineOffset || 2}px`);
    element.style.setProperty('--focus-outline-style', this.focusStyles.outlineStyle || 'solid');
    element.style.setProperty('--focus-border-radius', `${this.focusStyles.borderRadius || 4}px`);
  }

  /**
   * Get all focusable elements within a container
   */
  private getFocusableElements(container: HTMLElement): HTMLElement[] {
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
  private isVisible(element: HTMLElement): boolean {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           element.offsetParent !== null;
  }

  /**
   * Check if an element is focusable
   */
  private isFocusable(element: HTMLElement): boolean {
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
}
