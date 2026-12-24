import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { MasterService, MasterItem, MasterType } from '../../services/master/master';

type MasterModalMode = 'create' | 'edit' | 'view';
type DeleteTarget =
  | { kind: 'type'; id: number; name: string }
  | { kind: 'item'; id: number; name: string };

@Component({
  selector: 'app-master',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './master.html',
  styleUrl: './master.css',
})
export class Master implements OnInit {
  masterTypes: MasterType[] = [];
  masterItems: MasterItem[] = [];
  countryMasterItems: MasterItem[] = [];
  countryMasterItemsLoaded = false;
  selectedMasterTypeId: number | null = null;
  isLoadingTypes = false;
  isLoadingItems = false;
  isSavingType = false;
  isSavingItem = false;
  isDeleting = false;
  showTypeModal = false;
  showItemModal = false;
  showDeleteConfirmation = false;
  showTypeDetail = false;
  typeModalMode: MasterModalMode = 'create';
  itemModalMode: MasterModalMode = 'create';
  typeModalMaster: MasterType | null = null;
  itemModalMasterId: number | null = null;
  pendingDelete: DeleteTarget | null = null;
  masterTypeSearchTerm = '';
  masterItemSearchTerm = '';

  readonly typeForm: FormGroup;
  readonly itemForm: FormGroup;

  constructor(
    private formBuilder: FormBuilder,
    private masterService: MasterService,
    private snackBar: MatSnackBar,
    private changeDetector: ChangeDetectorRef,
  ) {
    this.typeForm = this.formBuilder.group({
      master_type_name: ['', [Validators.required, Validators.maxLength(100)]],
      master_type_description: ['', Validators.maxLength(255)],
    });
    this.itemForm = this.formBuilder.group({
      master_name: ['', [Validators.required, Validators.maxLength(100)]],
      master_code: ['', [Validators.required, Validators.maxLength(50)]],
      master_description: ['', Validators.maxLength(255)],
      parent_master_id: [null],
    });
  }

  get selectedMasterType(): MasterType | undefined {
    return this.masterTypes.find(type => type.master_type_id === this.selectedMasterTypeId);
  }

  get isStateMasterType(): boolean {
    return this.selectedMasterType?.master_type_name.trim().toLowerCase() === 'state';
  }

  get isTypeNameReadOnly(): boolean {
    return this.typeModalMode === 'view'
      || (this.typeModalMode === 'edit' && !!this.typeModalMaster
        && this.isProtectedMasterType(this.typeModalMaster));
  }

  isProtectedMasterType(type: MasterType): boolean {
    return [
      'manufacturer type',
      'country',
      'state',
      'tax registration type',
      'industry type',
      'capacity unit',
    ].includes(
      type.master_type_name.trim().toLowerCase(),
    );
  }

  get filteredMasterTypes(): MasterType[] {
    const search = this.masterTypeSearchTerm.trim().toLowerCase();
    if (!search) {
      return this.masterTypes;
    }
    return this.masterTypes.filter(type =>
      type.master_type_name.toLowerCase().includes(search)
      || (type.master_type_description || '').toLowerCase().includes(search)
    );
  }

  get filteredMasterItems(): MasterItem[] {
    const search = this.masterItemSearchTerm.trim().toLowerCase();
    if (!search) {
      return this.masterItems;
    }
    return this.masterItems.filter(item =>
      item.master_name.toLowerCase().includes(search)
      || item.master_code.toLowerCase().includes(search)
      || (item.master_description || '').toLowerCase().includes(search)
    );
  }

  ngOnInit(): void {
    this.loadMasterTypes();
  }

  loadMasterTypes(): void {
    this.isLoadingTypes = true;
    this.masterService.getMasterTypes().subscribe({
      next: response => {
        this.isLoadingTypes = false;
        if (!response.status || !Array.isArray(response.data)) {
          this.snackBar.open(response.message || 'Could not load master types.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.masterTypes = response.data;
        if (this.selectedMasterTypeId !== null) {
          if (this.masterTypes.some(type => type.master_type_id === this.selectedMasterTypeId)) {
            this.loadMasterItems();
          } else {
            this.selectedMasterTypeId = null;
            this.masterItems = [];
            this.showTypeDetail = false;
            this.changeDetector.detectChanges();
          }
        } else {
          this.masterItems = [];
          this.changeDetector.detectChanges();
        }
      },
      error: error => {
        this.isLoadingTypes = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not load master types. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }

  openCreateMasterType(): void {
    this.typeModalMode = 'create';
    this.typeModalMaster = null;
    this.typeForm.enable();
    this.typeForm.reset({ master_type_name: '', master_type_description: '' });
    this.showTypeModal = true;
  }

  openEditMasterType(masterType: MasterType): void {
    this.typeModalMode = 'edit';
    this.typeModalMaster = masterType;
    this.typeForm.enable();
    this.typeForm.patchValue(masterType);
    this.showTypeModal = true;
  }

  openViewMasterType(masterType: MasterType): void {
    this.typeModalMode = 'view';
    this.typeModalMaster = masterType;
    this.typeForm.enable();
    this.typeForm.patchValue(masterType);
    this.typeForm.disable();
    this.showTypeModal = true;
  }

  closeTypeModal(): void {
    if (!this.isSavingType) {
      this.showTypeModal = false;
      this.typeForm.enable();
      this.typeModalMaster = null;
    }
  }

  openMasterType(masterType: MasterType): void {
    this.selectedMasterTypeId = masterType.master_type_id;
    this.masterItemSearchTerm = '';
    this.showTypeDetail = true;
    this.masterItems = [];
    if (
      masterType.master_type_name.trim().toLowerCase() === 'state'
      && this.masterTypes.some(
        type => type.master_type_name.trim().toLowerCase() === 'country' && type.is_active,
      )
    ) {
      this.loadCountryMasterItems();
    }
    this.loadMasterItems();
  }

  openAddMasterItem(masterType: MasterType): void {
    this.openMasterType(masterType);
    this.prepareMasterItemForm();
  }

  openCreateMasterItem(): void {
    if (this.selectedMasterTypeId !== null) {
      this.prepareMasterItemForm();
    }
  }

  private prepareMasterItemForm(): void {
    if (
      this.isStateMasterType
      && !this.masterTypes.some(
        type => type.master_type_name.trim().toLowerCase() === 'country' && type.is_active,
      )
    ) {
      this.snackBar.open('An active Country master type is required before adding states.', 'Close', {
        duration: 3000,
      });
      return;
    }

    this.itemModalMode = 'create';
    this.itemModalMasterId = null;
    this.itemForm.enable();
    this.itemForm.reset({
      master_name: '',
      master_code: '',
      master_description: '',
      parent_master_id: null,
    });

    const parentControl = this.itemForm.get('parent_master_id');
    this.configureParentMasterControl(parentControl);
    this.showItemModal = true;
  }

  openEditMasterItem(item: MasterItem): void {
    this.itemModalMode = 'edit';
    this.itemModalMasterId = item.master_id;
    this.itemForm.enable();
    this.configureParentMasterControl(this.itemForm.get('parent_master_id'));
    this.itemForm.patchValue(item);
    this.showItemModal = true;
  }

  openViewMasterItem(item: MasterItem): void {
    this.itemModalMode = 'view';
    this.itemModalMasterId = item.master_id;
    this.itemForm.enable();
    this.configureParentMasterControl(this.itemForm.get('parent_master_id'));
    this.itemForm.patchValue(item);
    this.itemForm.disable();
    this.showItemModal = true;
  }

  private configureParentMasterControl(parentControl: AbstractControl | null): void {
    if (this.isStateMasterType) {
      parentControl?.setValidators(Validators.required);
      this.loadCountryMasterItems();
    } else {
      parentControl?.clearValidators();
      this.countryMasterItems = [];
    }
    parentControl?.updateValueAndValidity();
  }

  private loadCountryMasterItems(): void {
    if (this.countryMasterItemsLoaded) {
      return;
    }
    const countryType = this.masterTypes.find(
      type => type.master_type_name.trim().toLowerCase() === 'country' && type.is_active,
    );
    if (!countryType) {
      this.snackBar.open('An active Country master type is required before adding states.', 'Close', {
        duration: 3000,
      });
      this.showItemModal = false;
      return;
    }

    this.countryMasterItemsLoaded = true;
    this.masterService.getMasters(countryType.master_type_id).subscribe({
      next: response => {
        if (!response.status || !Array.isArray(response.data)) {
          this.countryMasterItemsLoaded = false;
          this.snackBar.open(response.message || 'Could not load countries.', 'Close', {
            duration: 3000,
          });
          return;
        }
        this.countryMasterItems = response.data.filter(item => item.is_active);
        this.changeDetector.detectChanges();
      },
      error: error => {
        this.countryMasterItemsLoaded = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not load countries. Please try again.',
          'Close',
          { duration: 3000 },
        );
      },
    });
  }

  getParentMasterName(parentMasterId: number | null): string {
    return this.countryMasterItems.find(item => item.master_id === parentMasterId)?.master_name || '-';
  }

  closeItemModal(): void {
    if (!this.isSavingItem) {
      this.showItemModal = false;
      this.itemForm.enable();
      this.itemModalMasterId = null;
    }
  }

  backToMasterTypes(): void {
    this.showTypeDetail = false;
    this.showItemModal = false;
    this.selectedMasterTypeId = null;
    this.masterTypeSearchTerm = '';
    this.masterItemSearchTerm = '';
    this.masterItems = [];
    this.countryMasterItems = [];
    this.countryMasterItemsLoaded = false;
  }

  onModalBackdropClick(event: MouseEvent, modal: 'type' | 'item'): void {
    if (event.target === event.currentTarget) {
      modal === 'type' ? this.closeTypeModal() : this.closeItemModal();
    }
  }

  requestDeleteMasterType(masterType: MasterType): void {
    this.pendingDelete = {
      kind: 'type',
      id: masterType.master_type_id,
      name: masterType.master_type_name,
    };
    this.showDeleteConfirmation = true;
  }

  requestDeleteMasterItem(item: MasterItem): void {
    this.pendingDelete = {
      kind: 'item',
      id: item.master_id,
      name: item.master_name,
    };
    this.showDeleteConfirmation = true;
  }

  cancelDelete(): void {
    if (!this.isDeleting) {
      this.showDeleteConfirmation = false;
      this.pendingDelete = null;
    }
  }

  confirmDelete(): void {
    const target = this.pendingDelete;
    if (this.isDeleting || !target) {
      return;
    }

    this.isDeleting = true;
    const request = target.kind === 'type'
      ? this.masterService.deleteMasterType(target.id)
      : this.masterService.deleteMaster(target.id);
    request.subscribe({
      next: response => {
        this.isDeleting = false;
        if (!response.status) {
          this.snackBar.open(response.message || 'Could not delete this master record.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.snackBar.open(
          target.kind === 'type'
            ? 'Master type deleted successfully.'
            : 'Master value deleted successfully.',
          'Close',
          { duration: 3000 },
        );
        this.showDeleteConfirmation = false;
        this.pendingDelete = null;
        if (target.kind === 'type') {
          this.loadMasterTypes();
        } else {
          this.loadMasterItems();
        }
        this.changeDetector.detectChanges();
      },
      error: error => {
        this.isDeleting = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not delete this master record. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }

  loadMasterItems(): void {
    const masterTypeId = this.selectedMasterTypeId;
    if (masterTypeId === null) {
      this.masterItems = [];
      return;
    }

    this.isLoadingItems = true;
    this.masterService.getMasters(masterTypeId).subscribe({
      next: response => {
        this.isLoadingItems = false;
        if (!response.status || !Array.isArray(response.data)) {
          this.snackBar.open(response.message || 'Could not load master items.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.masterItems = response.data;
        this.changeDetector.detectChanges();
      },
      error: error => {
        this.isLoadingItems = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not load master items. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }

  saveMasterType(): void {
    if (this.typeModalMode === 'view' || this.typeForm.invalid || this.isSavingType) {
      this.typeForm.markAllAsTouched();
      return;
    }

    const values = this.typeForm.getRawValue();
    const payload = {
      master_type_name: values.master_type_name!.trim(),
      master_type_description: values.master_type_description?.trim() || null,
    };
    const masterTypeId = this.typeModalMaster?.master_type_id;
    const isEditing = this.typeModalMode === 'edit' && masterTypeId !== undefined;
    const request = isEditing
      ? this.masterService.updateMasterType(masterTypeId, payload)
      : this.masterService.createMasterType(payload);
    this.isSavingType = true;
    request.subscribe({
      next: response => {
        this.isSavingType = false;
        if (!response.status) {
          this.snackBar.open(response.message || 'Could not create master type.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.snackBar.open(
          isEditing ? 'Master type updated successfully.' : 'Master type created successfully.',
          'Close',
          { duration: 3000 },
        );
        this.typeForm.reset({ master_type_name: '', master_type_description: '' });
        this.selectedMasterTypeId = response.data?.master_type_id ?? this.selectedMasterTypeId;
        this.showTypeModal = false;
        this.typeForm.enable();
        this.typeModalMaster = null;
        this.showTypeDetail = this.selectedMasterTypeId !== null;
        this.loadMasterTypes();
      },
      error: error => {
        this.isSavingType = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not create master type. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }

  saveMasterItem(): void {
    if (
      this.itemModalMode === 'view'
      || this.selectedMasterTypeId === null
      || this.itemForm.invalid
      || this.isSavingItem
    ) {
      this.itemForm.markAllAsTouched();
      return;
    }

    const values = this.itemForm.getRawValue();
    const payload = {
      master_type_id: this.selectedMasterTypeId,
      master_name: values.master_name!.trim(),
      master_code: values.master_code!.trim().toUpperCase(),
      master_description: values.master_description?.trim() || null,
      parent_master_id: values.parent_master_id ? Number(values.parent_master_id) : null,
    };
    const selectedMasterItemId = this.itemModalMasterId;
    const request = this.itemModalMode === 'edit' && selectedMasterItemId !== null
      ? this.masterService.updateMaster(selectedMasterItemId, payload)
      : this.masterService.createMaster(payload);
    const isEditing = this.itemModalMode === 'edit' && selectedMasterItemId !== null;
    this.isSavingItem = true;
    request.subscribe({
      next: response => {
        this.isSavingItem = false;
        if (!response.status) {
          this.snackBar.open(response.message || 'Could not create master item.', 'Close', {
            duration: 3000,
          });
          this.changeDetector.detectChanges();
          return;
        }

        this.snackBar.open(
          isEditing ? 'Master value updated successfully.' : 'Dropdown value added successfully.',
          'Close',
          { duration: 3000 },
        );
        this.itemForm.reset({ master_name: '', master_code: '', master_description: '' });
        this.showItemModal = false;
        this.itemForm.enable();
        this.itemModalMasterId = null;
        this.loadMasterItems();
      },
      error: error => {
        this.isSavingItem = false;
        this.snackBar.open(
          error?.error?.detail || 'Could not create master item. Please try again.',
          'Close',
          { duration: 3000 },
        );
        this.changeDetector.detectChanges();
      },
    });
  }
}
