import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Stocktransfer } from './stocktransfer';

describe('Stocktransfer', () => {
  let component: Stocktransfer;
  let fixture: ComponentFixture<Stocktransfer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Stocktransfer],
    }).compileComponents();

    fixture = TestBed.createComponent(Stocktransfer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
