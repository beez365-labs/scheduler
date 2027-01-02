/** The scheduler's icons, the same drawings as in the Angular version: inline, in the colour of the text around them. */
const CIRCLE = 'M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 0 1 0-17z';
const PATHS = {
  calendar: 'M5.5 5h13a2 2 0 0 1 2 2v11.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3.5 10h17M8 3v4M16 3v4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  'check-circle': `${CIRCLE}M8.2 12.3l2.6 2.6 5-5.2`,
  'chevron-left': 'M15 5l-7 7 7 7',
  'chevron-right': 'M9 5l7 7-7 7',
  clock: `${CIRCLE}M12 7.5V12l3 2`,
  close: 'M6 6l12 12M18 6L6 18',
  edit: 'M14.5 5.5l4 4L9 19H5v-4zM12.5 7.5l4 4',
  plus: 'M12 5v14M5 12h14',
  repeat: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.5M20 4.5v5h-5',
  spinner: 'M12 3.5a8.5 8.5 0 1 1-8.5 8.5',
  trash: 'M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5',
  warning: 'M12 4l9 16H3zM12 10v4.5M12 17.2v.3',
} as const;

export type IconName = keyof typeof PATHS;

/** Decorative: give the button around it a label. */
export function Icon({ name }: { name: IconName }) {
  return (
    <svg className={`beez-scheduler__icon${name === 'spinner' ? ' beez-scheduler__icon--spin' : ''}`} viewBox="0 0 24 24" width="1em" height="1em"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
