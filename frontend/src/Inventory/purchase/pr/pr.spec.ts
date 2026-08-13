import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Pr } from './pr';

describe('Pr', () => {
  let component: Pr;
  let fixture: ComponentFixture<Pr>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Pr],
    }).compileComponents();

    fixture = TestBed.createComponent(Pr);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
