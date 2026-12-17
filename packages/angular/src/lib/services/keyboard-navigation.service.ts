import { Injectable } from '@angular/core';
import { 
  GridPosition, 
  NavigationDirection, 
  NavigationContext, 
  KeyHandler 
} from '../interfaces/accessibility.interfaces';

/**
 * KeyboardNavigationService
 * 
 * Handles complex keyboard navigation patterns throughout the scheduler.
 * Provides grid navigation, dialog navigation, and custom key handler management.
 * 
 * Supports WCAG 2.1 keyboard navigation requirements including:
 * - Arrow key navigation in calendar grids
 * - Tab order management
 * - Focus trapping in dialogs
 * - Custom keyboard shortcuts
 */
@Injectable({
  providedIn: 'root'
})
export class KeyboardNavigationService {
  private keyHandlers = new Map<string, KeyHandler>();
  private activeContext: NavigationContext | null = null;

  constructor() {
    this.initializeDefaultHandlers();
  }

  /**
   * Navigate within a calendar grid based on keyboard input
   */
  navigateCalendarGrid(event: KeyboardEvent, currentPos: GridPosition): GridPosition | null {
    const direction = this.getNavigationDirection(event);
    if (!direction) {
      return null;
    }

    return this.calculateNewPosition(currentPos, direction, this.activeContext);
  }

  /**
   * Calculate new grid position based on direction and context
   */
  calculateNewPosition(
    currentPos: GridPosition, 
    direction: NavigationDirection, 
    context: NavigationContext | null
  ): GridPosition {
    const newPos = { ...currentPos };
    const gridDimensions = context?.gridDimensions || { rows: 6, columns: 7 }; // Default calendar grid

    switch (direction) {
      case NavigationDirection.LEFT:
        newPos.column = Math.max(0, newPos.column - 1);
        if (newPos.column === 0 && context?.wrapNavigation && newPos.row > 0) {
          newPos.row--;
          newPos.column = gridDimensions.columns - 1;
        }
        break;

      case NavigationDirection.RIGHT:
        newPos.column = Math.min(gridDimensions.columns - 1, newPos.column + 1);
        if (newPos.column === gridDimensions.columns - 1 && context?.wrapNavigation && newPos.row < gridDimensions.rows - 1) {
          newPos.row++;
          newPos.column = 0;
        }
        break;

      case NavigationDirection.UP:
        newPos.row = Math.max(0, newPos.row - 1);
        break;

      case NavigationDirection.DOWN:
        newPos.row = Math.min(gridDimensions.rows - 1, newPos.row + 1);
        break;

      case NavigationDirection.HOME:
        newPos.column = 0;
        break;

      case NavigationDirection.END:
        newPos.column = gridDimensions.columns - 1;
        break;

      case NavigationDirection.PAGE_UP:
        // Navigate to previous month (handled by parent component)
        break;

      case NavigationDirection.PAGE_DOWN:
        // Navigate to next month (handled by parent component)
        break;
    }

    // Update date if position changed
    if (newPos.row !== currentPos.row || newPos.column !== currentPos.column) {
      newPos.date = this.calculateDateFromPosition(newPos);
    }

    return newPos;
  }

  /**
   * Handle keyboard event and execute appropriate navigation
   */
  handleKeyboardEvent(event: KeyboardEvent, context: NavigationContext): boolean {
    this.activeContext = context;
    
    const keyString = this.getKeyString(event);
    const handler = this.keyHandlers.get(keyString);
    
    if (handler) {
      const result = handler.handler(event);
      
      if (handler.preventDefault) {
        event.preventDefault();
      }
      
      if (handler.stopPropagation) {
        event.stopPropagation();
      }
      
      return result !== false;
    }

    // Handle standard navigation keys if no custom handler
    const direction = this.getNavigationDirection(event);
    if (direction && context.componentType === 'calendar') {
      event.preventDefault();
      return true;
    }

    return false;
  }

  /**
   * Register a custom keyboard handler
   */
  registerKeyHandler(key: string, handler: KeyHandler): void {
    this.keyHandlers.set(key, handler);
  }

  /**
   * Unregister a keyboard handler
   */
  unregisterKeyHandler(key: string): void {
    this.keyHandlers.delete(key);
  }

  /**
   * Get all registered key handlers
   */
  getRegisteredHandlers(): Map<string, KeyHandler> {
    return new Map(this.keyHandlers);
  }

  /**
   * Focus the next focusable element in tab order
   */
  focusNext(currentElement: HTMLElement, container?: HTMLElement): HTMLElement | null {
    const focusableElements = this.getFocusableElements(container || document.body);
    const currentIndex = focusableElements.indexOf(currentElement);
    
    if (currentIndex >= 0 && currentIndex < focusableElements.length - 1) {
      const nextElement = focusableElements[currentIndex + 1];
      nextElement.focus();
      return nextElement;
    }
    
    return null;
  }

  /**
   * Focus the previous focusable element in tab order
   */
  focusPrevious(currentElement: HTMLElement, container?: HTMLElement): HTMLElement | null {
    const focusableElements = this.getFocusableElements(container || document.body);
    const currentIndex = focusableElements.indexOf(currentElement);
    
    if (currentIndex > 0) {
      const previousElement = focusableElements[currentIndex - 1];
      previousElement.focus();
      return previousElement;
    }
    
    return null;
  }

  /**
   * Set navigation context for current component
   */
  setNavigationContext(context: NavigationContext): void {
    this.activeContext = context;
  }

  /**
   * Clear navigation context
   */
  clearNavigationContext(): void {
    this.activeContext = null;
  }

  /**
   * Get current navigation context
   */
  getNavigationContext(): NavigationContext | null {
    return this.activeContext;
  }

  /**
   * Initialize default keyboard handlers
   */
  private initializeDefaultHandlers(): void {
    // Escape key handler
    this.registerKeyHandler('Escape', {
      key: 'Escape',
      handler: (event) => {
        // Let components handle escape key
        return false;
      },
      description: 'Close dialogs and menus'
    });

    // Enter key handler
    this.registerKeyHandler('Enter', {
      key: 'Enter',
      handler: (event) => {
        // Let components handle enter key
        return false;
      },
      description: 'Activate focused element'
    });

    // Space key handler
    this.registerKeyHandler(' ', {
      key: ' ',
      handler: (event) => {
        // Let components handle space key
        return false;
      },
      description: 'Activate focused element'
    });

    // Tab navigation handlers
    this.registerKeyHandler('Tab', {
      key: 'Tab',
      handler: (event) => {
        if (this.activeContext?.componentType === 'dialog') {
          // Let focus trap handle tab navigation in dialogs
          return false;
        }
        return true;
      },
      description: 'Navigate to next focusable element'
    });

    this.registerKeyHandler('Shift+Tab', {
      key: 'Tab',
      modifiers: { shift: true },
      handler: (event) => {
        if (this.activeContext?.componentType === 'dialog') {
          // Let focus trap handle shift+tab navigation in dialogs
          return false;
        }
        return true;
      },
      description: 'Navigate to previous focusable element'
    });
  }

  /**
   * Convert keyboard event to navigation direction
   */
  private getNavigationDirection(event: KeyboardEvent): NavigationDirection | null {
    switch (event.key) {
      case 'ArrowLeft':
        return NavigationDirection.LEFT;
      case 'ArrowRight':
        return NavigationDirection.RIGHT;
      case 'ArrowUp':
        return NavigationDirection.UP;
      case 'ArrowDown':
        return NavigationDirection.DOWN;
      case 'Home':
        return NavigationDirection.HOME;
      case 'End':
        return NavigationDirection.END;
      case 'PageUp':
        return NavigationDirection.PAGE_UP;
      case 'PageDown':
        return NavigationDirection.PAGE_DOWN;
      default:
        return null;
    }
  }

  /**
   * Generate key string for handler registration
   */
  private getKeyString(event: KeyboardEvent): string {
    const modifiers = [];
    
    if (event.ctrlKey) modifiers.push('Ctrl');
    if (event.altKey) modifiers.push('Alt');
    if (event.shiftKey) modifiers.push('Shift');
    if (event.metaKey) modifiers.push('Meta');
    
    const key = event.key;
    
    return modifiers.length > 0 ? `${modifiers.join('+')}+${key}` : key;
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
   * Calculate date from grid position
   * This should be implemented based on the specific calendar logic
   */
  private calculateDateFromPosition(position: GridPosition): Date {
    // This is a placeholder - the actual implementation should be provided
    // by the calendar component that knows the current month/year context
    return new Date();
  }
}
