import { Component, OnInit, ChangeDetectorRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { jwtDecode } from 'jwt-decode';

// Services
import { UserService } from '../../services/users/users_services';
import { RolesServices } from '../../services/roles/roles';

import { DepartmentList } from '../../interfaces/users/users';
import { DesignationList } from '../../interfaces/users/users';

// Interfaces
export interface User {
  userid?: number;
  employee_code: string;
  username: string;
  firstname: string;
  lastname: string;
  mobilenumber: string;
  password?: string;
  role_id: number;
  role_name?: string;
  designation: string;
  department: string;
  parent_user: number | null;
  parent_user_name?: string;
  profile_image: string | null;
  date_of_joining: string;
  status: boolean;
  isactive: boolean;
  restrict_user: boolean;
  last_login: string | null;
  failed_login_attempts: number;
  account_locked: boolean;
  password_changed_on: string | null;
  email_verified: boolean;
  deleted: boolean;
  created_by: number | null;
  createddate: string;
  modified_by: number | null;
  modifieddate: string;
  remarks: string;
}

export interface Role {
  role_id: number;
  role_name: string;
  role_description: string;
  is_active: boolean;
}

@Component({
  selector: 'app-users',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatPaginator],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit, AfterViewInit {
  // Data
  users: User[] = [];
  filteredUsers: User[] = [];
  displayedUsers: User[] = [];
  roles: Role[] = [];
  reportingUsers: User[] = []; // ✅ Separate array for reporting users
  
  // UI State
  showModal: boolean = false;
  isEditMode: boolean = false;
  isViewMode: boolean = false;
  searchTerm: string = '';
  filterStatus: string = 'all';
  filterRole: string = 'all';
  isLoading: boolean = false;
  isSaving: boolean = false;
  showPassword: boolean = false;
  
  // Form
  userForm!: FormGroup;
  userFormTabs: string[] = ['basic', 'organization', 'security', 'other'];
  activeTab: string = 'basic';
  
  // Pagination
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  
  pageSize: number = 10;
  pageSizeOptions: number[] = [5, 10, 25, 50, 100];
  totalItems: number = 0;
  
  // Stats
  totalUsers: number = 0;
  activeUsers: number = 0;
  inactiveUsers: number = 0;
  
  // Dropdown options
  departments: DepartmentList[] = [];
  designations: DesignationList[] = [];

  constructor(
    private fb: FormBuilder,
    private snackBar: MatSnackBar,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private userService: UserService,
    private roleService: RolesServices
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadRoles();
    this.loadUsers();
    this.loadReportingUsers(); // ✅ Load reporting users separately
  }

  getCurrentUser(): any {
    const token = localStorage.getItem('token');
    if (!token) {
      return null;
    }
    return jwtDecode(token);
  }

  ngAfterViewInit(): void {
    if (this.paginator) {
      this.paginator.page.subscribe(() => {
        this.updateDisplayedData();
      });
    }
    
    if (this.sort) {
      this.sort.sortChange.subscribe(() => {
        this.updateDisplayedData();
      });
    }
  }

  initForm(): void {
    this.userForm = this.fb.group({
      userid: [null],
      employee_code: ['', [Validators.required]],
      username: ['', [Validators.required, Validators.email]],
      firstname: ['', [Validators.required, Validators.minLength(2)]],
      lastname: ['', [Validators.required, Validators.minLength(2)]],
      mobilenumber: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      password: ['', [Validators.minLength(6)]],
      confirmPassword: [''],
      role_id: ['', [Validators.required]],
      designation: [''],
      department: [''],
      parent_user: [null],
      profile_image: [null],
      date_of_joining: ['', [Validators.required]],
      status: [true],
      isactive: [true],
      restrict_user: [false],
      account_locked: [false],
      email_verified: [false],
      remarks: ['']
    }, { 
      validators: this.passwordMatchValidator 
    });
  }

  passwordMatchValidator(g: FormGroup) {
    const password = g.get('password')?.value;
    const confirmPassword = g.get('confirmPassword')?.value;
    
    if (password !== confirmPassword) {
      g.get('confirmPassword')?.setErrors({ mismatch: true });
    } else {
      g.get('confirmPassword')?.setErrors(null);
    }
    return null;
  }

  get f() {
    return this.userForm.controls;
  }

  /**
   * Load all users
   */
  loadUsers(): void {
    this.isLoading = true;
    console.log('Loading users...');
    const currentUser = this.getCurrentUser();

    this.userService.getUsers(currentUser?.role_id).subscribe({
      next: (res: any) => {
        console.log('API Response:', res);
        this.isLoading = false;
        
        if (res.status && res.data) {
          this.users = res.data.map((item: any) => ({
            ...item,
            role_name: item.role?.role_name || '',
            parent_user_name: item.parent_user_details?.username || ''
          }));
          
          this.totalItems = this.users.length;
          this.applyFilter();
          this.updateStats();
          this.updateDisplayedData();
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load users', 'Close', { duration: 3000 });
        }
      },
      error: () => {
        this.isLoading = false;
        this.snackBar.open('Error loading users. Please try again.', 'Close', { duration: 3000 });
      }
    });
  }

  /**
   * Load roles for dropdown
   */
  loadRoles(): void {
    this.roleService.getActiveRoles().subscribe({
      next: (res: any) => {
        if (res.status && res.data) {
          this.roles = res.data;
        }
      },
      error: () => {
      }
    });
  }

  /**
   * ✅ Load reporting users for dropdown
   */
  loadReportingUsers(): void {
    const currentUser = this.getCurrentUser();
    if (!currentUser?.userid) {
      console.warn('No current user found');
      return;
    }

    this.userService.getreportinguser(currentUser.userid).subscribe({
      next: (res: any) => {
        if (res.status && res.data) {
          // Map API response to User interface
          this.reportingUsers = res.data.map((item: any) => ({
            userid: item.userid,
            employee_code: item.employee_code || '',
            username: item.username || '',
            firstname: item.firstname || '',
            lastname: item.lastname || '',
            mobilenumber: item.mobilenumber || '',
            role_id: item.role_id || 0,
            status: true,
            isactive: true,
            restrict_user: false,
            account_locked: false,
            email_verified: false,
            deleted: false,
            created_by: null,
            createddate: '',
            modified_by: null,
            modifieddate: '',
            remarks: '',
            designation: '',
            department: '',
            parent_user: null,
            profile_image: null,
            date_of_joining: '',
            last_login: null,
            failed_login_attempts: 0,
            password_changed_on: null
          }));
          console.log('Reporting users loaded:', this.reportingUsers);
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error fetching reporting users:', error);
        this.snackBar.open('Error fetching reporting users. Please try again.', 'Close', { duration: 3000 });
      }
    });
  }

  /**
   * Update stats
   */
  updateStats(): void {
    this.totalUsers = this.users.length;
    this.activeUsers = this.users.filter(u => u.status === true).length;
    this.inactiveUsers = this.users.filter(u => u.status === false).length;
  }

  /**
   * Apply filters
   */
  applyFilter(): void {
    if (!this.users || this.users.length === 0) {
      this.filteredUsers = [];
      return;
    }

    this.filteredUsers = this.users.filter(user => {
      const searchMatch = !this.searchTerm || 
        user.firstname?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        user.lastname?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        user.username?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        user.employee_code?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        user.mobilenumber?.includes(this.searchTerm);

      const statusMatch = this.filterStatus === 'all' || 
        (this.filterStatus === 'active' && user.status === true) ||
        (this.filterStatus === 'inactive' && user.status === false);

      const roleMatch = this.filterRole === 'all' || 
        user.role_id === parseInt(this.filterRole);

      return searchMatch && statusMatch && roleMatch;
    });
    
    this.totalItems = this.filteredUsers.length;
    this.updateDisplayedData();
    this.cdr.detectChanges();
  }

  /**
   * Update displayed data with pagination
   */
  updateDisplayedData(): void {
    if (!this.filteredUsers || this.filteredUsers.length === 0) {
      this.displayedUsers = [];
      return;
    }

    const startIndex = this.paginator ? this.paginator.pageIndex * this.paginator.pageSize : 0;
    const pageSize = this.paginator ? this.paginator.pageSize : this.pageSize;
    const endIndex = Math.min(startIndex + pageSize, this.filteredUsers.length);
    
    this.displayedUsers = this.filteredUsers.slice(startIndex, endIndex);
    
    if (this.paginator) {
      this.paginator.length = this.totalItems;
    }
    
    this.cdr.detectChanges();
  }

  /**
   * Search handler
   */
  onSearch(): void {
    this.applyFilter();
  }

  /**
   * Filter change handler
   */
  onFilterChange(): void {
    this.applyFilter();
  }

  /**
   * Clear filters
   */
  clearFilters(): void {
    this.searchTerm = '';
    this.filterStatus = 'all';
    this.filterRole = 'all';
    this.applyFilter();
  }

  /**
   * Open create user modal
   */
  openCreateUser(): void {
    this.isEditMode = false;
    this.isViewMode = false;
    this.activeTab = 'basic';
    this.openCreationApis()
  }

  openCreationApis(){
    this.userService.genuniqueemployeecode().subscribe({
      next: (res: any) => {
        if (res.status) {
          this.userForm.reset({
            status: true,
            isactive: true,
            restrict_user: false,
            account_locked: false,
            email_verified: false,
            date_of_joining: new Date().toISOString().split('T')[0]
          });
          this.userForm.patchValue({
            employee_code: res.uniquecode
          });
          this.showModal = true;
          this.enableFormControls();
        } else {
          this.snackBar.open("Error While Creating Employee code", "Ok", { duration: 2000 });
        }
      },
      error: () => {
        this.snackBar.open("Error Processing Request", "Ok", { duration: 2000 });
      }
    });
    this.userService.getdepartments().subscribe({
      next:(res:any)=>{
        if(res.status){
          this.departments = res.data;
        }
      },
      error:()=>{
        this.snackBar.open("Error Processing Request","Ok",{duration:2000})
      }
    })
    this.userService.getdesignations().subscribe({
      next:(res:any)=>{
        if(res.status){
          this.designations = res.data
        }
      },
      error:()=>{
        this.snackBar.open("Error Processing Request","Ok",{duration:2000})
      }
    })
  }

  editapis(){
    this.userService.getdepartments().subscribe({
      next:(res:any)=>{
        if(res.status){
          this.departments = res.data;
        }
      },
      error:()=>{
        this.snackBar.open("Error Processing Request","Ok",{duration:2000})
      }
    })
    this.userService.getdesignations().subscribe({
      next:(res:any)=>{
        if(res.status){
          this.designations = res.data
        }
      },
      error:()=>{
        this.snackBar.open("Error Processing Request","Ok",{duration:2000})
      }
    })
  }

  /**
   * View user details (Read-only mode)
   */
  viewUser(user: User): void {
    this.isViewMode = true;
    this.isEditMode = false;
    this.activeTab = 'basic';
    this.userForm.patchValue({
      ...user,
      password: '',
      confirmPassword: ''
    });
    this.showModal = true;
    this.disableFormControls();
  }

  /**
   * Edit user
   */
  editUser(user: User): void {
    this.editapis()
    this.isEditMode = true;
    this.isViewMode = false;
    this.activeTab = 'basic';
    this.userForm.patchValue({
      ...user,
      password: '',
      confirmPassword: ''
    });
    this.showModal = true;
    this.enableFormControls();
  }

  /**
   * Enable all form controls
   */
  private enableFormControls(): void {
    Object.keys(this.userForm.controls).forEach(key => {
      const control = this.userForm.get(key);
      if (key !== 'employee_code') {
        control?.enable();
      }
    });
  }

  /**
   * Disable all form controls
   */
  private disableFormControls(): void {
    Object.keys(this.userForm.controls).forEach(key => {
      this.userForm.get(key)?.disable();
    });
  }

  /**
   * Toggle user status
   */
  toggleUserStatus(user: User): void {
    user.status = !user.status;
    const currentUser = this.getCurrentUser()
    const payload = {
      "userid" : user.userid,
      "status" : user.status,
      "modified_by" : currentUser.userid
    }
    this.userService.toggleUserStatus(payload).subscribe({
      next: (res: any) => {
        if (res.status) {
          this.snackBar.open(
            `User ${user.status ? 'activated' : 'deactivated'} successfully`,
            'Close',
            { duration: 3000 }
          );
          this.updateStats();
          this.applyFilter();
        } else {
          user.status = !user.status;
          this.snackBar.open(res.message || 'Failed to update status', 'Close', { duration: 3000 });
        }
      },
      error: () => {
        user.status = !user.status;
        this.snackBar.open('Error updating user status. Please try again.', 'Close', { duration: 3000 });
      }
    });
  }

  /**
   * Delete user
   */
  deleteUser(user: User): void {
    if (confirm(`Are you sure you want to delete user "${user.firstname} ${user.lastname}"?`)) {
      const currentUser = this.getCurrentUser()
      const payload = {
        "userid" : user.userid,
        "modified_by" : currentUser.userid
      }
      this.userService.deleteUser(payload).subscribe({
        next: (res: any) => {
          if (res.status) {
            const index = this.users.findIndex(u => u.userid === user.userid);
            if (index > -1) {
              this.users.splice(index, 1);
              this.applyFilter();
              this.updateStats();
              this.snackBar.open('User deleted successfully', 'Close', { duration: 3000 });
            }
          } else {
            this.snackBar.open(res.message || 'Failed to delete user', 'Close', { duration: 3000 });
          }
        },
        error: () => {
          this.snackBar.open('Error deleting user. Please try again.', 'Close', { duration: 3000 });
        }
      });
    }
  }

  /**
   * Save user (Create or Update)
   */
  saveUser(): void {
    if (this.isViewMode) {
      this.closeModal();
      return;
    }

    if (this.userForm.invalid) {
      Object.keys(this.userForm.controls).forEach(key => {
        this.userForm.get(key)?.markAsTouched();
      });
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.isSaving = true;
    const formData = this.userForm.value;
    
    delete formData.confirmPassword;

    if (!this.isEditMode && !formData.password) {
      formData.password = this.generatePassword();
    }

    if (this.isEditMode && !formData.password) {
      delete formData.password;
    }
    const currentUser = this.getCurrentUser()
    const payload = {
      ...formData,
      created_by : currentUser.userid
    }

    const modifiedpayload = {
      ...formData,
      modified_by : currentUser.userid
    }

    const action = this.isEditMode 
      ? this.userService.updateUser(modifiedpayload)
      : this.userService.createUser(payload);

    action.subscribe({
      next: (res: any) => {
        this.isSaving = false;
        if (res.status) {
          this.snackBar.open(
            this.isEditMode ? 'User updated successfully' : 'User created successfully',
            'Close',
            { duration: 3000 }
          );
          this.closeModal();
          this.loadUsers();
        } else {
          this.snackBar.open(res.message || 'Operation failed', 'Close', { duration: 3000 });
        }
      },
      error: () => {
        this.isSaving = false;
        this.snackBar.open('Error saving user. Please try again.', 'Close', { duration: 3000 });
      }
    });
  }

  /**
   * Generate random password
   */
  generatePassword(): string {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  /**
   * Toggle password visibility
   */
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  /**
   * Set active tab
   */
  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  /**
   * Close modal
   */
  closeModal(): void {
    this.showModal = false;
    this.isSaving = false;
    this.isViewMode = false;
    this.isEditMode = false;
    this.userForm.reset();
    this.cdr.detectChanges();
  }

  /**
   * Refresh data
   */
  refreshData(): void {
    this.loadUsers();
    this.loadReportingUsers(); // ✅ Refresh reporting users too
    this.snackBar.open('Data refreshed', 'Close', { duration: 2000 });
  }

  /**
   * Get full name
   */
  getFullName(user: User): string {
    return `${user.firstname} ${user.lastname}`;
  }

  /**
   * Get user initials for avatar
   */
  getUserInitials(user: User): string {
    return `${user.firstname?.charAt(0) || ''}${user.lastname?.charAt(0) || ''}`.toUpperCase();
  }

  /**
   * Get role name by role_id
   */
  getRoleName(roleId: number): string {
    const role = this.roles.find(r => r.role_id === roleId);
    return role ? role.role_name : 'Unknown';
  }

  /**
   * Get role color class
   */
  getRoleColor(roleId: number): string {
    const colors: { [key: number]: string } = {
      1: 'badge-danger',
      2: 'badge-warning',
      3: 'badge-info',
      4: 'badge-success',
      5: 'badge-primary'
    };
    return colors[roleId] || 'badge-secondary';
  }

  /**
   * Validation helpers
   */
  isFieldInvalid(fieldName: string): boolean {
    const field = this.userForm.get(fieldName);
    return field ? (field.invalid && (field.dirty || field.touched)) : false;
  }

  getFieldError(fieldName: string): string {
    const field = this.userForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return 'This field is required';
      }
      if (field.errors['email']) {
        return 'Please enter a valid email address';
      }
      if (field.errors['minlength']) {
        return `Minimum ${field.errors['minlength'].requiredLength} characters required`;
      }
      if (field.errors['pattern']) {
        return 'Please enter a valid 10-digit mobile number';
      }
      if (field.errors['mismatch']) {
        return 'Passwords do not match';
      }
    }
    return '';
  }

  /**
   * ✅ Get users for reporting manager dropdown - FIXED
   */
  getAvailableManagers(): User[] {
    // Return the reporting users array directly
    return this.reportingUsers;
  }

  /**
   * Get status label
   */
  getStatusLabel(status: boolean): string {
    return status ? 'Active' : 'Inactive';
  }

  /**
   * Modal backdrop click handler
   */
  onModalBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeModal();
    }
  }
}