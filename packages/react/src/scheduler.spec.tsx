import axe from 'axe-core';
import { StrictMode } from 'react';
import { afterEach, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';
import '@beez365/scheduler-core/theme.css';
import { Scheduler } from './index.js';
import './styles.css';

afterEach(() => {
  document.documentElement.style.colorScheme = '';
});

function frame(container: Element): HTMLElement {
  return container.querySelector<HTMLElement>('.beez-scheduler')!;
}

test('takes its height in pixels or as CSS', async () => {
  const { container, rerender } = await render(<StrictMode><Scheduler height={400} /></StrictMode>);
  expect(frame(container).offsetHeight).toBe(400);
  await rerender(<StrictMode><Scheduler height="20rem" /></StrictMode>);
  expect(frame(container).offsetHeight).toBe(320);
});

test('follows the page between light and dark', async () => {
  const { container } = await render(<Scheduler />);
  document.documentElement.style.colorScheme = 'light';
  expect(getComputedStyle(frame(container)).backgroundColor).toBe('rgb(255, 255, 255)');
  document.documentElement.style.colorScheme = 'dark';
  expect(getComputedStyle(frame(container)).backgroundColor).toBe('rgb(24, 24, 27)');
});

test('has no accessibility problems that axe can find', async () => {
  const { container } = await render(<Scheduler />);
  const { violations } = await axe.run(container);
  expect(violations.map(violation => violation.id)).toEqual([]);
});
