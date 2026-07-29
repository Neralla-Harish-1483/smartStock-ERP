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
  warehousetypes:  WarehouseTypes[] = [];
  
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

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private fb: FormBuilder,
    private apiService: WarehouseService,
    private cdr: ChangeDetectorRef  // ✅ Added ChangeDetectorRef
  ) {
    this.initForms();
  }

  ngOnInit(): void {
    this.loadAllData();
  }

  loadAllData(): void {
    this.isLoading = true;
    this.loadWarehouses();
    this.loadManagers();
    this.loadUsers();
    this.loadWarehouseStaff();
  }

  initForms(): void {
    // Warehouse Form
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

    // Staff Form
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
          console.log("Warehouses data:", this.warehouses);
          
          // ✅ Apply filter to display data
          this.applyFilter();
          
          // Update stats
          this.updateStats();
          
          // ✅ Force change detection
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
    // TODO: Replace with actual API call
    this.managers = [
      { user_id: 2, firstname: 'Ramesh', lastname: 'Kumar', email: 'ramesh.kumar@smartstock.com', role: 'Manager' },
      { user_id: 3, firstname: 'Priya', lastname: 'Sharma', email: 'priya.sharma@smartstock.com', role: 'Manager' },
      { user_id: 4, firstname: 'Amit', lastname: 'Patel', email: 'amit.patel@smartstock.com', role: 'Manager' }
    ];
  }

  loadUsers(): void {
    // TODO: Replace with actual API call
    this.allUsers = [
      { user_id: 1, firstname: 'Admin', lastname: 'User', email: 'admin@smartstock.com', role: 'Admin', is_active: true },
      { user_id: 2, firstname: 'Ramesh', lastname: 'Kumar', email: 'ramesh.kumar@smartstock.com', role: 'Manager', is_active: true },
      { user_id: 3, firstname: 'Priya', lastname: 'Sharma', email: 'priya.sharma@smartstock.com', role: 'Manager', is_active: true },
      { user_id: 4, firstname: 'Amit', lastname: 'Patel', email: 'amit.patel@smartstock.com', role: 'Manager', is_active: true },
      { user_id: 5, firstname: 'Suresh', lastname: 'Reddy', email: 'suresh.reddy@smartstock.com', role: 'Staff', is_active: true },
      { user_id: 6, firstname: 'Deepak', lastname: 'Singh', email: 'deepak.singh@smartstock.com', role: 'Staff', is_active: true },
      { user_id: 7, firstname: 'Sunita', lastname: 'Verma', email: 'sunita.verma@smartstock.com', role: 'Staff', is_active: true }
    ];
  }

  loadWarehouseStaff(): void {
    // TODO: Replace with actual API call
    this.warehouseStaff = [
      { warehouse_user_id: 1, warehouse_id: 1, user_id: 2, role_id: 'Manager', assigned_date: '2024-01-01', is_active: true },
      { warehouse_user_id: 2, warehouse_id: 1, user_id: 5, role_id: 'Staff', assigned_date: '2024-01-15', is_active: true },
      { warehouse_user_id: 3, warehouse_id: 1, user_id: 6, role_id: 'Staff', assigned_date: '2024-02-01', is_active: true },
      { warehouse_user_id: 4, warehouse_id: 2, user_id: 3, role_id: 'Manager', assigned_date: '2024-02-15', is_active: true },
      { warehouse_user_id: 5, warehouse_id: 2, user_id: 7, role_id: 'Staff', assigned_date: '2024-03-01', is_active: true }
    ];
    this.updateStaffCount();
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
    const manager = this.managers.find(m => m.user_id === managerId);
    return manager ? `${manager.firstname} ${manager.lastname}` : 'Not Assigned';
  }

  getStaffCount(warehouseId?: number): number {
    if (!warehouseId) return 0;
    return this.warehouseStaff.filter(s => s.warehouse_id === warehouseId && s.is_active === true).length;
  }

  getStaffName(userId: number): string {
    if (!userId) return 'Unknown User';
    const user = this.allUsers.find(u => u.user_id === userId);
    return user ? `${user.firstname} ${user.lastname}` : 'Unknown User';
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
      console.log("No warehouses to filter");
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
    console.log('Filtered warehouses data:', this.filteredWarehouses);
    
    // ✅ Force change detection after filtering
    this.cdr.detectChanges();
  }

  onSearch(): void {
    this.applyFilter();
  }

  openCreateWarehouse(): void {

    this.apiService.generatedWarehouseCode().subscribe({
      next:(res:any)=>{
        if(res.status){
          this.warehouseForm.patchValue({
          warehouse_code: res.uniquecode
        });
        }
        else{
          this.snackBar.open("Unique Code is not Generated","Ok",{duration:2000})
        }
      },
      error:()=>{
        this.snackBar.open("Error Processing Request","Ok",{duration:2000})
      }
    })

    this.apiService.warehouseTypes().subscribe({
      next: (res: any) => {
        if (res.status) {
          this.warehousetypes = res.data;
        } else {
          this.snackBar.open("Failed to load warehouse types", "Ok", {
            duration: 2000
          });
        }
      },
      error: () => {
        this.snackBar.open("Error Processing Request", "Ok", {
          duration: 2000
        });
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

  manageStaff(warehouse: Warehouse): void {
    this.selectedWarehouse = warehouse;
    this.warehouseStaff = this.warehouseStaff.filter(s => s.warehouse_id === warehouse.warehouse_id);
    this.staffForm.reset({
      is_active: true,
      assigned_date: new Date().toISOString().split('T')[0]
    });
    this.showStaffModal = true;
  }

  addStaffToWarehouse(): void {
    if (this.staffForm.invalid) {
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    const staffData = this.staffForm.value;
    const newStaffMember: WarehouseStaff = {
      warehouse_id: this.selectedWarehouse!.warehouse_id!,
      user_id: staffData.user_id,
      role_id: staffData.role_id,
      assigned_date: staffData.assigned_date || new Date().toISOString().split('T')[0],
      is_active: staffData.is_active
    };

    this.warehouseStaff.push(newStaffMember);
    this.updateStaffCount();
    
    this.snackBar.open('Staff member added successfully', 'Close', { duration: 3000 });
    this.staffForm.reset({
      is_active: true,
      assigned_date: new Date().toISOString().split('T')[0]
    });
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
    this.applyFilter(); // ✅ Refresh the list
  }

  deleteWarehouse(warehouse_id: number): void {

  const warehouse = this.warehouses.find(
    w => w.warehouse_id === warehouse_id
  );

  if (!warehouse) {
    return;
  }

  if (confirm(`Are you sure you want to delete warehouse "${warehouse.warehouse_name}"?`)) {

    // Call backend API here
    this.apiService.deletewarehouse(warehouse_id).subscribe({
      next: (res: any) => {

        if (res.status) {

          this.warehouseStaff = this.warehouseStaff.filter(
            s => s.warehouse_id !== warehouse_id
          );

          this.warehouses = this.warehouses.filter(
            w => w.warehouse_id !== warehouse_id
          );

          this.applyFilter();
          this.updateStats();
          this.updateStaffCount();

          this.snackBar.open(
            "Warehouse deleted successfully",
            "Close",
            { duration: 3000 }
          );

        } else {

          this.snackBar.open(
            res.message,
            "Close",
            { duration: 3000 }
          );

        }
      },
      error: () => {
        this.snackBar.open(
          "Error deleting warehouse",
          "Close",
          { duration: 3000 }
        );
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
      // Create new warehouse
      const newWarehouse: Warehouse = {
        ...formData,
        warehouse_id: this.warehouses.length + 1,
        created_by: 1,
        created_date: new Date().toISOString(),
        modified_by: 1,
        modified_date: new Date().toISOString()
      };
      
      this.apiService.createWarehouse(newWarehouse).subscribe({
        next: (res: any) => {
          if (res.status) {
            // Add the new warehouse to the list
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

  // Helper methods for validation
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
    this.snackBar.open("Geolocation is not supported by this browser", "OK", {
      duration: 2000
    });
  }
}

validatePincode(): void {

  const pincode = this.warehouseForm.get('pincode')?.value;

  if (!pincode || pincode.length !== 6) {
    this.snackBar.open("Please enter a valid 6-digit PIN code", "OK", {
      duration: 2000
    });
    return;
  }

  this.apiService.validatePincode(pincode).subscribe({
    next: (res: any) => {

      if (res[0].Status === "Success") {

        this.apiService.checkingexistPincode(pincode).subscribe({
          next:(res:any)=>{
            if(!res.status){
              this.snackBar.open("PIN Code Already Exists","Ok",{duration:2000})
            }
            else{
              this.snackBar.open("Valid PIN Code", "OK", {
                duration: 2000
              });
            }
          },
          error:()=>{
            this.snackBar.open("Error Processing Request","Ok",{duration:2000})
          }
        })

      } else {

        this.snackBar.open("Invalid PIN Code", "OK", {
          duration: 2000
        });

      }

    },
    error: () => {
      this.snackBar.open("Unable to validate PIN Code", "OK", {
        duration: 2000
      });
    }
  });

}
}