import { TestBed } from '@angular/core/testing';
import { KeyboardNavigationService } from './keyboard-navigation.service';
import { 
  GridPosition, 
  NavigationDirection, 
  NavigationContext,
  KeyHandler 
} from '../interfaces/accessibility.interfaces';

describe('KeyboardNavigationService', () => {
  let service: KeyboardNavigationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [KeyboardNavigationService]
    });
    service = TestBed.inject(KeyboardNavigationService);
  });

  describe('Grid Navigation', () => {
    const mockContext: NavigationContext = {
      componentType: 'calendar',
      gridDimensions: { rows: 6, columns: 7 },
      availableActions: ['date-navigation', 'month-navigation'],
      wrapNavigation: false
    };

    it('should navigate left correctly', () => {
      const currentPos: GridPosition = { row: 2, column: 3 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.LEFT, mockContext);
      
      expect(newPos.row).toBe(2);
      expect(newPos.column).toBe(2);
    });

    it('should navigate right correctly', () => {
      const currentPos: GridPosition = { row: 2, column: 3 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.RIGHT, mockContext);
      
      expect(newPos.row).toBe(2);
      expect(newPos.column).toBe(4);
    });

    it('should navigate up correctly', () => {
      const currentPos: GridPosition = { row: 2, column: 3 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.UP, mockContext);
      
      expect(newPos.row).toBe(1);
      expect(newPos.column).toBe(3);
    });

    it('should navigate down correctly', () => {
      const currentPos: GridPosition = { row: 2, column: 3 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.DOWN, mockContext);
      
      expect(newPos.row).toBe(3);
      expect(newPos.column).toBe(3);
    });

    it('should navigate to home (beginning of row)', () => {
      const currentPos: GridPosition = { row: 2, column: 5 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.HOME, mockContext);
      
      expect(newPos.row).toBe(2);
      expect(newPos.column).toBe(0);
    });

    it('should navigate to end (end of row)', () => {
      const currentPos: GridPosition = { row: 2, column: 2 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.END, mockContext);
      
      expect(newPos.row).toBe(2);
      expect(newPos.column).toBe(6);
    });

    it('should respect grid boundaries - left edge', () => {
      const currentPos: GridPosition = { row: 2, column: 0 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.LEFT, mockContext);
      
      expect(newPos.row).toBe(2);
      expect(newPos.column).toBe(0); // Should stay at edge
    });

    it('should respect grid boundaries - right edge', () => {
      const currentPos: GridPosition = { row: 2, column: 6 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.RIGHT, mockContext);
      
      expect(newPos.row).toBe(2);
      expect(newPos.column).toBe(6); // Should stay at edge
    });

    it('should respect grid boundaries - top edge', () => {
      const currentPos: GridPosition = { row: 0, column: 3 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.UP, mockContext);
      
      expect(newPos.row).toBe(0); // Should stay at edge
      expect(newPos.column).toBe(3);
    });

    it('should respect grid boundaries - bottom edge', () => {
      const currentPos: GridPosition = { row: 5, column: 3 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.DOWN, mockContext);
      
      expect(newPos.row).toBe(5); // Should stay at edge
      expect(newPos.column).toBe(3);
    });

    it('should support wrap navigation', () => {
      const wrapContext: NavigationContext = {
        ...mockContext,
        wrapNavigation: true
      };

      // Test wrapping from end of row to beginning of next row
      const currentPos: GridPosition = { row: 2, column: 6 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.RIGHT, wrapContext);
      
      expect(newPos.row).toBe(3);
      expect(newPos.column).toBe(0);
    });

    it('should support wrap navigation from beginning to end of previous row', () => {
      const wrapContext: NavigationContext = {
        ...mockContext,
        wrapNavigation: true
      };

      const currentPos: GridPosition = { row: 2, column: 0 };
      const newPos = service.calculateNewPosition(currentPos, NavigationDirection.LEFT, wrapContext);
      
      expect(newPos.row).toBe(1);
      expect(newPos.column).toBe(6);
    });
  });

  describe('Keyboard Event Handling', () => {
    it('should detect arrow key navigation directions', () => {
      const leftEvent = new KeyboardEvent('keydown', { key: 'ArrowLeft' });
      const rightEvent = new KeyboardEvent('keydown', { key: 'ArrowRight' });
      const upEvent = new KeyboardEvent('keydown', { key: 'ArrowUp' });
      const downEvent = new KeyboardEvent('keydown', { key: 'ArrowDown' });

      const context: NavigationContext = {
        componentType: 'calendar',
        availableActions: ['date-navigation']
      };

      expect(service.handleKeyboardEvent(leftEvent, context)).toBe(true);
      expect(service.handleKeyboardEvent(rightEvent, context)).toBe(true);
      expect(service.handleKeyboardEvent(upEvent, context)).toBe(true);
      expect(service.handleKeyboardEvent(downEvent, context)).toBe(true);
    });

    it('should detect home and end keys', () => {
      const homeEvent = new KeyboardEvent('keydown', { key: 'Home' });
      const endEvent = new KeyboardEvent('keydown', { key: 'End' });

      const context: NavigationContext = {
        componentType: 'calendar',
        availableActions: ['date-navigation']
      };

      expect(service.handleKeyboardEvent(homeEvent, context)).toBe(true);
      expect(service.handleKeyboardEvent(endEvent, context)).toBe(true);
    });

    it('should detect page up and page down keys', () => {
      const pageUpEvent = new KeyboardEvent('keydown', { key: 'PageUp' });
      const pageDownEvent = new KeyboardEvent('keydown', { key: 'PageDown' });

      const context: NavigationContext = {
        componentType: 'calendar',
        availableActions: ['month-navigation']
      };

      expect(service.handleKeyboardEvent(pageUpEvent, context)).toBe(true);
      expect(service.handleKeyboardEvent(pageDownEvent, context)).toBe(true);
    });

    it('should ignore non-navigation keys', () => {
      const letterEvent = new KeyboardEvent('keydown', { key: 'a' });
      const numberEvent = new KeyboardEvent('keydown', { key: '1' });

      const context: NavigationContext = {
        componentType: 'calendar',
        availableActions: ['date-navigation']
      };

      expect(service.handleKeyboardEvent(letterEvent, context)).toBe(false);
      expect(service.handleKeyboardEvent(numberEvent, context)).toBe(false);
    });

    it('should prevent default for navigation keys', () => {
      const arrowEvent = new KeyboardEvent('keydown', { key: 'ArrowLeft' });
      spyOn(arrowEvent, 'preventDefault');

      const context: NavigationContext = {
        componentType: 'calendar',
        availableActions: ['date-navigation']
      };

      service.handleKeyboardEvent(arrowEvent, context);
      expect(arrowEvent.preventDefault).toHaveBeenCalled();
    });
  });

  describe('Custom Key Handlers', () => {
    it('should register and execute custom key handlers', () => {
      const mockHandler = jasmine.createSpy('mockHandler').and.returnValue(true);
      
      const keyHandler: KeyHandler = {
        key: 'Enter',
        handler: mockHandler,
        description: 'Test handler'
      };

      service.registerKeyHandler('Enter', keyHandler);

      const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' });
      const context: NavigationContext = {
        componentType: 'dialog',
        availableActions: ['activate']
      };

      const result = service.handleKeyboardEvent(enterEvent, context);

      expect(mockHandler).toHaveBeenCalledWith(enterEvent);
      expect(result).toBe(true);
    });

    it('should handle key handlers with modifiers', () => {
      const mockHandler = jasmine.createSpy('mockHandler').and.returnValue(true);
      
      const keyHandler: KeyHandler = {
        key: 'Tab',
        modifiers: { shift: true },
        handler: mockHandler,
        preventDefault: true,
        description: 'Shift+Tab handler'
      };

      service.registerKeyHandler('Shift+Tab', keyHandler);

      const shiftTabEvent = new KeyboardEvent('keydown', { 
        key: 'Tab', 
        shiftKey: true 
      });
      spyOn(shiftTabEvent, 'preventDefault');

      const context: NavigationContext = {
        componentType: 'dialog',
        availableActions: ['navigate']
      };

      service.handleKeyboardEvent(shiftTabEvent, context);

      expect(mockHandler).toHaveBeenCalledWith(shiftTabEvent);
      expect(shiftTabEvent.preventDefault).toHaveBeenCalled();
    });

    it('should unregister key handlers', () => {
      const mockHandler = jasmine.createSpy('mockHandler');
      
      const keyHandler: KeyHandler = {
        key: 'Escape',
        handler: mockHandler,
        description: 'Test handler'
      };

      service.registerKeyHandler('Escape', keyHandler);
      service.unregisterKeyHandler('Escape');

      const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' });
      const context: NavigationContext = {
        componentType: 'dialog',
        availableActions: ['close']
      };

      service.handleKeyboardEvent(escapeEvent, context);

      expect(mockHandler).not.toHaveBeenCalled();
    });

    it('should get registered handlers', () => {
      const keyHandler: KeyHandler = {
        key: 'F1',
        handler: () => true,
        description: 'Help handler'
      };

      service.registerKeyHandler('F1', keyHandler);
      
      const handlers = service.getRegisteredHandlers();
      expect(handlers.has('F1')).toBe(true);
      expect(handlers.get('F1')).toBe(keyHandler);
    });
  });

  describe('Focus Navigation', () => {
    let container: HTMLElement;
    let button1: HTMLElement;
    let button2: HTMLElement;
    let button3: HTMLElement;

    beforeEach(() => {
      container = document.createElement('div');
      button1 = document.createElement('button');
      button2 = document.createElement('button');
      button3 = document.createElement('button');
      
      button1.textContent = 'Button 1';
      button2.textContent = 'Button 2';
      button3.textContent = 'Button 3';
      
      container.appendChild(button1);
      container.appendChild(button2);
      container.appendChild(button3);
      
      document.body.appendChild(container);
    });

    afterEach(() => {
      if (container.parentNode) {
        container.parentNode.removeChild(container);
      }
    });

    it('should focus next element in tab order', () => {
      button1.focus();
      
      const nextElement = service.focusNext(button1, container);
      
      expect(nextElement).toBe(button2);
      expect(document.activeElement).toBe(button2);
    });

    it('should focus previous element in tab order', () => {
      button2.focus();
      
      const previousElement = service.focusPrevious(button2, container);
      
      expect(previousElement).toBe(button1);
      expect(document.activeElement).toBe(button1);
    });

    it('should return null when no next element exists', () => {
      button3.focus();
      
      const nextElement = service.focusNext(button3, container);
      
      expect(nextElement).toBe(null);
    });

    it('should return null when no previous element exists', () => {
      button1.focus();
      
      const previousElement = service.focusPrevious(button1, container);
      
      expect(previousElement).toBe(null);
    });
  });

  describe('Navigation Context Management', () => {
    it('should set and get navigation context', () => {
      const context: NavigationContext = {
        componentType: 'calendar',
        gridDimensions: { rows: 6, columns: 7 },
        availableActions: ['date-navigation'],
        wrapNavigation: true
      };

      service.setNavigationContext(context);
      
      const retrievedContext = service.getNavigationContext();
      expect(retrievedContext).toEqual(context);
    });

    it('should clear navigation context', () => {
      const context: NavigationContext = {
        componentType: 'dialog',
        availableActions: ['close']
      };

      service.setNavigationContext(context);
      service.clearNavigationContext();
      
      const retrievedContext = service.getNavigationContext();
      expect(retrievedContext).toBe(null);
    });
  });

  describe('Calendar Grid Navigation Integration', () => {
    it('should navigate calendar grid with keyboard events', () => {
      const currentPos: GridPosition = { row: 2, column: 3, date: new Date('2025-07-15') };
      const leftEvent = new KeyboardEvent('keydown', { key: 'ArrowLeft' });

      const result = service.navigateCalendarGrid(leftEvent, currentPos);
      
      expect(result).toBeTruthy();
      expect(result?.column).toBe(2);
      expect(result?.row).toBe(2);
    });

    it('should return null for non-navigation keys in calendar grid', () => {
      const currentPos: GridPosition = { row: 2, column: 3 };
      const letterEvent = new KeyboardEvent('keydown', { key: 'a' });

      const result = service.navigateCalendarGrid(letterEvent, currentPos);
      
      expect(result).toBe(null);
    });
  });
});
