import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, Subject } from 'rxjs';

import { DepartmentCreate } from '../../interfaces/departments/departments';
import { DepartmentsService } from '../../services/departments/departments';
import { Departments } from './departments';

describe('Departments', () => {
  let component: Departments;
  let fixture: ComponentFixture<Departments>;
  let departmentsService: {
    getDepartments: ReturnType<typeof vi.fn>;
    createDepartment: ReturnType<typeof vi.fn>;
    updateDepartment: ReturnType<typeof vi.fn>;
    deleteDepartment: ReturnType<typeof vi.fn>;
  };
  let snackBar: { open: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    departmentsService = {
      getDepartments: vi.fn().mockReturnValue(of({ status: true, data: [] })),
      createDepartment: vi.fn(),
      updateDepartment: vi.fn(),
      deleteDepartment: vi.fn(),
    };
    snackBar = { open: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Departments],
      providers: [
        { provide: DepartmentsService, useValue: departmentsService },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Departments);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders departments returned by the API', () => {
    departmentsService.getDepartments.mockReturnValue(
      of({
        status: true,
        data: [{
          department_id: 1,
          department_name: 'Finance',
          department_code: 'FIN',
          department_description: 'Finance team',
          is_active: true,
        }],
      }),
    );

    component.loadDepartments();

    expect(fixture.nativeElement.textContent).toContain('Finance');
    expect(fixture.nativeElement.textContent).toContain('FIN');
  });

  it('keeps current departments visible while refreshing and clears the refresh state', () => {
    component.departments = [{
      department_id: 1,
      department_name: 'Finance',
      department_code: 'FIN',
      department_description: 'Finance team',
      is_active: true,
    }];
    const response = new Subject<{ status: boolean; data: typeof component.departments }>();
    departmentsService.getDepartments.mockReturnValue(response);

    component.loadDepartments();
    fixture.detectChanges();

    expect(component.isRefreshing).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Finance');
    expect(fixture.nativeElement.textContent).not.toContain('Loading departments...');

    response.next({
      status: true,
      data: [{
        department_id: 2,
        department_name: 'Operations',
        department_code: 'OPS',
        department_description: 'Operations team',
        is_active: true,
      }],
    });
    response.complete();
    fixture.detectChanges();

    expect(component.isRefreshing).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Operations');
  });

  it('creates a department using a trimmed name and uppercase code', () => {
    const payload: DepartmentCreate = {
      department_name: 'Finance',
      department_code: 'FIN',
      department_description: 'Finance team',
      is_active: true,
    };
    departmentsService.createDepartment.mockReturnValue(
      of({
        status: true,
        data: { department_id: 1, ...payload },
      }),
    );

    component.openCreateModal();
    component.departmentForm.setValue({
      department_name: ' Finance ',
      department_code: 'fin',
      department_description: ' Finance team ',
      is_active: true,
    });
    component.saveDepartment();

    expect(departmentsService.createDepartment).toHaveBeenCalledWith(payload);
    expect(component.showModal).toBe(false);
  });

  it('opens department details in read-only mode', () => {
    const department = {
      department_id: 4,
      department_name: 'Finance',
      department_code: 'FIN',
      department_description: 'Finance team',
      is_active: true,
    };

    component.openViewModal(department);

    expect(component.modalMode).toBe('view');
    expect(component.departmentForm.disabled).toBe(true);
  });

  it('updates an existing department', () => {
    const department = {
      department_id: 4,
      department_name: 'Finance',
      department_code: 'FIN',
      department_description: 'Finance team',
      is_active: true,
    };
    departmentsService.updateDepartment.mockReturnValue(of({ status: true }));

    component.openEditModal(department);
    component.departmentForm.patchValue({ department_name: 'Operations' });
    component.saveDepartment();

    expect(departmentsService.updateDepartment).toHaveBeenCalledWith(4, {
      department_name: 'Operations',
      department_code: 'FIN',
      department_description: 'Finance team',
      is_active: true,
    });
  });

  it('shows a confirmation dialog before deleting a department', () => {
    const department = {
      department_id: 4,
      department_name: 'Finance',
      department_code: 'FIN',
      department_description: 'Finance team',
      is_active: true,
    };
    departmentsService.deleteDepartment.mockReturnValue(of({ status: true }));

    component.requestDeleteDepartment(department);

    expect(component.showDeleteConfirmation).toBe(true);
    expect(departmentsService.deleteDepartment).not.toHaveBeenCalled();

    component.deleteDepartment();

    expect(departmentsService.deleteDepartment).toHaveBeenCalledWith(4);
    expect(component.showDeleteConfirmation).toBe(false);
  });
});
