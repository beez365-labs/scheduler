import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BeezDialogComponent } from './dialog.component';

@Component({
  standalone: true,
  imports: [BeezDialogComponent],
  template: `
    <button id="opener" (click)="open.set(true)">Open</button>
    <beez-dialog [(visible)]="open" header="Edit Event" (closed)="closedCount = closedCount + 1">
      <input id="field" />
      <div beezDialogFooter><button id="save">Save</button></div>
    </beez-dialog>
  `,
})
class HostComponent {
  readonly open = signal(false);
  closedCount = 0;
}

describe('BeezDialogComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  const dialog = () => fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  function openFromButton(): void {
    const opener = fixture.nativeElement.querySelector('#opener') as HTMLButtonElement;
    opener.focus();
    opener.click();
    fixture.detectChanges();
  }

  it('opens as a modal dialog, labelled by its header', () => {
    openFromButton();
    expect(dialog().open).toBeTrue();
    expect(dialog().matches(':modal')).toBeTrue();
    const title = fixture.nativeElement.querySelector('.beez-dialog__title') as HTMLElement;
    expect(title.textContent?.trim()).toBe('Edit Event');
    expect(dialog().getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('shows the footer content', () => {
    openFromButton();
    expect(fixture.nativeElement.querySelector('.beez-dialog__footer #save')).not.toBeNull();
  });

  it('closes on Escape, updates [(visible)] and reports that the user closed it', () => {
    openFromButton();
    dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();
    expect(host.open()).toBeFalse();
    expect(dialog().open).toBeFalse();
    expect(host.closedCount).toBe(1);
  });

  it('closes from the close button', () => {
    openFromButton();
    (fixture.nativeElement.querySelector('.beez-dialog__close') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.open()).toBeFalse();
    expect(host.closedCount).toBe(1);
  });

  it('returns focus to the element that opened it', () => {
    openFromButton();
    (fixture.nativeElement.querySelector('#field') as HTMLInputElement).focus();
    host.open.set(false);
    fixture.detectChanges();
    expect(document.activeElement?.id).toBe('opener');
  });

  it('does not report a user close when the app closes it', () => {
    openFromButton();
    host.open.set(false);
    fixture.detectChanges();
    expect(host.closedCount).toBe(0);
  });
});
