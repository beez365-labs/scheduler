import { TestBed } from '@angular/core/testing';
import { AnnouncementService } from './announcement.service';
import { AriaPriority, StateChange, NavigationContext } from '../interfaces/accessibility.interfaces';

describe('AnnouncementService', () => {
  let service: AnnouncementService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AnnouncementService]
    });
    service = TestBed.inject(AnnouncementService);
  });

  afterEach(() => {
    // Clean up any live regions created during tests
    const liveRegions = document.querySelectorAll('[aria-live]');
    liveRegions.forEach(region => region.remove());
  });

  describe('Service Initialization', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize live regions on first announcement', () => {
      service.announce('Test message');
      
      const politeRegion = document.querySelector('[aria-live="polite"]');
      const assertiveRegion = document.querySelector('[aria-live="assertive"]');
      
      expect(politeRegion).toBeTruthy();
      expect(assertiveRegion).toBeTruthy();
    });
  });

  describe('Basic Announcements', () => {
    it('should announce messages to polite region by default', (done) => {
      service.announce('Default message');
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toBe('Default message');
        done();
      }, 200);
    });

    it('should handle empty messages gracefully', () => {
      expect(() => {
        service.announce('');
      }).not.toThrow();
      
      expect(() => {
        service.announce('   ');
      }).not.toThrow();
    });

    it('should queue announcements for batch processing', () => {
      spyOn(service, 'queueAnnouncement');
      
      service.announce('Test message');
      
      expect(service.queueAnnouncement).toHaveBeenCalledWith('Test message', 'polite');
    });
  });

  describe('Navigation Announcements', () => {
    it('should announce navigation changes', () => {
      const context: NavigationContext = {
        componentType: 'calendar',
        availableActions: ['date-navigation', 'month-navigation'],
        gridDimensions: { rows: 6, columns: 7 }
      };
      
      spyOn(service, 'queueAnnouncement');
      
      service.announceNavigation(context);
      
      expect(service.queueAnnouncement).toHaveBeenCalled();
    });

    it('should handle different component types', () => {
      const contexts: NavigationContext[] = [
        { componentType: 'dialog', availableActions: ['close', 'confirm'] },
        { componentType: 'menu', availableActions: ['select', 'close'] },
        { componentType: 'list', availableActions: ['select', 'navigate'] }
      ];
      
      contexts.forEach(context => {
        expect(() => {
          service.announceNavigation(context);
        }).not.toThrow();
      });
    });
  });

  describe('State Change Announcements', () => {
    it('should announce state changes', (done) => {
      const stateChange: StateChange = {
        changeType: 'selection',
        description: 'Item selected',
        priority: 'polite'
      };
      
      service.announceStateChange(stateChange);
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toContain('Item selected');
        done();
      }, 200);
    });

    it('should handle assertive state changes', (done) => {
      const stateChange: StateChange = {
        changeType: 'error',
        description: 'An error occurred',
        priority: 'assertive'
      };
      
      service.announceStateChange(stateChange);
      
      setTimeout(() => {
        const assertiveRegion = document.querySelector('[aria-live="assertive"]') as HTMLElement;
        expect(assertiveRegion?.textContent).toContain('An error occurred');
        done();
      }, 150);
    });
  });

  describe('Calendar-Specific Announcements', () => {
    it('should announce calendar events', (done) => {
      service.announceCalendarEvent('created', 'Team Meeting', new Date(2024, 0, 15));
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toContain('Team Meeting');
        expect(politeRegion?.textContent).toContain('created');
        done();
      }, 200);
    });

    it('should announce month changes', (done) => {
      service.announceMonthChange(2, 2024); // March 2024
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toContain('March 2024');
        done();
      }, 200);
    });

    it('should announce view changes', (done) => {
      service.announceViewChange('week');
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toContain('week view');
        done();
      }, 200);
    });

    it('should announce date selection', (done) => {
      const date = new Date(2024, 5, 20); // June 20, 2024
      service.announceDateSelection(date, true, 2);
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toContain('June 20, 2024');
        expect(politeRegion?.textContent).toContain('2 events');
        done();
      }, 200);
    });
  });

  describe('Error and Success Announcements', () => {
    it('should announce errors assertively', (done) => {
      service.announceError('Invalid date selected');
      
      setTimeout(() => {
        const assertiveRegion = document.querySelector('[aria-live="assertive"]') as HTMLElement;
        expect(assertiveRegion?.textContent).toContain('Error: Invalid date selected');
        done();
      }, 150);
    });

    it('should announce success messages', (done) => {
      service.announceSuccess('Event saved successfully');
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toContain('Success: Event saved successfully');
        done();
      }, 200);
    });
  });

  describe('Loading State Announcements', () => {
    it('should announce loading start', () => {
      service.announceLoading(true, 'calendar data');
      
      const statusRegion = document.querySelector('#beez-scheduler-status-region') as HTMLElement;
      expect(statusRegion?.textContent).toBe('Loading calendar data...');
    });

    it('should announce loading completion', () => {
      service.announceLoading(false, 'calendar data');
      
      const statusRegion = document.querySelector('#beez-scheduler-status-region') as HTMLElement;
      expect(statusRegion?.textContent).toBe('Finished loading calendar data');
    });

    it('should handle loading without context', () => {
      service.announceLoading(true);
      
      const statusRegion = document.querySelector('#beez-scheduler-status-region') as HTMLElement;
      expect(statusRegion?.textContent).toBe('Loading...');
    });
  });

  describe('Announcement Queue Management', () => {
    it('should handle rapid successive announcements', (done) => {
      service.queueAnnouncement('First message', 'polite');
      service.queueAnnouncement('Second message', 'polite');
      service.queueAnnouncement('Third message', 'polite');
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        // Should show the first message that was processed
        expect(politeRegion?.textContent).toBe('First message');
        done();
      }, 200);
    });

    it('should flush all announcements immediately', () => {
      spyOn(service as any, 'makeImmediateAnnouncement');
      
      service.queueAnnouncement('Message 1', 'polite');
      service.queueAnnouncement('Message 2', 'assertive');
      
      service.flushAnnouncements();
      
      expect((service as any).makeImmediateAnnouncement).toHaveBeenCalledTimes(2);
    });

    it('should handle different priority announcements', (done) => {
      // Clear any existing content first
      const assertiveRegion = document.querySelector('[aria-live="assertive"]') as HTMLElement;
      const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
      if (assertiveRegion) assertiveRegion.textContent = '';
      if (politeRegion) politeRegion.textContent = '';
      
      service.queueAnnouncement('Assertive message', 'assertive');
      
      // Use flush to ensure immediate processing
      service.flushAnnouncements();
      
      setTimeout(() => {
        const assertiveRegion = document.querySelector('[aria-live="assertive"]') as HTMLElement;
        expect(assertiveRegion?.textContent).toBe('Assertive message');
        done();
      }, 200);
    });
  });

  describe('Live Region Management', () => {
    it('should create live regions with proper attributes', () => {
      service.announce('Test message');
      
      const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
      const assertiveRegion = document.querySelector('[aria-live="assertive"]') as HTMLElement;
      
      expect(politeRegion?.getAttribute('aria-live')).toBe('polite');
      expect(politeRegion?.getAttribute('aria-atomic')).toBe('true');
      expect(politeRegion?.classList.contains('sr-only')).toBe(true);
      
      expect(assertiveRegion?.getAttribute('aria-live')).toBe('assertive');
      expect(assertiveRegion?.getAttribute('aria-atomic')).toBe('true');
      expect(assertiveRegion?.classList.contains('sr-only')).toBe(true);
    });

    it('should hide live regions visually but keep them accessible', () => {
      service.announce('Test message');
      
      const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
      
      // The sr-only class should be applied
      expect(politeRegion?.classList.contains('sr-only')).toBe(true);
    });

    it('should not create duplicate live regions', () => {
      service.announce('First message');
      service.announce('Second message');
      
      const politeRegions = document.querySelectorAll('[aria-live="polite"]');
      const assertiveRegions = document.querySelectorAll('[aria-live="assertive"]');
      
      expect(politeRegions.length).toBeLessThanOrEqual(2); // polite + status regions
      expect(assertiveRegions.length).toBe(1);
    });

    it('should clear all regions', () => {
      service.announce('Test message');
      service.announceError('Test error');
      
      service.clearAllRegions();
      
      const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
      const assertiveRegion = document.querySelector('[aria-live="assertive"]') as HTMLElement;
      
      expect(politeRegion?.textContent).toBe('');
      expect(assertiveRegion?.textContent).toBe('');
    });
  });

  describe('Date Formatting', () => {
    it('should format dates consistently for announcements', (done) => {
      const testDate = new Date(2024, 0, 1); // January 1, 2024
      
      service.announceDateSelection(testDate);
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toMatch(/January \d+, 2024/);
        done();
      }, 200);
    });

    it('should handle leap year dates correctly', (done) => {
      const leapYearDate = new Date(2024, 1, 29); // February 29, 2024
      service.announceDateSelection(leapYearDate);
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toContain('February 29, 2024');
        done();
      }, 200);
    });
  });

  describe('Error Handling', () => {
    it('should handle null date inputs gracefully', () => {
      expect(() => {
        service.announceDateSelection(null as any);
      }).not.toThrow();
    });

    it('should handle invalid date objects', () => {
      const invalidDate = new Date('invalid');
      
      expect(() => {
        service.announceDateSelection(invalidDate);
      }).not.toThrow();
    });

    it('should handle very long messages', (done) => {
      const longMessage = 'A'.repeat(1000);
      
      expect(() => {
        service.announce(longMessage);
      }).not.toThrow();
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toBe(longMessage);
        done();
      }, 200);
    });

    it('should prevent duplicate announcements', (done) => {
      const message = 'Duplicate test message';
      
      service.announce(message);
      service.announce(message); // Should be ignored due to duplicate prevention
      
      setTimeout(() => {
        const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
        expect(politeRegion?.textContent).toBe(message);
        done();
      }, 200);
    });
  });

  describe('Accessibility Compliance', () => {
    it('should use appropriate ARIA attributes for live regions', () => {
      service.announce('Test message');
      
      const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
      const assertiveRegion = document.querySelector('[aria-live="assertive"]') as HTMLElement;
      
      // Check ARIA attributes
      expect(politeRegion?.hasAttribute('aria-live')).toBe(true);
      expect(politeRegion?.hasAttribute('aria-atomic')).toBe(true);
      expect(assertiveRegion?.hasAttribute('aria-live')).toBe(true);
      expect(assertiveRegion?.hasAttribute('aria-atomic')).toBe(true);
    });

    it('should provide screen reader only content', () => {
      service.announce('Screen reader message');
      
      const politeRegion = document.querySelector('[aria-live="polite"]') as HTMLElement;
      
      // Should have sr-only class for screen reader only content
      expect(politeRegion?.classList.contains('sr-only')).toBe(true);
    });

    it('should maintain proper DOM structure', () => {
      service.announce('Test message');
      
      const liveRegions = document.querySelectorAll('[aria-live]');
      
      liveRegions.forEach(region => {
        expect(region.parentElement).toBe(document.body);
        expect(region.tagName).toBe('DIV');
      });
    });
  });

  describe('Live Region Creation', () => {
    it('should create live region with specified priority', () => {
      const region = service.createLiveRegion('assertive');
      
      expect(region.getAttribute('aria-live')).toBe('assertive');
      expect(region.getAttribute('aria-atomic')).toBe('true');
      expect(region.classList.contains('sr-only')).toBe(true);
      
      // Clean up
      region.remove();
    });

    it('should append live regions to document body', () => {
      const region = service.createLiveRegion('polite');
      
      expect(region.parentElement).toBe(document.body);
      
      // Clean up
      region.remove();
    });
  });
});
