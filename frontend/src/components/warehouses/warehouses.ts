import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
// Interfaces
import { Warehouse } from '../../interfaces/warehouse/warehouse';
import { Manager } from '../../interfaces/warehouse/manager';
import { WarehouseStaff } from '../../interfaces/warehouse/warehousestaff';
import { User } from '../../interfaces/warehouse/user';
import { WarehouseService } from '../../services/warehouses/warehouses';
import { WarehouseTypes } from '../../interfaces/warehouse/warehouseTypes';
import { jwtDecode } from 'jwt-decode';

@Component({
  selector: 'app-warehouses',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './warehouses.html',
  styleUrl: './warehouses.css',
})
export class Warehouses implements OnInit {
  // Data
  warehouses: Warehouse[] = [];
  filteredWarehouses: Warehouse[] = [];
  managers: Manager[] = [];
  allUsers: User[] = [];
  warehouseStaff: WarehouseStaff[] = [];
  warehousetypes: WarehouseTypes[] = [];
  
  // UI State
  showModal: boolean = false;
  showStaffModal: boolean = false;
  isEditMode: boolean = false;
  activeTab: string = 'basic';
  searchTerm: string = '';
  filterType: string = '';
  filterStatus: string = '';

  // Form Groups
  warehouseForm!: FormGroup;
  staffForm!: FormGroup;
  
  selectedWarehouse: Warehouse | null = null;
  
  // Stats
  activeWarehouses: number = 0;
  totalCapacity: number = 0;
  totalStaff: number = 0;

  // Loading state
  isLoading: boolean = false;

  // Role mapping
  private roleMap: { [key: number]: string } = {
    1: 'Super Admin',
    2: 'Admin',
    3: 'Manager',
    4: 'Supervisor',
    5: 'Staff',
    6: 'Delivery',
    7: 'Maintenance',
    8: 'Warehouse Manager',
    9: 'Inventory Manager',
    10: 'Purchase Manager',
    11: 'Sales Manager',
    12: 'Store Manager',
    13: 'Finance Manager',
    14: 'Quality Inspector',
    15: 'Auditor',
    16: 'Employee'
  };

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private fb: FormBuilder,
    private apiService: WarehouseService,
    private cdr: ChangeDetectorRef
  ) {
    this.initForms();
  }

  ngOnInit(): void {
    this.loadAllData();
  }

  getCurrentUser(): any {
    const token = localStorage.getItem('token');
    if (!token) {
      return null;
    }
    return jwtDecode(token);
  }

  loadAllData(): void {
    this.isLoading = true;
    this.loadWarehouses();
    this.loadManagers();
    this.loadWarehouseStaff();
  }

  initForms(): void {
    this.warehouseForm = this.fb.group({
      warehouse_id: [null],
      warehouse_name: ['', [Validators.required, Validators.minLength(2)]],
      warehouse_code: ['', [Validators.required, Validators.minLength(3)]],
      warehouse_type: [''],
      description: [''],
      contact_person: [''],
      contact_number: [''],
      email: ['', [Validators.email]],
      address_line1: [''],
      address_line2: [''],
      city: ['', Validators.required],
      state: ['', Validators.required],
      country: ['India'],
      pincode: [''],
      latitude: [0],
      longitude: [0],
      total_area_sqft: [0],
      storage_capacity: [0, Validators.min(0)],
      storage_unit: [''],
      number_of_racks: [0],
      number_of_sections: [0],
      temperature_control: [false],
      cold_storage_available: [false],
      security_available: [false],
      warehouse_manager_id: [null],
      opening_date: [''],
      operating_hours: [''],
      is_active: [true]
    });

    this.staffForm = this.fb.group({
      user_id: ['', Validators.required],
      role_id: ['', Validators.required],
      assigned_date: ['', Validators.required],
      is_active: [true]
    });
  }

  get f() {
    return this.warehouseForm.controls;
  }

  get sf() {
    return this.staffForm.controls;
  }

  loadWarehouses(): void {
    console.log("loadWarehouses called");

    this.apiService.getWarehouseDetails().subscribe({
      next: (res: any) => {
        console.log("API Response :", res);
        this.isLoading = false;

        if (res.status) {
          this.warehouses = res.data || [];
          console.log("Warehouses loaded:", this.warehouses.length);
          
          this.applyFilter();
          this.updateStats();
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load warehouses', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error loading warehouses:', error);
        this.snackBar.open('Error loading warehouses. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  loadManagers(): void {
    this.apiService.getallwarehousemanagers().subscribe({
      next: (res: any) => {
        if (res.status) {
          this.managers = res.data;
          console.log("Managers loaded:", this.managers);
        }
      },
      error: () => {
        this.snackBar.open("Error Processing Request", "Ok", { duration: 2000 });
      }
    });
  }


  loadWarehouseStaff(): void {
    // This will be populated from manageStaff
    this.warehouseStaff = [];
  }

  updateStats(): void {
    this.activeWarehouses = this.warehouses.filter(w => w.is_active === true).length;
    this.totalCapacity = this.warehouses.reduce((sum, w) => {
      const capacity = typeof w.storage_capacity === 'string' 
        ? parseFloat(w.storage_capacity) 
        : (w.storage_capacity || 0);
      return sum + (isNaN(capacity) ? 0 : capacity);
    }, 0);
  }

  updateStaffCount(): void {
    this.totalStaff = this.warehouseStaff.filter(s => s.is_active === true).length;
  }

  getManagerName(managerId: number): string {
    if (!managerId) return 'Not Assigned';
    const manager = this.managers.find(m => m.userid === managerId);
    return manager ? `${manager.firstname} ${manager.lastname}` : 'Not Assigned';
  }

  getStaffCount(warehouseId?: number): number {
    if (!warehouseId) return 0;
    return this.warehouseStaff.filter(s => s.warehouse_id === warehouseId && s.is_active === true).length;
  }

  // ✅ NEW: Get staff display name with proper fallback
  getStaffDisplayName(staff: WarehouseStaff): string {
    if (staff.user_details) {
      const firstName = staff.user_details.firstname || '';
      const lastName = staff.user_details.lastname || '';
      if (firstName || lastName) {
        return `${firstName} ${lastName}`.trim();
      }
      return staff.user_details.username || 'Unknown User';
    }
    
    // Fallback: try to find in allUsers
    const user = this.allUsers.find(u => u.user_id === staff.user_id);
    if (user) {
      return `${user.firstname} ${user.lastname}`.trim() || user.username || 'Unknown User';
    }
    
    return 'Unknown User';
  }

  // ✅ NEW: Get staff role display
  getStaffRoleDisplay(staff: WarehouseStaff): string {
    // Try to get role from user_details
    if (staff.user_details?.role_id) {
      return this.getRoleName(staff.user_details.role_id);
    }
    
    // Try staff.role_id
    if (staff.role_id) {
      if (typeof staff.role_id === 'number') {
        return this.getRoleName(staff.role_id);
      }
      return staff.role_id;
    }
    
    return 'Staff';
  }

  // ✅ Helper: Get role name from role_id
  getRoleName(roleId: number): string {
    return this.roleMap[roleId] || 'Staff';
  }

  // ✅ Get staff name by user_id (for backward compatibility)
  getStaffName(userId: number): string {
    if (!userId) return 'Unknown User';
    
    const staff = this.warehouseStaff.find(s => s.user_id === userId);
    if (staff) {
      return this.getStaffDisplayName(staff);
    }
    
    const user = this.allUsers.find(u => u.user_id === userId);
    if (user) {
      return `${user.firstname} ${user.lastname}`.trim() || user.username || 'Unknown User';
    }
    
    return 'Unknown User';
  }

  get availableUsers(): User[] {
    if (!this.selectedWarehouse) return [];
    
    const assignedUserIds = this.warehouseStaff
      .filter(s => s.warehouse_id === this.selectedWarehouse?.warehouse_id)
      .map(s => s.user_id);
    
    return this.allUsers.filter(u => !assignedUserIds.includes(u.user_id) && u.is_active === true);
  }

  applyFilter(): void {
    console.log("applyFilter called with warehouses:", this.warehouses.length);
    
    if (!this.warehouses || this.warehouses.length === 0) {
      this.filteredWarehouses = [];
      return;
    }

    this.filteredWarehouses = this.warehouses.filter(warehouse => {
      const searchMatch = !this.searchTerm || 
        (warehouse.warehouse_name && warehouse.warehouse_name.toLowerCase().includes(this.searchTerm.toLowerCase())) ||
        (warehouse.warehouse_code && warehouse.warehouse_code.toLowerCase().includes(this.searchTerm.toLowerCase())) ||
        (warehouse.city && warehouse.city.toLowerCase().includes(this.searchTerm.toLowerCase()));

      const typeMatch = !this.filterType || 
        (warehouse.warehouse_type && warehouse.warehouse_type === this.filterType);

      const statusMatch = !this.filterStatus ||
        (this.filterStatus === 'active' && warehouse.is_active === true) ||
        (this.filterStatus === 'inactive' && warehouse.is_active === false);

      return searchMatch && typeMatch && statusMatch;
    });
    
    console.log('Filtered warehouses count:', this.filteredWarehouses.length);
    this.cdr.detectChanges();
  }

  onSearch(): void {
    this.applyFilter();
  }

  openCreateWarehouse(): void {
    this.apiService.generatedWarehouseCode().subscribe({
      next: (res: any) => {
        if (res.status) {
          this.warehouseForm.patchValue({
            warehouse_code: res.uniquecode
          });
        } else {
          this.snackBar.open("Unique Code is not Generated", "Ok", { duration: 2000 });
        }
      },
      error: () => {
        this.snackBar.open("Error Processing Request", "Ok", { duration: 2000 });
      }
    });

    this.apiService.warehouseTypes().subscribe({
      next: (res: any) => {
        if (res.status) {
          this.warehousetypes = res.data;
        } else {
          this.snackBar.open("Failed to load warehouse types", "Ok", { duration: 2000 });
        }
      },
      error: () => {
        this.snackBar.open("Error Processing Request", "Ok", { duration: 2000 });
      }
    });

    this.getCurrentLocation();
    
    this.isEditMode = false;
    this.warehouseForm.reset({
      country: 'India',
      is_active: true,
      temperature_control: false,
      cold_storage_available: false,
      security_available: false,
      latitude: 0,
      longitude: 0,
      total_area_sqft: 0,
      storage_capacity: 0,
      number_of_racks: 0,
      number_of_sections: 0
    });
    this.activeTab = 'basic';
    this.showModal = true;
  }

  editWarehouse(warehouse: Warehouse): void {
    this.isEditMode = true;
    this.warehouseForm.patchValue(warehouse);
    this.activeTab = 'basic';
    this.showModal = true;
  }

  viewWarehouse(warehouse: Warehouse): void {
    this.snackBar.open(`Viewing warehouse: ${warehouse.warehouse_name}`, 'Close', { duration: 3000 });
  }

  // ✅ FIXED: manageStaff with proper mapping
  manageStaff(warehouse: Warehouse): void {
    console.log("Manage Staff button clicked:", warehouse);

    this.apiService.getstafftowarehouse(warehouse.warehouse_id!).subscribe({
      next: (res: any) => {
        console.log("API Response for staff:", res);
        
        if (res.status) {
          this.selectedWarehouse = warehouse;
          
          // ✅ Map API response to WarehouseStaff format
          this.warehouseStaff = res.data.map((item: any) => ({
            warehouse_user_id: item.warehouse_user_id || null,
            warehouse_id: warehouse.warehouse_id!,
            user_id: item.userid,
            role_id: item.role_id || 'Staff',
            assigned_date: item.assigned_date || new Date().toISOString().split('T')[0],
            is_active: item.is_active !== undefined ? item.is_active : true,
            user_details: {
              userid: item.userid,
              employee_code: item.employee_code || '',
              username: item.username || '',
              firstname: item.firstname || '',
              lastname: item.lastname || '',
              mobilenumber: item.mobilenumber || '',
              role_id: item.role_id || 0
            }
          }));

          console.log("Warehouse Staff mapped:", this.warehouseStaff);

          this.staffForm.reset({
            is_active: true,
            assigned_date: new Date().toISOString().split('T')[0]
          });

          this.showStaffModal = true;
          this.cdr.detectChanges();

        } else {
          this.snackBar.open(
            res.message || "No staff found",
            "OK",
            { duration: 3000 }
          );
        }
      },
      error: (error) => {
        console.error("Error loading warehouse staff:", error);
        this.snackBar.open(
          "Error loading warehouse staff",
          "OK",
          { duration: 3000 }
        );
      }
    });
  }

  addStaffToWarehouse(): void {
    if (this.staffForm.invalid) {
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    const staffData = this.staffForm.value;
    const payload = {
      warehouse_id: this.selectedWarehouse!.warehouse_id,
      user_id: staffData.user_id,
      role_id: staffData.role_id,
      assigned_date: staffData.assigned_date || new Date().toISOString().split('T')[0],
      is_active: staffData.is_active
    };

    // this.apiService.addStaffToWarehouse(payload).subscribe({
    //   next: (res: any) => {
    //     if (res.status) {
    //       // Add the new staff to the list
    //       const newStaff: WarehouseStaff = {
    //         ...payload,
    //         warehouse_user_id: res.data?.warehouse_user_id || Date.now(),
    //         user_id: payload.user_id
    //       };
    //       this.warehouseStaff.push(newStaff);
    //       this.updateStaffCount();
    //       this.snackBar.open('Staff member added successfully', 'Close', { duration: 3000 });
    //       this.staffForm.reset({
    //         is_active: true,
    //         assigned_date: new Date().toISOString().split('T')[0]
    //       });
    //     } else {
    //       this.snackBar.open(res.message || 'Failed to add staff', 'Close', { duration: 3000 });
    //     }
    //   },
    //   error: () => {
    //     this.snackBar.open('Error adding staff member', 'Close', { duration: 3000 });
    //   }
    // });
  }

  toggleStaffStatus(staff: WarehouseStaff): void {
    staff.is_active = !staff.is_active;
    this.updateStaffCount();
    this.snackBar.open(
      `Staff ${staff.is_active ? 'activated' : 'deactivated'} successfully`,
      'Close',
      { duration: 3000 }
    );
  }

  removeStaff(staff: WarehouseStaff): void {
    if (confirm(`Are you sure you want to remove this staff member?`)) {
      const index = this.warehouseStaff.indexOf(staff);
      if (index > -1) {
        this.warehouseStaff.splice(index, 1);
        this.updateStaffCount();
        this.snackBar.open('Staff member removed successfully', 'Close', { duration: 3000 });
      }
    }
  }

  toggleWarehouseStatus(warehouse: Warehouse): void {
    warehouse.is_active = !warehouse.is_active;
    this.snackBar.open(
      `Warehouse ${warehouse.is_active ? 'activated' : 'deactivated'} successfully`,
      'Close',
      { duration: 3000 }
    );
    this.updateStats();
    this.applyFilter();
  }

  deleteWarehouse(warehouse_id: number): void {
    const warehouse = this.warehouses.find(w => w.warehouse_id === warehouse_id);
    if (!warehouse) {
      return;
    }

    if (confirm(`Are you sure you want to delete warehouse "${warehouse.warehouse_name}"?`)) {
      this.apiService.deletewarehouse(warehouse_id).subscribe({
        next: (res: any) => {
          if (res.status) {
            this.warehouseStaff = this.warehouseStaff.filter(s => s.warehouse_id !== warehouse_id);
            this.warehouses = this.warehouses.filter(w => w.warehouse_id !== warehouse_id);
            this.applyFilter();
            this.updateStats();
            this.updateStaffCount();
            this.snackBar.open("Warehouse deleted successfully", "Close", { duration: 3000 });
          } else {
            this.snackBar.open(res.message, "Close", { duration: 3000 });
          }
        },
        error: () => {
          this.snackBar.open("Error deleting warehouse", "Close", { duration: 3000 });
        }
      });
    }
  }

  saveWarehouse(): void {
    if (this.warehouseForm.invalid) {
      Object.keys(this.warehouseForm.controls).forEach(key => {
        const control = this.warehouseForm.get(key);
        control?.markAsTouched();
      });
      
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    const formData = this.warehouseForm.value;

    if (this.isEditMode) {
      // Update existing warehouse
      // this.apiService.updateWarehouse(formData.warehouse_id, formData).subscribe({
      //   next: (res: any) => {
      //     if (res.status) {
      //       const index = this.warehouses.findIndex(w => w.warehouse_id === formData.warehouse_id);
      //       if (index > -1) {
      //         this.warehouses[index] = { ...formData };
      //         this.applyFilter();
      //         this.updateStats();
      //         this.snackBar.open('Warehouse updated successfully', 'Close', { duration: 3000 });
      //         this.closeModal();
      //       }
      //     } else {
      //       this.snackBar.open(res.message || 'Error updating warehouse', 'Close', { duration: 3000 });
      //     }
      //   },
      //   error: () => {
      //     this.snackBar.open('Error processing request', 'Ok', { duration: 2000 });
      //   }
      // });
    } else {
      const currentUser = this.getCurrentUser();
      const newWarehouse: Warehouse = {
        ...formData,
        warehouse_id: this.warehouses.length + 1,
        created_by: currentUser?.userid || 0,
        created_date: new Date().toISOString(),
        modified_by: currentUser?.userid || 0,
        modified_date: new Date().toISOString()
      };
      
      this.apiService.createWarehouse(newWarehouse).subscribe({
        next: (res: any) => {
          if (res.status) {
            this.warehouses.push(res.data || newWarehouse);
            this.applyFilter();
            this.updateStats();
            this.snackBar.open('Warehouse created successfully', 'Close', { duration: 3000 });
            this.closeModal();
          } else {
            this.snackBar.open(res.message || 'Error creating warehouse', 'Close', { duration: 3000 });
          }
        },
        error: () => {
          this.snackBar.open('Error processing request', 'Ok', { duration: 2000 });
        }
      });
    }
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  closeModal(): void {
    this.showModal = false;
    this.warehouseForm.reset();
    this.cdr.detectChanges();
  }

  onModalBackdropClick(event: MouseEvent): void {
    console.log("Modal backdrop clicked");
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeModal();
    }
  }

  closeStaffModal(): void {
    this.showStaffModal = false;
    this.selectedWarehouse = null;
    this.warehouseStaff = [];
    this.staffForm.reset();
    this.cdr.detectChanges();
  }

  onStaffModalBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeStaffModal();
    }
  }

  refreshData(): void {
    this.loadAllData();
    this.snackBar.open('Data refreshed', 'Close', { duration: 2000 });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.warehouseForm.get(fieldName);
    return field ? (field.invalid && (field.dirty || field.touched)) : false;
  }

  getFieldError(fieldName: string): string {
    const field = this.warehouseForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return 'This field is required';
      }
      if (field.errors['minlength']) {
        return `Minimum ${field.errors['minlength'].requiredLength} characters required`;
      }
      if (field.errors['email']) {
        return 'Please enter a valid email address';
      }
    }
    return '';
  }

  getCurrentLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log('Latitude:', position.coords.latitude);
          console.log('Longitude:', position.coords.longitude);

          this.warehouseForm.patchValue({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error(error);

          switch (error.code) {
            case error.PERMISSION_DENIED:
              this.snackBar.open("Location permission denied", "OK", { duration: 2000 });
              break;
            case error.POSITION_UNAVAILABLE:
              this.snackBar.open("Location unavailable", "OK", { duration: 2000 });
              break;
            case error.TIMEOUT:
              this.snackBar.open("Location request timed out", "OK", { duration: 2000 });
              break;
            default:
              this.snackBar.open("Unable to get location", "OK", { duration: 2000 });
          }
        }
      );
    } else {
      this.snackBar.open("Geolocation is not supported by this browser", "OK", { duration: 2000 });
    }
  }

  validatePincode(): void {
    const pincode = this.warehouseForm.get('pincode')?.value;

    if (!pincode || pincode.length !== 6) {
      this.snackBar.open("Please enter a valid 6-digit PIN code", "OK", { duration: 2000 });
      return;
    }

    this.apiService.validatePincode(pincode).subscribe({
      next: (res: any) => {
        if (res[0].Status === "Success") {
          this.apiService.checkingexistPincode(pincode).subscribe({
            next: (res: any) => {
              if (!res.status) {
                this.snackBar.open("PIN Code Already Exists", "Ok", { duration: 2000 });
              } else {
                this.snackBar.open("Valid PIN Code", "OK", { duration: 2000 });
              }
            },
            error: () => {
              this.snackBar.open("Error Processing Request", "Ok", { duration: 2000 });
            }
          });
        } else {
          this.snackBar.open("Invalid PIN Code", "OK", { duration: 2000 });
        }
      },
      error: () => {
        this.snackBar.open("Unable to validate PIN Code", "OK", { duration: 2000 });
      }
    });
  }
}