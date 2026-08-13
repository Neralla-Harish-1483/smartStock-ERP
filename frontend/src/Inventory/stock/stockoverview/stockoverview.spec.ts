import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Stockoverview } from './stockoverview';

describe('Stockoverview', () => {
  let component: Stockoverview;
  let fixture: ComponentFixture<Stockoverview>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Stockoverview],
    }).compileComponents();

    fixture = TestBed.createComponent(Stockoverview);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
