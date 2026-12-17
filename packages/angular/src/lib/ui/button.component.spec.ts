import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BeezButtonComponent } from './button.component';

@Component({
  standalone: true,
  imports: [BeezButtonComponent],
  template: `
    <form><button id="plain" beezButton>Cancel</button></form>
    <button id="primary" beezButton variant="primary" size="small">Save</button>
    <button id="icon" beezButton [iconOnly]="true" aria-label="Next">›</button>
  `,
})
class HostComponent {}

describe('BeezButtonComponent', () => {
  it('stays a native button that never submits a form by accident', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const plain = fixture.nativeElement.querySelector('#plain') as HTMLButtonElement;
    expect(plain.tagName).toBe('BUTTON');
    expect(plain.type).toBe('button');
    expect(plain.classList).toContain('beez-btn--outlined');
  });

  it('applies the variant, size and icon-only styles', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const primary = fixture.nativeElement.querySelector('#primary') as HTMLElement;
    expect(primary.classList).toContain('beez-btn--primary');
    expect(primary.classList).toContain('beez-btn--small');
    expect((fixture.nativeElement.querySelector('#icon') as HTMLElement).classList).toContain('beez-btn--icon-only');
  });
});
