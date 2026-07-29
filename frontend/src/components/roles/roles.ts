import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { RolesServices } from '../../services/roles/roles';

// Interfaces
import { Role } from '../../interfaces/roles/roles';

@Component({
  selector: 'app-roles',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './roles.html',
  styleUrl: './roles.css',
})
export class Roles implements OnInit {
  // Data
  roles: Role[] = [];
  filteredRoles: Role[] = [];
  
  // UI State
  showModal: boolean = false;
  isEditMode: boolean = false;
  searchTerm: string = '';
  filterStatus: string = '';
  isLoading: boolean = false;
  
  // Form
  roleForm!: FormGroup;
  
  // Stats
  totalRoles: number = 0;
  activeRoles: number = 0;
  inactiveRoles: number = 0;

  constructor(
    private fb: FormBuilder,
    private snackBar: MatSnackBar,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private apiServices: RolesServices
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadRoles();
  }

  initForm(): void {
    this.roleForm = this.fb.group({
      role_id: [null],
      role_name: ['', [Validators.required, Validators.minLength(2)]],
      role_description: ['', [Validators.required, Validators.minLength(5)]],
      is_active: [true],
      restrict_role: [false]
    });
  }

  get f() {
    return this.roleForm.controls;
  }

  loadRoles(): void {
    this.isLoading = true;

    this.apiServices.loadAllRoles().subscribe({
      next:(res:any)=>{

      },
      error:()=>{
        
      }
    })


    
    // Mock data - Replace with actual API call
    setTimeout(() => {
      this.roles = [
        {
          role_id: 1,
          role_name: 'Super Admin',
          role_description: 'Complete access to all ERP modules and system settings.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-01T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-01T10:00:00'
        },
        {
          role_id: 2,
          role_name: 'Admin',
          role_description: 'Manages users, warehouses, inventory and business operations.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-02T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-02T10:00:00'
        },
        {
          role_id: 3,
          role_name: 'Warehouse Manager',
          role_description: 'Responsible for warehouse operations and stock management.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-03T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-03T10:00:00'
        },
        {
          role_id: 4,
          role_name: 'Inventory Manager',
          role_description: 'Maintains inventory, stock adjustments and transfers.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-04T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-04T10:00:00'
        },
        {
          role_id: 5,
          role_name: 'Purchase Manager',
          role_description: 'Handles suppliers and purchase order processing.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-05T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-05T10:00:00'
        },
        {
          role_id: 6,
          role_name: 'Sales Manager',
          role_description: 'Manages customers, sales orders and invoices.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-06T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-06T10:00:00'
        },
        {
          role_id: 7,
          role_name: 'Store Manager',
          role_description: 'Manages store operations and product availability.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-07T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-07T10:00:00'
        },
        {
          role_id: 8,
          role_name: 'Finance Manager',
          role_description: 'Handles accounting, payments and financial reporting.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-08T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-08T10:00:00'
        },
        {
          role_id: 9,
          role_name: 'Delivery Manager',
          role_description: 'Coordinates dispatch and delivery operations.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-09T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-09T10:00:00'
        },
        {
          role_id: 10,
          role_name: 'Quality Inspector',
          role_description: 'Performs quality inspections and approvals.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-10T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-10T10:00:00'
        },
        {
          role_id: 11,
          role_name: 'Auditor',
          role_description: 'Read-only access for auditing and compliance.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-11T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-11T10:00:00'
        },
        {
          role_id: 12,
          role_name: 'Employee',
          role_description: 'Standard user with limited access based on assigned permissions.',
          is_active: true,
          restrict_role: false,
          created_by: 1,
          created_date: '2024-01-12T10:00:00',
          modified_by: 1,
          modified_date: '2024-01-12T10:00:00'
        }
      ];
      
      this.isLoading = false;
      this.applyFilter();
      this.updateStats();
      this.cdr.detectChanges();
    }, 500);
  }

  updateStats(): void {
    this.totalRoles = this.roles.length;
    this.activeRoles = this.roles.filter(r => r.is_active === true).length;
    this.inactiveRoles = this.roles.filter(r => r.is_active === false).length;
  }

  applyFilter(): void {
    if (!this.roles || this.roles.length === 0) {
      this.filteredRoles = [];
      return;
    }

    this.filteredRoles = this.roles.filter(role => {
      const searchMatch = !this.searchTerm || 
        role.role_name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        role.role_description.toLowerCase().includes(this.searchTerm.toLowerCase());

      const statusMatch = !this.filterStatus ||
        (this.filterStatus === 'active' && role.is_active === true) ||
        (this.filterStatus === 'inactive' && role.is_active === false);

      return searchMatch && statusMatch;
    });
    
    this.cdr.detectChanges();
  }

  onSearch(): void {
    this.applyFilter();
  }

  onFilterChange(): void {
    this.applyFilter();
  }

  openCreateRole(): void {
    this.isEditMode = false;
    this.roleForm.reset({
      is_active: true,
      restrict_role: false
    });
    this.showModal = true;
  }

  editRole(role: Role): void {
    this.isEditMode = true;
    this.roleForm.patchValue(role);
    this.showModal = true;
  }

  viewRole(role: Role): void {
    this.snackBar.open(`Viewing role: ${role.role_name}`, 'Close', { duration: 3000 });
  }

  toggleRoleStatus(role: Role): void {
    role.is_active = !role.is_active;
    this.snackBar.open(
      `Role ${role.is_active ? 'activated' : 'deactivated'} successfully`,
      'Close',
      { duration: 3000 }
    );
    this.updateStats();
    this.applyFilter();
  }

  deleteRole(role: Role): void {
    if (role.restrict_role) {
      this.snackBar.open('This is a system role and cannot be deleted!', 'Close', { duration: 3000 });
      return;
    }

    if (confirm(`Are you sure you want to delete role "${role.role_name}"?`)) {
      const index = this.roles.indexOf(role);
      if (index > -1) {
        this.roles.splice(index, 1);
        this.applyFilter();
        this.updateStats();
        this.snackBar.open('Role deleted successfully', 'Close', { duration: 3000 });
      }
    }
  }

  saveRole(): void {
    if (this.roleForm.invalid) {
      Object.keys(this.roleForm.controls).forEach(key => {
        const control = this.roleForm.get(key);
        control?.markAsTouched();
      });
      
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    const formData = this.roleForm.value;

    if (this.isEditMode) {
      // Update existing role
      const index = this.roles.findIndex(r => r.role_id === formData.role_id);
      if (index > -1) {
        this.roles[index] = { 
          ...formData,
          modified_by: 1,
          modified_date: new Date().toISOString()
        };
        this.snackBar.open('Role updated successfully', 'Close', { duration: 3000 });
      }
    } else {
      // Create new role
      const newRole: Role = {
        ...formData,
        role_id: this.roles.length + 1,
        created_by: 1,
        created_date: new Date().toISOString(),
        modified_by: 1,
        modified_date: new Date().toISOString()
      };
      this.roles.push(newRole);
      this.snackBar.open('Role created successfully', 'Close', { duration: 3000 });
    }

    this.applyFilter();
    this.updateStats();
    this.closeModal();
  }

  closeModal(): void {
    this.showModal = false;
    this.roleForm.reset();
    this.cdr.detectChanges();
  }

  onModalBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeModal();
    }
  }

  refreshData(): void {
    this.loadRoles();
    this.snackBar.open('Data refreshed', 'Close', { duration: 2000 });
  }

  // Helper methods for validation
  isFieldInvalid(fieldName: string): boolean {
    const field = this.roleForm.get(fieldName);
    return field ? (field.invalid && (field.dirty || field.touched)) : false;
  }

  getFieldError(fieldName: string): string {
    const field = this.roleForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return 'This field is required';
      }
      if (field.errors['minlength']) {
        return `Minimum ${field.errors['minlength'].requiredLength} characters required`;
      }
    }
    return '';
  }

  getRoleUsers(roleId: number): number {
    // Mock - Replace with actual API call to get user count per role
    return Math.floor(Math.random() * 10);
  }
}