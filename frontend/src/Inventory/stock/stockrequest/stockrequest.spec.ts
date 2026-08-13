import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Stockrequest } from './stockrequest';

describe('Stockrequest', () => {
  let component: Stockrequest;
  let fixture: ComponentFixture<Stockrequest>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Stockrequest],
    }).compileComponents();

    fixture = TestBed.createComponent(Stockrequest);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
