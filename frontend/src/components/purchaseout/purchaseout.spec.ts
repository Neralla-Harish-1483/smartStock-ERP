import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Purchaseout } from './purchaseout';

describe('Purchaseout', () => {
  let component: Purchaseout;
  let fixture: ComponentFixture<Purchaseout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Purchaseout],
    }).compileComponents();

    fixture = TestBed.createComponent(Purchaseout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
