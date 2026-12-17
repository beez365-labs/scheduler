import { TestBed } from '@angular/core/testing';
import { AccessibilityService } from './accessibility.service';
import { AnnouncementService } from './announcement.service';
import { LabelContext, AccessibilityConfig } from '../interfaces/accessibility.interfaces';

describe('AccessibilityService', () => {
  let service: AccessibilityService;
  let mockLiveRegion: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AccessibilityService]
    });
    service = TestBed.inject(AccessibilityService);
    
    // Mock DOM elements that might not exist in test environment
    mockLiveRegion = document.createElement('div');
    mockLiveRegion.setAttribute('aria-live', 'polite');
    document.body.appendChild(mockLiveRegion);
  });

  afterEach(() => {
    // Clean up any DOM elements created during tests
    const liveRegions = document.querySelectorAll('[aria-live]');
    liveRegions.forEach(region => {
      if (region.parentNode) {
        region.parentNode.removeChild(region);
      }
    });
  });

  describe('Configuration Management', () => {
    it('should have default accessibility configuration', () => {
      const config = service.getConfig();
      
      expect(config.enableKeyboardNavigation).toBe(true);
      expect(config.enableScreenReaderSupport).toBe(true);
      expect(config.focusTrapDialogs).toBe(true);
      expect(config.announceChanges).toBe(true);
      expect(config.supportHighContrast).toBe(true);
      expect(config.respectReducedMotion).toBe(true);
    });

    it('should update configuration partially', () => {
      const updates: Partial<AccessibilityConfig> = {
        enableKeyboardNavigation: false,
        announceChanges: false
      };
      
      service.updateConfig(updates);
      const config = service.getConfig();
      
      expect(config.enableKeyboardNavigation).toBe(false);
      expect(config.announceChanges).toBe(false);
      expect(config.enableScreenReaderSupport).toBe(true); // Should remain unchanged
    });
  });

  describe('ARIA Label Generation', () => {
    it('should generate date labels correctly', () => {
      const context: LabelContext = {
        elementType: 'date',
        content: new Date('2025-07-31'),
        context: {
          isToday: true,
          isSelected: false,
          events: []
        }
      };

      const label = service.generateAriaLabel(context);
      
      expect(label).toContain('Thursday');
      expect(label).toContain('July');
      expect(label).toContain('31');
      expect(label).toContain('2025');
      expect(label).toContain('Today');
    });

    it('should generate date labels with events', () => {
      const context: LabelContext = {
        elementType: 'date',
        content: new Date('2025-07-31'),
        context: {
          isToday: false,
          isSelected: true,
          events: [{}, {}, {}] // Mock 3 events
        }
      };

      const label = service.generateAriaLabel(context);
      
      expect(label).toContain('Selected');
      expect(label).toContain('3 events');
    });

    it('should generate event labels', () => {
      const context: LabelContext = {
        elementType: 'event',
        content: 'Team Meeting'
      };

      const label = service.generateAriaLabel(context);
      expect(label).toBe('Event: Team Meeting');
    });

    it('should generate button labels', () => {
      const context: LabelContext = {
        elementType: 'button',
        content: 'Save Event'
      };

      const label = service.generateAriaLabel(context);
      expect(label).toBe('Save Event');
    });

    it('should generate dialog labels', () => {
      const context: LabelContext = {
        elementType: 'dialog',
        content: 'Create Event'
      };

      const label = service.generateAriaLabel(context);
      expect(label).toBe('Create Event Dialog');
    });
  });

  describe('ARIA Attributes Management', () => {
    let testElement: HTMLElement;

    beforeEach(() => {
      testElement = document.createElement('div');
      document.body.appendChild(testElement);
    });

    afterEach(() => {
      if (testElement.parentNode) {
        testElement.parentNode.removeChild(testElement);
      }
    });

    it('should set ARIA attributes correctly', () => {
      const attributes = {
        'aria-label': 'Test label',
        'aria-selected': true,
        'aria-expanded': false,
        role: 'button',
        tabindex: 0
      };

      service.setAriaAttributes(testElement, attributes);

      expect(testElement.getAttribute('aria-label')).toBe('Test label');
      expect(testElement.getAttribute('aria-selected')).toBe('true');
      expect(testElement.getAttribute('aria-expanded')).toBe('false');
      expect(testElement.getAttribute('role')).toBe('button');
      expect(testElement.getAttribute('tabindex')).toBe('0');
    });

    it('should remove attributes when value is null or undefined', () => {
      // First set some attributes
      testElement.setAttribute('aria-label', 'Original label');
      testElement.setAttribute('aria-selected', 'true');

      // Then remove them by setting to null/undefined
      service.setAriaAttributes(testElement, {
        'aria-label': undefined,
        'aria-selected': undefined
      });

      expect(testElement.hasAttribute('aria-label')).toBe(false);
      expect(testElement.hasAttribute('aria-selected')).toBe(false);
    });
  });

  describe('Announcements', () => {
    it('should announce messages when screen reader support is enabled', (done) => {
      spyOn(console, 'log'); // Spy on console to avoid actual output during tests
      
      // Enable screen reader support
      service.updateConfig({ enableScreenReaderSupport: true });
      
      // Mock the live region
      const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
      if (politeRegion) {
        const spy = spyOnProperty(politeRegion, 'textContent', 'set').and.callThrough();
        
        service.announce('Test announcement');
        
        // Check that the announcement was processed (with timeout)
        setTimeout(() => {
          expect(spy).toHaveBeenCalled();
          done();
        }, 150);
      } else {
        done();
      }
    });

    it('should not announce when screen reader support is disabled', (done) => {
      service.updateConfig({ enableScreenReaderSupport: false });
      
      // Mock the live region
      const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
      if (politeRegion) {
        const originalContent = politeRegion.textContent;
        
        service.announce('Test announcement');
        
        setTimeout(() => {
          expect(politeRegion.textContent).toBe(originalContent);
          done();
        }, 150);
      } else {
        done();
      }
    });

    it('should announce errors with assertive priority', (done) => {
      const assertiveRegion = document.querySelector('[aria-live="assertive"]') as HTMLElement;
      if (assertiveRegion) {
        const spy = spyOnProperty(assertiveRegion, 'textContent', 'set').and.callThrough();
        
        service.announceError('Test error');
        
        setTimeout(() => {
          expect(spy).toHaveBeenCalled();
          done();
        }, 150);
      } else {
        done();
      }
    });

    it('should announce success messages', () => {
      spyOn(service, 'announce');
      
      service.announceSuccess('Operation completed');
      
      expect(service.announce).toHaveBeenCalledWith('Success: Operation completed', 'polite');
    });
  });

  describe('Focusable Elements', () => {
    let container: HTMLElement;

    beforeEach(() => {
      container = document.createElement('div');
      container.innerHTML = `
        <button>Button 1</button>
        <input type="text" placeholder="Input">
        <a href="#test">Link</a>
        <button disabled>Disabled Button</button>
        <div tabindex="0">Focusable Div</div>
        <div tabindex="-1">Non-focusable Div</div>
        <textarea>Textarea</textarea>
      `;
      document.body.appendChild(container);
    });

    afterEach(() => {
      if (container.parentNode) {
        container.parentNode.removeChild(container);
      }
    });

    it('should identify focusable elements correctly', () => {
      const button = container.querySelector('button:not([disabled])') as HTMLElement;
      const input = container.querySelector('input') as HTMLElement;
      const link = container.querySelector('a') as HTMLElement;
      const disabledButton = container.querySelector('button[disabled]') as HTMLElement;
      const focusableDiv = container.querySelector('[tabindex="0"]') as HTMLElement;
      const nonFocusableDiv = container.querySelector('[tabindex="-1"]') as HTMLElement;

      expect(service.isFocusable(button)).toBe(true);
      expect(service.isFocusable(input)).toBe(true);
      expect(service.isFocusable(link)).toBe(true);
      expect(service.isFocusable(disabledButton)).toBe(false);
      expect(service.isFocusable(focusableDiv)).toBe(true);
      expect(service.isFocusable(nonFocusableDiv)).toBe(false);
    });

    it('should get all focusable elements in container', () => {
      const focusableElements = service.getFocusableElements(container);
      
      expect(focusableElements.length).toBe(5); // button, input, link, focusable div, textarea
      expect(focusableElements[0].tagName).toBe('BUTTON');
      expect(focusableElements[1].tagName).toBe('INPUT');
      expect(focusableElements[2].tagName).toBe('A');
      expect(focusableElements[3].getAttribute('tabindex')).toBe('0');
      expect(focusableElements[4].tagName).toBe('TEXTAREA');
    });

    it('should exclude hidden elements from focusable elements', () => {
      const hiddenButton = container.querySelector('button') as HTMLElement;
      hiddenButton.style.display = 'none';
      
      const focusableElements = service.getFocusableElements(container);
      
      expect(focusableElements).not.toContain(hiddenButton);
    });
  });

  describe('Color Contrast', () => {
    it('should calculate basic contrast ratio', () => {
      // Test with black text on white background (should be high contrast)
      const ratio = service.getContrastRatio('#000000', '#ffffff');
      expect(ratio).toBeGreaterThan(15); // Should be ~21:1

      // Test with similar colors (should be low contrast)
      const lowRatio = service.getContrastRatio('#cccccc', '#dddddd');
      expect(lowRatio).toBeLessThan(3);
    });
  });

  describe('Element Visibility', () => {
    let testElement: HTMLElement;

    beforeEach(() => {
      testElement = document.createElement('div');
      testElement.textContent = 'Test element';
      document.body.appendChild(testElement);
    });

    afterEach(() => {
      if (testElement.parentNode) {
        testElement.parentNode.removeChild(testElement);
      }
    });

    it('should detect visible elements', () => {
      expect(service.isVisible(testElement)).toBe(true);
    });

    it('should detect hidden elements with display none', () => {
      testElement.style.display = 'none';
      expect(service.isVisible(testElement)).toBe(false);
    });

    it('should detect hidden elements with visibility hidden', () => {
      testElement.style.visibility = 'hidden';
      expect(service.isVisible(testElement)).toBe(false);
    });

    it('should detect hidden elements with opacity 0', () => {
      testElement.style.opacity = '0';
      expect(service.isVisible(testElement)).toBe(false);
    });
  });

  describe('One announcer (proposal P4)', () => {
    it('creates no live regions of its own, and speaks through the AnnouncementService', () => {
      const announcements = TestBed.inject(AnnouncementService);
      spyOn(announcements, 'queueAnnouncement');
      const regionsBefore = document.querySelectorAll('[aria-live]').length;

      const fresh = TestBed.runInInjectionContext(() => new AccessibilityService());
      expect(document.querySelectorAll('[aria-live]').length).toBe(regionsBefore);

      fresh.announce('Showing January 2027');
      fresh.announceError('Title is required');
      expect(announcements.queueAnnouncement).toHaveBeenCalledWith('Showing January 2027', 'polite');
      expect(announcements.queueAnnouncement).toHaveBeenCalledWith('Error: Title is required', 'assertive');
    });
  });
});
