import { TestBed } from '@angular/core/testing';
import { SchedulerComponent } from './scheduler.component';

/**
 * The height input: week, day and list are exactly that height and scroll inside;
 * month grows to show every week and uses it as a minimum. With 'auto' the scheduler
 * fills its host. A fixed height for month would cut it to about four weeks.
 */
describe('Scheduler height', () => {
  async function render(height: string | number) {
    await TestBed.configureTestingModule({ imports: [SchedulerComponent] }).compileComponents();
    const fixture = TestBed.createComponent(SchedulerComponent);
    fixture.componentRef.setInput('height', height);
    fixture.componentRef.setInput('config', {});
    fixture.detectChanges();
    const content = () => fixture.nativeElement.querySelector('.scheduler-content') as HTMLElement;
    const show = (view: 'month' | 'week' | 'day' | 'list') => {
      fixture.componentInstance.changeView(view);
      fixture.detectChanges();
    };
    const resize = (h: string | number) => {
      fixture.componentRef.setInput('height', h);
      fixture.detectChanges();
    };
    return { content, show, resize };
  }

  it('uses the height as a minimum in month, so every week shows', async () => {
    const { content, show } = await render('500px');
    show('month');
    expect(content().style.minHeight).toBe('500px');
    expect(content().style.height).toBe('');
    expect(content().classList).toContain('scheduler-content--sized');
  });

  it('uses the height exactly in week, day and list', async () => {
    const { content, show } = await render(500);
    for (const view of ['week', 'day', 'list'] as const) {
      show(view);
      expect(content().style.height).withContext(view).toBe('500px');
      expect(content().style.minHeight).withContext(view).toBe('');
    }
  });

  it('fills the host when the height is auto', async () => {
    const { content, show } = await render('auto');
    show('week');
    expect(content().style.height).toBe('');
    expect(content().classList).not.toContain('scheduler-content--sized');
  });

  it('follows a new height after start-up, as when an app fits it to the window', async () => {
    const { content, show, resize } = await render('500px');
    show('week');
    resize('720px');
    expect(content().style.height).toBe('720px');
  });

  it('marks week and day, which stop at the length of a whole day', async () => {
    const { content, show } = await render('500px');
    show('day');
    expect(content().classList).toContain('scheduler-content--timeline');
    show('list');
    expect(content().classList).not.toContain('scheduler-content--timeline');
  });
});
