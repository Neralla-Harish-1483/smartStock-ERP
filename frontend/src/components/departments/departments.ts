import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { finalize, timeout } from 'rxjs';
import { Department, DepartmentUpdate } from '../../interfaces/departments/departments';
import { DepartmentsService } from '../../services/departments/departments';

@Component({
  selector: 'app-departments',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './departments.html',
  styleUrl: './departments.css',
})
export class Departments implements OnInit {
  departments: Department[] = [];
  searchTerm = '';
  isLoading = false;
  isRefreshing = false;
  private hasLoaded = false;
  isSaving = false;
  isDeleting = false;
  showModal = false;
  showDeleteConfirmation = false;
  modalMode: 'create' | 'edit' | 'view' = 'create';
  selectedDepartmentId: number | null = null;
  pendingDeleteDepartment: Department | null = null;

  departmentForm: FormGroup;

  constructor(
    private formBuilder: FormBuilder,
    private departmentsService: DepartmentsService,
    private snackBar: MatSnackBar,
    private changeDetector: ChangeDetectorRef,
  ) {
    this.departmentForm = this.formBuilder.group({
      department_name: ['', [Validators.required, Validators.maxLength(100)]],
      department_code: ['', [
        Validators.required,
        Validators.maxLength(20),
        Validators.pattern(/^[A-Za-z0-9_-]+$/),
      ]],
      department_description: ['', Validators.maxLength(255)],
      is_active: [true, Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadDepartments();
  }

  get filteredDepartments(): Department[] {
    const search = this.searchTerm.trim().toLowerCase();
    if (!search) {
      return this.departments;
    }

    return this.departments.filter(department =>
      department.department_name.toLowerCase().includes(search)
      || department.department_code.toLowerCase().includes(search)
      || (department.department_description || '').toLowerCase().includes(search)
    );
  }

  get activeDepartmentCount(): number {
    return this.departments.filter(department => department.is_active).length;
  }

  get inactiveDepartmentCount(): number {
    return this.departments.length - this.activeDepartmentCount;
  }

  loadDepartments(): void {
    if (this.isLoading || this.isRefreshing) {
      return;
    }

    const initialLoad = !this.hasLoaded;
    this.isLoading = initialLoad;
    this.isRefreshing = !initialLoad;
    this.departmentsService.getDepartments().pipe(
      timeout(15000),
      finalize(() => {
        this.isLoading = false;
        this.isRefreshing = false;
        this.changeDetector.detectChanges();
      }),
    ).subscribe({
      next: response => {
        this.hasLoaded = true;
        if (!response.status || !Array.isArray(response.data)) {
          this.snackBar.open(response.message || 'Could not load departments.', 'Close', {
            duration: 3000,
          });
          return;
        }

        this.departments = response.data;
        this.changeDetector.detectChanges();
      },
      error: error => {
        this.isLoading = false;
        this.snackBar.open(
          error?.name === 'TimeoutError'
            ? 'Loading departments timed out. Please try again.'
            : error?.error?.detail || 'Could not load departments. Please try again.',
          'Close',
          { duration: 3000 },
        );
      },
    });
  }

  openCreateModal(): void {
    this.modalMode = 'create';
    this.selectedDepartmentId = null;
    this.departmentForm.enable();
    this.departmentForm.reset({
      department_name: '',
      department_code: '',
      department_description: '',
      is_active: true,
    });
    this.showModal = true;
  }

  openEditModal(department: Department): void {
    this.modalMode = 'edit';
    this.selectedDepartmentId = department.department_id;
    this.departmentForm.enable();
    this.departmentForm.patchValue(department);
    this.showModal = true;
  }

  openViewModal(department: Department): void {
    this.modalMode = 'view';
    this.selectedDepartmentId = department.department_id;
    this.departmentForm.patchValue(department);
    this.departmentForm.disable();
    this.showModal = true;
  }

  closeModal(): void {
    if (!this.isSaving) {
      this.showModal = false;
      this.departmentForm.enable();
      this.selectedDepartmentId = null;
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  saveDepartment(): void {
    if (this.modalMode === 'view' || this.departmentForm.invalid || this.isSaving) {
      this.departmentForm.markAllAsTouched();
      return;
    }

    const values = this.departmentForm.getRawValue();
    const payload: DepartmentUpdate = {
      department_name: values.department_name!.trim(),
      department_code: values.department_code!.trim().toUpperCase(),
      department_description: values.department_description?.trim() || null,
      is_active: values.is_active!,
    };
    const selectedDepartmentId = this.selectedDepartmentId;
    const isEditing = this.modalMode === 'edit' && selectedDepartmentId !== null;
    const request = isEditing
      ? this.departmentsService.updateDepartment(selectedDepartmentId, payload)
      : this.departmentsService.createDepartment(payload);

    this.isSaving = true;
    request.subscribe({
      next: response => {
        this.isSaving = false;
        if (!response.status) {
          this.snackBar.open(response.message || 'Could not save department.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.snackBar.open(
          isEditing ? 'Department updated successfully.' : 'Department created successfully.',
          'Close',
          { duration: 3000 },
        );
        this.showModal = false;
        this.departmentForm.enable();
        this.selectedDepartmentId = null;
        this.changeDetector.detectChanges();
        this.loadDepartments();
      },
      error: error => {
        this.isSaving = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not save department. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }

  requestDeleteDepartment(department: Department): void {
    this.pendingDeleteDepartment = department;
    this.showDeleteConfirmation = true;
  }

  cancelDeleteDepartment(): void {
    if (!this.isDeleting) {
      this.showDeleteConfirmation = false;
      this.pendingDeleteDepartment = null;
    }
  }

  deleteDepartment(): void {
    const department = this.pendingDeleteDepartment;
    if (this.isDeleting || !department) {
      return;
    }

    this.isDeleting = true;
    this.departmentsService.deleteDepartment(department.department_id).subscribe({
      next: response => {
        this.isDeleting = false;
        if (!response.status) {
          this.snackBar.open(response.message || 'Could not delete department.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.snackBar.open('Department deleted successfully.', 'Close', { duration: 3000 });
        this.showDeleteConfirmation = false;
        this.pendingDeleteDepartment = null;
        this.loadDepartments();
        this.changeDetector.detectChanges();
      },
      error: error => {
        this.isDeleting = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not delete department. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }
}
