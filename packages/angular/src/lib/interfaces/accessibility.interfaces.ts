/**
 * Accessibility Configuration Interface
 * Defines the configuration options for accessibility features in the scheduler
 */
export interface AccessibilityConfig {
  /** Enable keyboard navigation throughout the scheduler */
  enableKeyboardNavigation: boolean;
  
  /** Enable screen reader support and announcements */
  enableScreenReaderSupport: boolean;
  
  /** Enable focus trapping in dialogs and modals */
  focusTrapDialogs: boolean;
  
  /** Enable live region announcements for dynamic content changes */
  announceChanges: boolean;
  
  /** Enable high contrast mode support */
  supportHighContrast: boolean;
  
  /** Enable reduced motion preferences */
  respectReducedMotion: boolean;
}

/**
 * Grid Position Interface
 * Represents a position within the calendar grid for navigation
 */
export interface GridPosition {
  /** Zero-based row index in the calendar grid */
  row: number;
  
  /** Zero-based column index in the calendar grid */
  column: number;
  
  /** The date associated with this grid position */
  date?: Date;
  
  /** Event ID if this position contains an event */
  eventId?: string;
  
  /** Whether this position is currently selected */
  isSelected?: boolean;
  
  /** Whether this position represents today's date */
  isToday?: boolean;
}

/**
 * Navigation Direction Enum
 * Defines the possible navigation directions in the calendar grid
 */
export enum NavigationDirection {
  UP = 'up',
  DOWN = 'down',
  LEFT = 'left',
  RIGHT = 'right',
  HOME = 'home',
  END = 'end',
  PAGE_UP = 'page_up',
  PAGE_DOWN = 'page_down'
}

/**
 * Navigation Context Interface
 * Provides context information for keyboard navigation
 */
export interface NavigationContext {
  /** The component type where navigation is occurring */
  componentType: 'calendar' | 'dialog' | 'menu' | 'list';
  
  /** Current grid dimensions (for calendar navigation) */
  gridDimensions?: {
    rows: number;
    columns: number;
  };
  
  /** Available navigation actions in this context */
  availableActions: string[];
  
  /** Whether navigation should wrap around edges */
  wrapNavigation?: boolean;
}

/**
 * ARIA Priority Type
 * Defines the urgency level for screen reader announcements
 */
export type AriaPriority = 'polite' | 'assertive';

/**
 * ARIA Attributes Interface
 * Defines common ARIA attributes for accessibility
 */
export interface AriaAttributes {
  /** ARIA label for the element */
  'aria-label'?: string;
  
  /** ID of element that describes this element */
  'aria-describedby'?: string;
  
  /** ID of element that labels this element */
  'aria-labelledby'?: string;
  
  /** Current state of a selectable element */
  'aria-selected'?: boolean;
  
  /** Whether element is expanded (for collapsible elements) */
  'aria-expanded'?: boolean;
  
  /** Whether element is currently pressed */
  'aria-pressed'?: boolean;
  
  /** Current value for range elements */
  'aria-valuenow'?: number;
  
  /** Minimum value for range elements */
  'aria-valuemin'?: number;
  
  /** Maximum value for range elements */
  'aria-valuemax'?: number;
  
  /** Text representation of current value */
  'aria-valuetext'?: string;
  
  /** Indicates current item in a set */
  'aria-current'?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false';
  
  /** Live region priority */
  'aria-live'?: AriaPriority;
  
  /** Whether content is atomic for live regions */
  'aria-atomic'?: boolean;
  
  /** Whether element is hidden from assistive technology */
  'aria-hidden'?: boolean;
  
  /** Role of the element */
  role?: string;
  
  /** Tab index for keyboard navigation */
  tabindex?: number;
}

/**
 * Focus Trap Interface
 * Represents a focus trap for modal dialogs
 */
export interface FocusTrap {
  /** The container element where focus is trapped */
  container: HTMLElement;
  
  /** The element that had focus before the trap was activated */
  previousFocus: HTMLElement | null;
  
  /** Whether the trap is currently active */
  isActive: boolean;
  
  /** Activate the focus trap */
  activate(): void;
  
  /** Deactivate the focus trap and restore previous focus */
  deactivate(): void;
  
  /** Update the list of focusable elements in the trap */
  updateFocusableElements(): void;
}

/**
 * Focus Styles Interface
 * Defines custom focus indicator styles
 */
export interface FocusStyles {
  /** Outline color for focus indicators */
  outlineColor?: string;
  
  /** Outline width in pixels */
  outlineWidth?: number;
  
  /** Outline offset in pixels */
  outlineOffset?: number;
  
  /** Outline style (solid, dashed, etc.) */
  outlineStyle?: 'solid' | 'dashed' | 'dotted' | 'double';
  
  /** Border radius for rounded focus indicators */
  borderRadius?: number;
  
  /** Box shadow for additional focus emphasis */
  boxShadow?: string;
}

/**
 * Label Context Interface
 * Provides context for generating accessible labels
 */
export interface LabelContext {
  /** The type of element being labeled */
  elementType: 'date' | 'event' | 'button' | 'dialog' | 'navigation';
  
  /** The primary content or value */
  content: string | Date | number;
  
  /** Additional context information */
  context?: {
    /** Associated events for date cells */
    events?: any[];
    
    /** Current view mode */
    viewMode?: 'month' | 'week' | 'day';
    
    /** Whether element is selected */
    isSelected?: boolean;
    
    /** Whether element represents today */
    isToday?: boolean;
    
    /** Position information */
    position?: GridPosition;
  };
}

/**
 * State Change Interface
 * Represents a state change that should be announced to screen readers
 */
export interface StateChange {
  /** The type of change that occurred */
  changeType: 'navigation' | 'selection' | 'creation' | 'update' | 'deletion' | 'error' | 'success';
  
  /** Description of what changed */
  description: string;
  
  /** Priority level for the announcement */
  priority: AriaPriority;
  
  /** Additional context for the change */
  context?: {
    /** Previous state value */
    previousValue?: any;
    
    /** New state value */
    newValue?: any;
    
    /** Affected element or component */
    target?: string;
  };
}

/**
 * Key Handler Interface
 * Defines a custom keyboard event handler
 */
export interface KeyHandler {
  /** The key combination that triggers this handler */
  key: string;
  
  /** Modifier keys required (ctrl, alt, shift, meta) */
  modifiers?: {
    ctrl?: boolean;
    alt?: boolean;
    shift?: boolean;
    meta?: boolean;
  };
  
  /** The handler function */
  handler: (event: KeyboardEvent) => boolean | void;
  
  /** Whether to prevent default browser behavior */
  preventDefault?: boolean;
  
  /** Whether to stop event propagation */
  stopPropagation?: boolean;
  
  /** Description of what this handler does (for documentation) */
  description?: string;
}
