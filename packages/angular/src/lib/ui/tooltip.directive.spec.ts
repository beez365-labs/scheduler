import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { BeezTooltipDirective } from './tooltip.directive';

@Component({
  standalone: true,
  imports: [BeezTooltipDirective],
  template: `<button id="target" [beezTooltip]="'Go to current date'">Today</button>`,
})
class HostComponent {}

describe('BeezTooltipDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  const target = () => fixture.nativeElement.querySelector('#target') as HTMLButtonElement;
  const tooltip = () => document.querySelector('.beez-tooltip') as HTMLElement | null;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('shows on keyboard focus, linked with aria-describedby', fakeAsync(() => {
    target().dispatchEvent(new FocusEvent('focusin'));
    tick(450);
    fixture.detectChanges();
    expect(tooltip()?.textContent?.trim()).toBe('Go to current date');
    expect(tooltip()?.getAttribute('role')).toBe('tooltip');
    expect(target().getAttribute('aria-describedby')).toBe(tooltip()?.id ?? 'missing');
  }));

  it('hides on Escape and on blur', fakeAsync(() => {
    target().dispatchEvent(new FocusEvent('focusin'));
    tick(450);
    target().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(tooltip()).toBeNull();
    expect(target().hasAttribute('aria-describedby')).toBeFalse();

    target().dispatchEvent(new MouseEvent('mouseenter'));
    tick(450);
    expect(tooltip()).not.toBeNull();
    target().dispatchEvent(new FocusEvent('focusout'));
    expect(tooltip()).toBeNull();
  }));

  it('waits before showing, so passing the mouse over does not flash it', fakeAsync(() => {
    target().dispatchEvent(new MouseEvent('mouseenter'));
    tick(100);
    target().dispatchEvent(new MouseEvent('mouseleave'));
    tick(500);
    expect(tooltip()).toBeNull();
  }));
});
