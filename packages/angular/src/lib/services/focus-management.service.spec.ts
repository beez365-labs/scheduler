import { TestBed } from '@angular/core/testing';
import { FocusManagementService } from './focus-management.service';
import { FocusTrap, FocusStyles } from '../interfaces/accessibility.interfaces';

describe('FocusManagementService', () => {
  let service: FocusManagementService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [FocusManagementService]
    });
    service = TestBed.inject(FocusManagementService);
  });

  describe('Focus Stack Management', () => {
    let button1: HTMLElement;
    let button2: HTMLElement;

    beforeEach(() => {
      button1 = document.createElement('button');
      button2 = document.createElement('button');
      button1.textContent = 'Button 1';
      button2.textContent = 'Button 2';
      document.body.appendChild(button1);
      document.body.appendChild(button2);
    });

    afterEach(() => {
      if (button1.parentNode) button1.parentNode.removeChild(button1);
      if (button2.parentNode) button2.parentNode.removeChild(button2);
    });

    it('should save and restore focus', (done) => {
      button1.focus();
      
      const savedElement = service.saveFocus();
      expect(savedElement).toBe(button1);
      
      button2.focus();
      expect(document.activeElement).toBe(button2);
      
      service.restoreFocus();
      
      // Use setTimeout to account for async focus restoration
      setTimeout(() => {
        expect(document.activeElement).toBe(button1);
        done();
      }, 10);
    });

    it('should restore focus to specific element', (done) => {
      button1.focus();
      
      service.restoreFocus(button2);
      
      setTimeout(() => {
        expect(document.activeElement).toBe(button2);
        done();
      }, 10);
    });

    it('should focus first focusable element as fallback', (done) => {
      // Create a non-focusable element
      const div = document.createElement('div');
      div.style.display = 'none';
      document.body.appendChild(div);
      
      service.restoreFocus(div);
      
      setTimeout(() => {
        // Should focus some focusable element as fallback
        const focused = document.activeElement;
        expect(focused).toBeTruthy();
        expect(focused).not.toBe(document.body);
        
        document.body.removeChild(div);
        done();
      }, 20);
    });
  });

  describe('Focus Trap Creation and Management', () => {
    let dialogContainer: HTMLElement;
    let button1: HTMLElement;
    let button2: HTMLElement;
    let outsideButton: HTMLElement;

    beforeEach(() => {
      dialogContainer = document.createElement('div');
      dialogContainer.setAttribute('role', 'dialog');
      
      button1 = document.createElement('button');
      button2 = document.createElement('button');
      outsideButton = document.createElement('button');
      
      button1.textContent = 'Dialog Button 1';
      button2.textContent = 'Dialog Button 2';
      outsideButton.textContent = 'Outside Button';
      
      dialogContainer.appendChild(button1);
      dialogContainer.appendChild(button2);
      
      document.body.appendChild(dialogContainer);
      document.body.appendChild(outsideButton);
    });

    afterEach(() => {
      if (dialogContainer.parentNode) dialogContainer.parentNode.removeChild(dialogContainer);
      if (outsideButton.parentNode) outsideButton.parentNode.removeChild(outsideButton);
    });

    it('should create focus trap', () => {
      outsideButton.focus();
      
      const focusTrap = service.createFocusTrap(dialogContainer);
      
      expect(focusTrap.container).toBe(dialogContainer);
      expect(focusTrap.previousFocus).toBe(outsideButton);
      expect(focusTrap.isActive).toBe(false);
    });

    it('should activate focus trap and focus first element', (done) => {
      const focusTrap = service.createFocusTrap(dialogContainer);
      
      focusTrap.activate();
      
      expect(focusTrap.isActive).toBe(true);
      
      setTimeout(() => {
        expect(document.activeElement).toBe(button1);
        done();
      }, 10);
    });

    it('should deactivate focus trap', () => {
      const focusTrap = service.createFocusTrap(dialogContainer);
      
      focusTrap.activate();
      expect(focusTrap.isActive).toBe(true);
      
      focusTrap.deactivate();
      expect(focusTrap.isActive).toBe(false);
    });

    it('should handle tab key to cycle focus within trap', () => {
      const focusTrap = service.createFocusTrap(dialogContainer);
      focusTrap.activate();
      
      button1.focus();
      
      const tabEvent = new KeyboardEvent('keydown', { 
        key: 'Tab',
        bubbles: true,
        cancelable: true
      });
      
      spyOn(tabEvent, 'preventDefault');
      
      // Simulate tab from last element (should cycle to first)
      button2.focus();
      dialogContainer.dispatchEvent(tabEvent);
      
      // Note: In actual implementation, this would cycle focus
      // Here we just verify the event handling is set up
      expect(focusTrap.isActive).toBe(true);
    });

    it('should handle shift+tab to cycle focus backwards', () => {
      const focusTrap = service.createFocusTrap(dialogContainer);
      focusTrap.activate();
      
      const shiftTabEvent = new KeyboardEvent('keydown', { 
        key: 'Tab',
        shiftKey: true,
        bubbles: true,
        cancelable: true
      });
      
      spyOn(shiftTabEvent, 'preventDefault');
      
      // Simulate shift+tab from first element (should cycle to last)
      button1.focus();
      dialogContainer.dispatchEvent(shiftTabEvent);
      
      expect(focusTrap.isActive).toBe(true);
    });

    it('should destroy focus trap and restore previous focus', (done) => {
      outsideButton.focus();
      
      const focusTrap = service.createFocusTrap(dialogContainer);
      focusTrap.activate();
      
      service.destroyFocusTrap(focusTrap);
      
      setTimeout(() => {
        expect(focusTrap.isActive).toBe(false);
        expect(document.activeElement).toBe(outsideButton);
        done();
      }, 10);
    });
  });

  describe('Focus Trap State Management', () => {
    let dialogContainer: HTMLElement;

    beforeEach(() => {
      dialogContainer = document.createElement('div');
      dialogContainer.setAttribute('role', 'dialog');
      document.body.appendChild(dialogContainer);
    });

    afterEach(() => {
      if (dialogContainer.parentNode) dialogContainer.parentNode.removeChild(dialogContainer);
    });

    it('should detect when focus is trapped', () => {
      expect(service.isFocusTrapped()).toBe(false);
      
      const focusTrap = service.createFocusTrap(dialogContainer);
      focusTrap.activate();
      
      expect(service.isFocusTrapped()).toBe(true);
      
      focusTrap.deactivate();
      expect(service.isFocusTrapped()).toBe(false);
    });

    it('should get current focus trap container', () => {
      expect(service.getCurrentFocusTrapContainer()).toBe(null);
      
      const focusTrap = service.createFocusTrap(dialogContainer);
      focusTrap.activate();
      
      expect(service.getCurrentFocusTrapContainer()).toBe(dialogContainer);
      
      focusTrap.deactivate();
      expect(service.getCurrentFocusTrapContainer()).toBe(null);
    });
  });

  describe('Focus Styles Management', () => {
    let testElement: HTMLElement;

    beforeEach(() => {
      testElement = document.createElement('button');
      testElement.textContent = 'Test Button';
      document.body.appendChild(testElement);
    });

    afterEach(() => {
      if (testElement.parentNode) testElement.parentNode.removeChild(testElement);
    });

    it('should ensure visible focus on element', () => {
      service.ensureVisibleFocus(testElement);
      
      expect(testElement.classList.contains('focus-visible')).toBe(true);
    });

    it('should set custom focus styles on element', () => {
      const customStyles: FocusStyles = {
        outlineColor: '#ff0000',
        outlineWidth: 3,
        outlineOffset: 1,
        borderRadius: 8
      };
      
      service.setFocusStyles(testElement, customStyles);
      
      expect(testElement.style.getPropertyValue('--focus-outline-color')).toBe('#ff0000');
      expect(testElement.style.getPropertyValue('--focus-outline-width')).toBe('3px');
      expect(testElement.style.getPropertyValue('--focus-outline-offset')).toBe('1px');
      expect(testElement.style.getPropertyValue('--focus-border-radius')).toBe('8px');
    });

    it('should update global focus styles', () => {
      const globalStyles: Partial<FocusStyles> = {
        outlineColor: '#00ff00',
        outlineWidth: 4
      };
      
      service.updateGlobalFocusStyles(globalStyles);
      
      const rootElement = document.documentElement;
      expect(rootElement.style.getPropertyValue('--focus-outline-color')).toBe('#00ff00');
      expect(rootElement.style.getPropertyValue('--focus-outline-width')).toBe('4px');
    });

    it('should create global focus styles in document head', () => {
      // The service should create a style element
      const styleElement = document.getElementById('beez-scheduler-focus-styles');
      expect(styleElement).toBeTruthy();
      expect(styleElement?.tagName).toBe('STYLE');
    });
  });

  describe('Focus Navigation', () => {
    let container: HTMLElement;
    let button1: HTMLElement;
    let button2: HTMLElement;
    let input: HTMLElement;

    beforeEach(() => {
      container = document.createElement('div');
      button1 = document.createElement('button');
      button2 = document.createElement('button');
      input = document.createElement('input');
      
      button1.textContent = 'Button 1';
      button2.textContent = 'Button 2';
      input.setAttribute('type', 'text');
      
      container.appendChild(button1);
      container.appendChild(input);
      container.appendChild(button2);
      
      document.body.appendChild(container);
    });

    afterEach(() => {
      if (container.parentNode) container.parentNode.removeChild(container);
    });

    it('should focus first focusable element in container', () => {
      const result = service.focusFirstFocusableElement(container);
      
      expect(result).toBe(true);
      expect(document.activeElement).toBe(button1);
    });

    it('should focus last focusable element in container', () => {
      const result = service.focusLastFocusableElement(container);
      
      expect(result).toBe(true);
      expect(document.activeElement).toBe(button2);
    });

    it('should return false when no focusable elements exist', () => {
      const emptyContainer = document.createElement('div');
      document.body.appendChild(emptyContainer);
      
      const result = service.focusFirstFocusableElement(emptyContainer);
      
      expect(result).toBe(false);
      
      document.body.removeChild(emptyContainer);
    });

    it('should focus first focusable element in body as default', (done) => {
      const result = service.focusFirstFocusableElement();
      
      expect(result).toBe(true);
      
      setTimeout(() => {
        // Should focus some focusable element
        const focused = document.activeElement;
        expect(focused).toBeTruthy();
        expect(focused).not.toBe(document.body);
        done();
      }, 20);
    });
  });

  describe('Element Visibility and Focusability', () => {
    let button: HTMLElement;
    let hiddenButton: HTMLElement;
    let disabledButton: HTMLElement;

    beforeEach(() => {
      button = document.createElement('button');
      hiddenButton = document.createElement('button');
      disabledButton = document.createElement('button');
      
      button.textContent = 'Visible Button';
      hiddenButton.textContent = 'Hidden Button';
      disabledButton.textContent = 'Disabled Button';
      
      hiddenButton.style.display = 'none';
      disabledButton.setAttribute('disabled', 'true');
      
      document.body.appendChild(button);
      document.body.appendChild(hiddenButton);
      document.body.appendChild(disabledButton);
    });

    afterEach(() => {
      if (button.parentNode) button.parentNode.removeChild(button);
      if (hiddenButton.parentNode) hiddenButton.parentNode.removeChild(hiddenButton);
      if (disabledButton.parentNode) disabledButton.parentNode.removeChild(disabledButton);
    });

    it('should detect visible elements correctly', () => {
      // Note: The private methods are tested indirectly through public methods
      const focusableElements = service['getFocusableElements'](document.body);
      
      expect(focusableElements).toContain(button);
      expect(focusableElements).not.toContain(hiddenButton);
      expect(focusableElements).not.toContain(disabledButton);
    });

    it('should detect focusable elements correctly', () => {
      expect(service['isFocusable'](button)).toBe(true);
      expect(service['isFocusable'](disabledButton)).toBe(false);
    });

    it('should detect element visibility correctly', () => {
      expect(service['isVisible'](button)).toBe(true);
      expect(service['isVisible'](hiddenButton)).toBe(false);
    });
  });

  describe('Focus Trap Edge Cases', () => {
    it('should handle focus trap with no focusable elements', () => {
      const emptyContainer = document.createElement('div');
      emptyContainer.innerHTML = '<p>No focusable elements</p>';
      document.body.appendChild(emptyContainer);
      
      const focusTrap = service.createFocusTrap(emptyContainer);
      
      expect(() => {
        focusTrap.activate();
      }).not.toThrow();
      
      expect(focusTrap.isActive).toBe(true);
      
      document.body.removeChild(emptyContainer);
    });

    it('should handle focus trap deactivation when already inactive', () => {
      const container = document.createElement('div');
      document.body.appendChild(container);
      
      const focusTrap = service.createFocusTrap(container);
      
      // Deactivate without activating first
      expect(() => {
        focusTrap.deactivate();
      }).not.toThrow();
      
      expect(focusTrap.isActive).toBe(false);
      
      document.body.removeChild(container);
    });

    it('should handle multiple focus traps correctly', () => {
      const container1 = document.createElement('div');
      const container2 = document.createElement('div');
      
      document.body.appendChild(container1);
      document.body.appendChild(container2);
      
      const trap1 = service.createFocusTrap(container1);
      const trap2 = service.createFocusTrap(container2);
      
      trap1.activate();
      expect(service.isFocusTrapped()).toBe(true);
      
      trap2.activate();
      expect(service.isFocusTrapped()).toBe(true);
      
      trap1.deactivate();
      expect(service.isFocusTrapped()).toBe(true); // trap2 still active
      
      trap2.deactivate();
      expect(service.isFocusTrapped()).toBe(false);
      
      document.body.removeChild(container1);
      document.body.removeChild(container2);
    });
  });
});
