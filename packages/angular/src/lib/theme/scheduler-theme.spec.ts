import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { THEME_STYLE_ID } from '@beez365/scheduler-core';
import { installSchedulerTheme } from './scheduler-theme';

@Component({ standalone: true, template: '' })
class ThemedComponent {
  private readonly theme = installSchedulerTheme();
}

describe('installSchedulerTheme', () => {
  beforeEach(() => document.getElementById(THEME_STYLE_ID)?.remove());

  it('adds the theme to the page once, however many components use it', () => {
    TestBed.createComponent(ThemedComponent);
    TestBed.createComponent(ThemedComponent);
    const styles = document.querySelectorAll(`#${THEME_STYLE_ID}`);
    expect(styles.length).toBe(1);
    expect(styles[0].textContent).toContain('--beez-scheduler-primary: light-dark(');
    expect(document.head.firstElementChild?.id).toBe(THEME_STYLE_ID);
  });

  it('follows the page colour scheme: light and dark values', () => {
    TestBed.createComponent(ThemedComponent);
    const probe = document.createElement('div');
    probe.style.background = 'var(--beez-scheduler-surface)';
    document.body.appendChild(probe);
    document.documentElement.style.colorScheme = 'light';
    expect(getComputedStyle(probe).backgroundColor).toBe('rgb(255, 255, 255)');
    document.documentElement.style.colorScheme = 'dark';
    expect(getComputedStyle(probe).backgroundColor).toBe('rgb(24, 24, 27)');
    document.documentElement.style.colorScheme = '';
    probe.remove();
  });
});
