import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Warehousestock } from './warehousestock';

describe('Warehousestock', () => {
  let component: Warehousestock;
  let fixture: ComponentFixture<Warehousestock>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Warehousestock],
    }).compileComponents();

    fixture = TestBed.createComponent(Warehousestock);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
