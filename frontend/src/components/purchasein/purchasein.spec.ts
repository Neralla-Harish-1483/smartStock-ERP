import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Purchasein } from './purchasein';

describe('Purchasein', () => {
  let component: Purchasein;
  let fixture: ComponentFixture<Purchasein>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Purchasein],
    }).compileComponents();

    fixture = TestBed.createComponent(Purchasein);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
