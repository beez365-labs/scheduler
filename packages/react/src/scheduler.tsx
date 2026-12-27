'use client';

export interface SchedulerProps {
  /** Height of the scheduler, as CSS or in pixels (for example '600px', 600 or 'auto'). */
  height?: string | number;
}

/** The scheduler. It has no views yet: this is the frame they will go into. */
export function Scheduler({ height = 'auto' }: SchedulerProps) {
  return <div className="beez-scheduler" style={{ height }} />;
}
