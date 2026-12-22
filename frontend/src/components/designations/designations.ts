import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { finalize, timeout } from 'rxjs';
import { Designation, DesignationUpdate } from '../../interfaces/designations/designations';
import { DesignationsService } from '../../services/designations/designations';

@Component({
  selector: 'app-designations',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './designations.html',
  styleUrl: './designations.css',
})
export class Designations implements OnInit {
  designations: Designation[] = [];
  searchTerm = '';
  isLoading = false;
  isRefreshing = false;
  private hasLoaded = false;
  isSaving = false;
  isDeleting = false;
  showModal = false;
  showDeleteConfirmation = false;
  modalMode: 'create' | 'edit' | 'view' = 'create';
  selectedDesignationId: number | null = null;
  pendingDeleteDesignation: Designation | null = null;

  designationForm: FormGroup;

  constructor(
    private formBuilder: FormBuilder,
    private designationsService: DesignationsService,
    private snackBar: MatSnackBar,
    private changeDetector: ChangeDetectorRef,
  ) {
    this.designationForm = this.formBuilder.group({
      designation_name: ['', [Validators.required, Validators.maxLength(100)]],
      designation_code: ['', [
        Validators.required,
        Validators.maxLength(20),
        Validators.pattern(/^[A-Za-z0-9_-]+$/),
      ]],
      designation_description: ['', Validators.maxLength(255)],
      is_active: [true, Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadDesignations();
  }

  get filteredDesignations(): Designation[] {
    const search = this.searchTerm.trim().toLowerCase();
    if (!search) {
      return this.designations;
    }

    return this.designations.filter(designation =>
      designation.designation_name.toLowerCase().includes(search)
      || designation.designation_code.toLowerCase().includes(search)
      || (designation.designation_description || '').toLowerCase().includes(search)
    );
  }

  get activeDesignationCount(): number {
    return this.designations.filter(designation => designation.is_active).length;
  }

  get inactiveDesignationCount(): number {
    return this.designations.length - this.activeDesignationCount;
  }

  loadDesignations(): void {
    if (this.isLoading || this.isRefreshing) {
      return;
    }

    const initialLoad = !this.hasLoaded;
    this.isLoading = initialLoad;
    this.isRefreshing = !initialLoad;
    this.designationsService.getDesignations().pipe(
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
          this.snackBar.open(response.message || 'Could not load designations.', 'Close', {
            duration: 3000,
          });
          return;
        }

        this.designations = response.data;
        this.changeDetector.detectChanges();
      },
      error: error => {
        this.isLoading = false;
        this.snackBar.open(
          error?.name === 'TimeoutError'
            ? 'Loading designations timed out. Please try again.'
            : error?.error?.detail || 'Could not load designations. Please try again.',
          'Close',
          { duration: 3000 },
        );
      },
    });
  }

  openCreateModal(): void {
    this.modalMode = 'create';
    this.selectedDesignationId = null;
    this.designationForm.enable();
    this.designationForm.reset({
      designation_name: '',
      designation_code: '',
      designation_description: '',
      is_active: true,
    });
    this.showModal = true;
  }

  openEditModal(designation: Designation): void {
    this.modalMode = 'edit';
    this.selectedDesignationId = designation.designation_id;
    this.designationForm.enable();
    this.designationForm.patchValue(designation);
    this.showModal = true;
  }

  openViewModal(designation: Designation): void {
    this.modalMode = 'view';
    this.selectedDesignationId = designation.designation_id;
    this.designationForm.patchValue(designation);
    this.designationForm.disable();
    this.showModal = true;
  }

  closeModal(): void {
    if (!this.isSaving) {
      this.showModal = false;
      this.designationForm.enable();
      this.selectedDesignationId = null;
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  saveDesignation(): void {
    if (this.modalMode === 'view' || this.designationForm.invalid || this.isSaving) {
      this.designationForm.markAllAsTouched();
      return;
    }

    const values = this.designationForm.getRawValue();
    const payload: DesignationUpdate = {
      designation_name: values.designation_name!.trim(),
      designation_code: values.designation_code!.trim().toUpperCase(),
      designation_description: values.designation_description?.trim() || null,
      is_active: values.is_active!,
    };
    const selectedDesignationId = this.selectedDesignationId;
    const isEditing = this.modalMode === 'edit' && selectedDesignationId !== null;
    const request = isEditing
      ? this.designationsService.updateDesignation(selectedDesignationId, payload)
      : this.designationsService.createDesignation(payload);

    this.isSaving = true;
    request.subscribe({
      next: response => {
        this.isSaving = false;
        if (!response.status) {
          this.snackBar.open(response.message || 'Could not save designation.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.snackBar.open(
          isEditing ? 'Designation updated successfully.' : 'Designation created successfully.',
          'Close',
          { duration: 3000 },
        );
        this.showModal = false;
        this.designationForm.enable();
        this.selectedDesignationId = null;
        this.changeDetector.detectChanges();
        this.loadDesignations();
      },
      error: error => {
        this.isSaving = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not save designation. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }

  requestDeleteDesignation(designation: Designation): void {
    this.pendingDeleteDesignation = designation;
    this.showDeleteConfirmation = true;
  }

  cancelDeleteDesignation(): void {
    if (!this.isDeleting) {
      this.showDeleteConfirmation = false;
      this.pendingDeleteDesignation = null;
    }
  }

  deleteDesignation(): void {
    const designation = this.pendingDeleteDesignation;
    if (this.isDeleting || !designation) {
      return;
    }

    this.isDeleting = true;
    this.designationsService.deleteDesignation(designation.designation_id).subscribe({
      next: response => {
        this.isDeleting = false;
        if (!response.status) {
          this.snackBar.open(response.message || 'Could not delete designation.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.snackBar.open('Designation deleted successfully.', 'Close', { duration: 3000 });
        this.showDeleteConfirmation = false;
        this.pendingDeleteDesignation = null;
        this.loadDesignations();
        this.changeDetector.detectChanges();
      },
      error: error => {
        this.isDeleting = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not delete designation. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }
}
