import type { SchedulerEvent } from '@beez365/scheduler-react';

let batch = 0;

/** A few made-up events in this week, whatever day it is. */
export function sampleEvents(): SchedulerEvent[] {
  const now = new Date();
  // Tuesday, Wednesday or Thursday, so the days around it are in the same week.
  const weekday = (now.getDay() + 6) % 7;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekday + Math.min(3, Math.max(1, weekday)));
  const at = (days: number, hours: number, minutes = 0) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, hours, minutes);
  const id = `sample-${++batch}-`;
  return [
    { id: `${id}1`, title: 'Team meeting', description: 'Weekly meeting of the Contoso team', start: at(0, 9), end: at(0, 10) },
    { id: `${id}2`, title: 'Site visit', description: 'Bring the plans', start: at(0, 9, 30), end: at(0, 11), backgroundColor: '#b91c1c', textColor: '#ffffff' },
    { id: `${id}3`, title: 'Project review', start: at(1, 14), end: at(1, 15, 30) },
    { id: `${id}4`, title: 'Night shift', start: at(1, 22), end: at(2, 6), backgroundColor: '#0f766e', textColor: '#ffffff' },
    { id: `${id}5`, title: 'Contoso conference', allDay: true, start: at(1, 0), end: at(3, 23, 59), backgroundColor: '#b45309', textColor: '#ffffff' },
    { id: `${id}6`, title: 'Bridge survey', start: at(-1, 14), end: at(1, 11), backgroundColor: '#1d4ed8', textColor: '#ffffff' },
    { id: `${id}8`, title: 'Board meeting (locked)', description: 'Only the office can move it', start: at(0, 13), end: at(0, 14), editable: false },
    // The first one is on the Monday of this week.
    {
      id: `${id}9`, title: 'Training', start: at(1 - today.getDay(), 7), end: at(1 - today.getDay(), 8),
      repeat: { unit: 'week', days: [1, 3], count: 12 },
    },
    { id: `${id}7`, title: 'Contoso workshop', start: at(7, 10), end: at(7, 12) },
  ];
}
