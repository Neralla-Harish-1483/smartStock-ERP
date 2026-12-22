import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { RolesServices } from '../../services/roles/roles';
import { UserService } from '../../services/users/users_services';
import { User, Users } from './users';

describe('Users', () => {
  let component: Users;
  let fixture: ComponentFixture<Users>;
  let userService: {
    getUsers: ReturnType<typeof vi.fn>;
    getreportinguser: ReturnType<typeof vi.fn>;
    getdepartments: ReturnType<typeof vi.fn>;
    getdesignations: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
    toggleUserStatus: ReturnType<typeof vi.fn>;
  };
  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    snackBarOpen = vi.fn();
    userService = {
      getUsers: vi.fn().mockReturnValue(of({ status: true, data: [] })),
      getreportinguser: vi.fn().mockReturnValue(of({ status: true, data: [] })),
      getdepartments: vi.fn().mockReturnValue(of({
        status: true,
        data: [{ department_id: 7, department_name: 'Operations' }],
      })),
      getdesignations: vi.fn().mockReturnValue(of({ status: true, data: [] })),
      updateUser: vi.fn().mockReturnValue(of({ status: true })),
      toggleUserStatus: vi.fn().mockReturnValue(of({ status: true })),
    };

    await TestBed.configureTestingModule({
      imports: [Users],
      providers: [
        { provide: UserService, useValue: userService },
        { provide: RolesServices, useValue: { getActiveRoles: vi.fn().mockReturnValue(of({ status: true, data: [] })) } },
        { provide: MatSnackBar, useValue: { open: snackBarOpen } },
        { provide: Router, useValue: {} },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Users);
    component = fixture.componentInstance;
    vi.spyOn(component, 'getCurrentUser').mockReturnValue({ userid: 1, role_id: 1 });
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the updated department name for the department id returned by the API', () => {
    component.displayedUsers = [userWithDepartment()];

    expect(component.getDepartmentName(component.displayedUsers[0])).toBe('Operations');
  });

  it('loads a user department id into the edit form', () => {
    component.editUser(userWithDepartment());

    expect(component.userForm.get('department')?.value).toBe(7);
  });

  it('includes disabled employee code and sends blank optional IDs as null when editing', () => {
    component.isEditMode = true;
    component.userForm.setValue({
      userid: 1,
      employee_code: 'EMP-1',
      username: 'employee@example.com',
      firstname: 'Test',
      lastname: 'Employee',
      mobilenumber: '1234567890',
      password: '',
      confirmPassword: '',
      role_id: 1,
      designation: '',
      department: '7',
      parent_user: '',
      profile_image: null,
      date_of_joining: '2025-01-01',
      status: true,
      isactive: true,
      restrict_user: false,
      account_locked: false,
      email_verified: true,
      remarks: '',
    });
    component.userForm.get('employee_code')?.disable();

    component.saveUser();

    expect(userService.updateUser).toHaveBeenCalledWith(expect.objectContaining({
      userid: 1,
      employee_code: 'EMP-1',
      department: 7,
      designation: null,
      parent_user: null,
      modified_by: 1,
    }));
  });

  it('updates a user status with the current user id after the API succeeds', () => {
    const user = userWithDepartment();

    component.toggleUserStatus(user);

    expect(userService.toggleUserStatus).toHaveBeenCalledWith({
      userid: 1,
      status: false,
      modified_by: 1,
    });
    expect(user.status).toBe(false);
  });

  it('keeps the previous status and reports the server error when status update fails', () => {
    const user = userWithDepartment();
    userService.toggleUserStatus.mockReturnValue(
      throwError(() => ({ error: { detail: 'Status update failed.' } })),
    );

    component.toggleUserStatus(user);

    expect(user.status).toBe(true);
    expect(snackBarOpen).toHaveBeenCalledWith('Status update failed.', 'Close', { duration: 5000 });
  });
});

function userWithDepartment(): User {
  return {
    userid: 1,
    employee_code: 'EMP-1',
    username: 'employee@example.com',
    firstname: 'Test',
    lastname: 'Employee',
    mobilenumber: '1234567890',
    role_id: 1,
    designation_id: null,
    department_id: 7,
    designation: null,
    department: null,
    parent_user: null,
    profile_image: null,
    date_of_joining: '2025-01-01',
    status: true,
    isactive: true,
    restrict_user: false,
    last_login: null,
    failed_login_attempts: 0,
    account_locked: false,
    password_changed_on: null,
    email_verified: true,
    deleted: false,
    created_by: null,
    createddate: '',
    modified_by: null,
    modifieddate: '',
    remarks: '',
  };
}
