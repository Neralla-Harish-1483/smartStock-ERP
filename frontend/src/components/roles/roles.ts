import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { RolesServices } from '../../services/roles/roles';
import { jwtDecode } from 'jwt-decode';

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
  jwtService: any;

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
  getCurrentUser(): any {
  const token = localStorage.getItem('token');

  if (!token) {
    return null;
  }

  return jwtDecode(token);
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
  console.log('Loading roles from API...');
  const currentUser = this.getCurrentUser();

  this.apiServices.loadAllRoles(currentUser.role_id).subscribe({
    next: (res: any) => {
      console.log('API Response:', res);
      this.isLoading = false;
      
      if (res.status && res.data) {
        // Map API response to your role structure
        this.roles = res.data.map((item: any) => ({
          role_id: item.role_id,
          role_name: item.role_name,
          role_description: item.role_description || '',
          is_active: item.is_active === true || item.is_active === 1,
          restrict_role: item.restrict_role === true || item.restrict_role === 1,
          created_by: item.created_by,
          created_date: item.created_date,
          modified_by: item.modified_by,
          modified_date: item.modified_date
        }));
        
        console.log('Roles loaded:', this.roles.length);
        
        // Apply filter and update stats
        this.applyFilter();
        this.updateStats();
        this.cdr.detectChanges();
        
      } else {
        this.snackBar.open(res.message || 'Failed to load roles', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    },
    error: (error) => {
      this.isLoading = false;
      console.error('Error loading roles:', error);
      this.snackBar.open('Error loading roles. Please try again.', 'Close', { duration: 3000 });
      this.cdr.detectChanges();
    }
  });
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

  toggleRoleStatus(role: Role): void {
    role.is_active = !role.is_active;

    const currentUser = this.getCurrentUser()
    
    const payload = {
      "role_id" : role.role_id,
      "modified_by" : currentUser.userid,
      "is_active" : role.is_active
    }
    this.apiServices.roleActiveUpdate(payload).subscribe({
      next:(res:any)=>{
        if(res.status){
          this.snackBar.open(
            `Role ${role.is_active ? 'activated' : 'deactivated'} successfully`,
            'Close',
            { duration: 3000 }
          );
          this.updateStats();
          this.applyFilter();
        }
        else{
          this.snackBar.open("Error While Updating Status","Ok",{duration: 2000})
        }
      },
      error:()=>{
        this.snackBar.open("Error Processing Request","Ok",{duration: 2000})
      }
    })
  }

  deleteRole(role: Role): void {
  // ✅ Check if role is restricted (system role)
  if (role.restrict_role) {
    this.snackBar.open('This is a system role and cannot be deleted!', 'Close', { duration: 3000 });
    return;
  }

  // ✅ Check if it's the Master role (role_id = 1)
  if (role.role_id === 1) {
    this.snackBar.open('Cannot delete the Master role!', 'Close', { duration: 3000 });
    return;
  }

  if (confirm(`Are you sure you want to delete role "${role.role_name}"?`)) {
    // ✅ Call API to delete
    const currentUser = this.getCurrentUser();
    const payload = {
      "role_id" : role.role_id,
      "modified_by" : currentUser.userid
    }
    // console.log("delete payload: ",payload);
    
    this.apiServices.deleteRole(payload).subscribe({
      next: (res: any) => {
        if (res.status) {
          // ✅ Remove from local array
          const index = this.roles.findIndex(r => r.role_id === role.role_id);
          if (index > -1) {
            this.roles.splice(index, 1);
            this.applyFilter();
            this.updateStats();
            this.snackBar.open('Role deleted successfully', 'Close', { duration: 3000 });
            this.cdr.detectChanges();
          }
        } else {
          this.snackBar.open(res.message || 'Error while deleting role', 'Ok', { duration: 2000 });
        }
      },
      error: (error) => {
        console.error('Error deleting role:', error);
        this.snackBar.open('Error deleting role. Please try again.', 'Close', { duration: 3000 });
      }
    });
  }
}

 saveRole(): void {
  if (this.roleForm.invalid) {
    Object.keys(this.roleForm.controls).forEach(key => {
      this.roleForm.get(key)?.markAsTouched();
    });

    this.snackBar.open(
      'Please fill all required fields',
      'Close',
      { duration: 3000 }
    );

    return;
  }

  const currentUser = this.getCurrentUser();
  const formData = this.roleForm.value;

  if (this.isEditMode) {
    // ✅ Update existing role
    formData.modified_by = currentUser.userid;
    formData.modified_date = new Date().toISOString();

    const payload = {
      ...formData,
      modified_by : currentUser.userid,
      modified_date : new Date().toISOString(),
    }
    
    console.log("Role update payload: ",payload);
    
    this.apiServices.updateRole(payload).subscribe({
      next: (res: any) => {
        if (res.status) {
          this.snackBar.open(
            "Role Updated Successfully",
            "Close",
            { duration: 3000 }
          );
          
          // ✅ Close modal and reload data
          this.closeModal();
          this.loadRoles();
        } else {
          this.snackBar.open(
            res.message || 'Failed to update role',
            'Close',
            { duration: 3000 }
          );
        }
      },
      error: () => {
        this.snackBar.open(
          'Error updating role. Please try again.',
          'Close',
          { duration: 3000 }
        );
      }
    });

  } else {
    // ✅ Create new role
    const newRole = {
      ...formData,
      created_by: currentUser.userid,
      created_date: new Date().toISOString(),
      modified_by: currentUser.userid,
      modified_date: new Date().toISOString(),
      is_deleted: false
    };

    this.apiServices.createRole(newRole).subscribe({
      next: (res: any) => {
        if (res.status) {
          this.snackBar.open(
            "Role Created Successfully",
            "Close",
            { duration: 3000 }
          );
          
          // ✅ Close modal and reload data
          this.closeModal();
          this.loadRoles();
        } else {
          this.snackBar.open(
            res.message || 'Failed to create role',
            'Close',
            { duration: 3000 }
          );
        }
      },
      error: (error) => {
        console.error('Error creating role:', error);
        this.snackBar.open(
          'Error creating role. Please try again.',
          'Close',
          { duration: 3000 }
        );
      }
    });
  }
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