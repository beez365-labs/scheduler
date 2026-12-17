import { TestBed } from '@angular/core/testing';

import { BeezSchedulerModule } from './scheduler-angular';

describe('BeezSchedulerModule', () => {
  let module: BeezSchedulerModule;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BeezSchedulerModule]
    })
    .compileComponents();
    
    module = new BeezSchedulerModule();
  });

  it('should create', () => {
    expect(module).toBeTruthy();
  });
});
