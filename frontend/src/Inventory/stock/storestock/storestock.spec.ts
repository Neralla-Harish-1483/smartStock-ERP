import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Storestock } from './storestock';

describe('Storestock', () => {
  let component: Storestock;
  let fixture: ComponentFixture<Storestock>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Storestock],
    }).compileComponents();

    fixture = TestBed.createComponent(Storestock);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
