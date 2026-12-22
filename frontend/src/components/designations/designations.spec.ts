import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, Subject } from 'rxjs';

import { DesignationCreate } from '../../interfaces/designations/designations';
import { DesignationsService } from '../../services/designations/designations';
import { Designations } from './designations';

describe('Designations', () => {
  let component: Designations;
  let fixture: ComponentFixture<Designations>;
  let designationsService: {
    getDesignations: ReturnType<typeof vi.fn>;
    createDesignation: ReturnType<typeof vi.fn>;
    updateDesignation: ReturnType<typeof vi.fn>;
    deleteDesignation: ReturnType<typeof vi.fn>;
  };
  let snackBar: { open: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    designationsService = {
      getDesignations: vi.fn().mockReturnValue(of({ status: true, data: [] })),
      createDesignation: vi.fn(),
      updateDesignation: vi.fn(),
      deleteDesignation: vi.fn(),
    };
    snackBar = { open: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Designations],
      providers: [
        { provide: DesignationsService, useValue: designationsService },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Designations);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders designations returned by the API', () => {
    designationsService.getDesignations.mockReturnValue(
      of({
        status: true,
        data: [{
          designation_id: 1,
          designation_name: 'Inventory Manager',
          designation_code: 'INV-MGR',
          designation_description: 'Manages inventory',
          is_active: true,
        }],
      }),
    );

    component.loadDesignations();

    expect(fixture.nativeElement.textContent).toContain('Inventory Manager');
    expect(fixture.nativeElement.textContent).toContain('INV-MGR');
  });

  it('keeps current designations visible while refreshing and clears the refresh state', () => {
    component.designations = [{
      designation_id: 1,
      designation_name: 'Inventory Manager',
      designation_code: 'INV-MGR',
      designation_description: 'Manages inventory',
      is_active: true,
    }];
    const response = new Subject<{ status: boolean; data: typeof component.designations }>();
    designationsService.getDesignations.mockReturnValue(response);

    component.loadDesignations();
    fixture.detectChanges();

    expect(component.isRefreshing).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Inventory Manager');
    expect(fixture.nativeElement.textContent).not.toContain('Loading designations...');

    response.next({
      status: true,
      data: [{
        designation_id: 2,
        designation_name: 'Stock Manager',
        designation_code: 'STK-MGR',
        designation_description: 'Manages stock',
        is_active: true,
      }],
    });
    response.complete();
    fixture.detectChanges();

    expect(component.isRefreshing).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Stock Manager');
  });

  it('creates a designation using a trimmed name and uppercase code', () => {
    const payload: DesignationCreate = {
      designation_name: 'Inventory Manager',
      designation_code: 'INV-MGR',
      designation_description: 'Manages inventory',
      is_active: true,
    };
    designationsService.createDesignation.mockReturnValue(
      of({
        status: true,
        data: { designation_id: 1, ...payload },
      }),
    );

    component.openCreateModal();
    component.designationForm.setValue({
      designation_name: ' Inventory Manager ',
      designation_code: 'inv-mgr',
      designation_description: ' Manages inventory ',
      is_active: true,
    });
    component.saveDesignation();

    expect(designationsService.createDesignation).toHaveBeenCalledWith(payload);
    expect(component.showModal).toBe(false);
  });

  it('opens designation details in read-only mode', () => {
    const designation = {
      designation_id: 3,
      designation_name: 'Inventory Manager',
      designation_code: 'INV-MGR',
      designation_description: 'Manages inventory',
      is_active: true,
    };

    component.openViewModal(designation);

    expect(component.modalMode).toBe('view');
    expect(component.designationForm.disabled).toBe(true);
  });

  it('updates an existing designation', () => {
    const designation = {
      designation_id: 3,
      designation_name: 'Inventory Manager',
      designation_code: 'INV-MGR',
      designation_description: 'Manages inventory',
      is_active: true,
    };
    designationsService.updateDesignation.mockReturnValue(of({ status: true }));

    component.openEditModal(designation);
    component.designationForm.patchValue({ designation_name: 'Stock Manager' });
    component.saveDesignation();

    expect(designationsService.updateDesignation).toHaveBeenCalledWith(3, {
      designation_name: 'Stock Manager',
      designation_code: 'INV-MGR',
      designation_description: 'Manages inventory',
      is_active: true,
    });
  });

  it('shows a confirmation dialog before deleting a designation', () => {
    const designation = {
      designation_id: 3,
      designation_name: 'Inventory Manager',
      designation_code: 'INV-MGR',
      designation_description: 'Manages inventory',
      is_active: true,
    };
    designationsService.deleteDesignation.mockReturnValue(of({ status: true }));

    component.requestDeleteDesignation(designation);

    expect(component.showDeleteConfirmation).toBe(true);
    expect(designationsService.deleteDesignation).not.toHaveBeenCalled();

    component.deleteDesignation();

    expect(designationsService.deleteDesignation).toHaveBeenCalledWith(3);
    expect(component.showDeleteConfirmation).toBe(false);
  });
});
