/** The scheduler's icons, the same drawings as in the Angular version: inline, in the colour of the text around them. */
const PATHS = {
  calendar: 'M5.5 5h13a2 2 0 0 1 2 2v11.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3.5 10h17M8 3v4M16 3v4',
  'chevron-left': 'M15 5l-7 7 7 7',
  'chevron-right': 'M9 5l7 7-7 7',
} as const;

/** Decorative: give the button around it a label. */
export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="beez-scheduler__icon" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
