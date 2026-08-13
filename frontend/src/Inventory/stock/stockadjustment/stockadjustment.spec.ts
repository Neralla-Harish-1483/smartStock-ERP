import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Stockadjustment } from './stockadjustment';

describe('Stockadjustment', () => {
  let component: Stockadjustment;
  let fixture: ComponentFixture<Stockadjustment>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Stockadjustment],
    }).compileComponents();

    fixture = TestBed.createComponent(Stockadjustment);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
