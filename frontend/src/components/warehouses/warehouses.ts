import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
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
import { RolesServices } from '../../services/roles/roles';
import {GetActiveRoles, Role} from '../../interfaces/roles/roles'
import { GetLoginFromTokenService } from '../../services/auth.service';
import { StoreService } from '../../services/stores/store_service';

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
  availableUsersList: User[] = []; // ✅ Separate list for available users
  warehouseStaff: WarehouseStaff[] = [];
  warehousetypes: WarehouseTypes[] = [];
  activeRoles: GetActiveRoles[] = [];
  // ✅ Store Management Properties
  showStore = signal(false);
  isStoreEditMode: boolean = false;
  isSaving: boolean = false;
  storeActiveTab: string = 'basic';
  storeForm!: FormGroup;
  storeTypes: string[] = [
    'Retail Store',
    'Wholesale Store',
    'Distribution Center',
    'Pickup Point',
    'Outlet',
    'Franchise Store'
  ];

  activeStaff = signal(0)
  inactiveStaff = signal(0)
  totalProducts: number = 2540;
  totalCategories: number = 18;
  totalStores: number = 12;
  totalDispatched: number = 98;
  warehouseCapacity: number = 78;
  storesList: any[] = [];

  // UI State
  showModal: boolean = false;
  showStaffModal: boolean = false;
  isEditMode: boolean = false;
  activeTab: string = 'basic';
  searchTerm: string = '';
  filterType: string = '';
  filterStatus: string = '';
  role_id = signal(0);

  // Form Groups
  warehouseForm!: FormGroup;
  staffForm!: FormGroup;
  
  selectedWarehouse: Warehouse | null = null;
  
  // Stats
  activeWarehouses: number = 0;
  totalCapacity: number = 0;
  totalStaff = signal(0)

  // Loading state
  isLoading: boolean = false;
  isLoadingUsers: boolean = false;
  isLoadingRoles: boolean = false;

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
    16: 'Employee',
    17: 'Security'
  };

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private fb: FormBuilder,
    private apiService: WarehouseService,
    private roleService: RolesServices,
    private cdr: ChangeDetectorRef,
    private authService: GetLoginFromTokenService,
    private storeService: StoreService
  ) {
    this.initForms();
  }

  ngOnInit(): void {
    this.loadAllData();
  }

  public getCurrentUser(): any {
    return this.authService.currentUser();
  }
  

  loadAllData(): void {
    this.isLoading = true;
    this.loadWarehouses();
    this.loadManagers();
    this.loadWarehouseStaff();
    this.loadWarehouseRoles();
    this.initStoreForm(); // Initialize store form
    this.loadallstores()
    
    if (this.getCurrentUser()?.role_id === 5) {
      this.statscardmanagerrole();
    }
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

  // ✅ Initialize Store Form
  initStoreForm(): void {
    this.storeForm = this.fb.group({
      store_id: [null],
      store_code: ['', [Validators.required]],
      store_name: ['', [Validators.required, Validators.minLength(2)]],
      warehouse_id: ['', [Validators.required]],
      store_manager_id: ['', [Validators.required]],
      store_type: ['', [Validators.required]],
      description: [''],
      contact_person: [''],
      contact_number: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      email: ['', [Validators.email]],
      address_line1: ['', [Validators.required]],
      address_line2: [''],
      city: ['', [Validators.required]],
      state: ['', [Validators.required]],
      country: ['India'],
      pincode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      opening_date: ['', [Validators.required]],
      operating_hours: [''],
      capacity: [0, [Validators.min(0)]],
      is_active: [true],
      is_deleted: [false],
      created_by: [null],
      created_date: [null],
      modified_by: [null],
      modified_date: [null]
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

    const currentUser = this.getCurrentUser();
    this.apiService.getWarehouseDetails(currentUser.userid).subscribe({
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
    this.warehouseStaff = [];
  }

  /**
   * ✅ Load available users for the selected warehouse
   */
  loadAvailableUsers(warehouseId: number): void {
    this.isLoadingUsers = true;
    const currentUser = this.getCurrentUser();
    this.apiService.getparentusernotassignedwh(currentUser.userid).subscribe({
      next: (res: any) => {
        this.isLoadingUsers = false;
        
        if (res.status && res.data) {
          // ✅ Map API response to User interface
          this.availableUsersList = res.data.map((item: any) => ({
            user_id: item.userid,
            employee_code: item.employee_code || '',
            username: item.username || '',
            firstname: item.firstname || '',
            lastname: item.lastname || '',
            mobilenumber: item.mobilenumber || '',
            role_id: item.role_id || 0,
            role: this.getRoleName(item.role_id || 0),
            is_active: true,
            email: item.username || '',
            warehouse_id: item.warehouse_id || null
          }));
          
          console.log("Available users loaded:", this.availableUsersList);
          this.cdr.detectChanges();
        } else {
          this.availableUsersList = [];
          this.snackBar.open(res.message || "No users available", "Ok", { duration: 2000 });
        }
      },
      error: (error) => {
        this.isLoadingUsers = false;
        console.error("Error loading users:", error);
        this.availableUsersList = [];
        this.snackBar.open("Error loading available users", "Ok", { duration: 2000 });
        this.cdr.detectChanges();
      }
    });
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
    this.totalStaff.set(this.warehouseStaff.filter(s => s.is_active === true).length);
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

  getStaffDisplayName(staff: WarehouseStaff): string {
    if (staff.user_details) {
      const firstName = staff.user_details.firstname || '';
      const lastName = staff.user_details.lastname || '';
      if (firstName || lastName) {
        return `${firstName} ${lastName}`.trim();
      }
      return staff.user_details.username || 'Unknown User';
    }
    
    const user = this.allUsers.find(u => u.user_id === staff.user_id);
    if (user) {
      return `${user.firstname} ${user.lastname}`.trim() || user.username || 'Unknown User';
    }
    
    return 'Unknown User';
  }

  getStaffRoleDisplay(staff: WarehouseStaff): string {
    if (staff.user_details?.role_id) {
      return this.getRoleName(staff.user_details.role_id);
    }
    
    if (staff.role_id) {
      if (typeof staff.role_id === 'number') {
        return this.getRoleName(staff.role_id);
      }
      return staff.role_id;
    }
    
    return 'Staff';
  }

  getRoleName(roleId: number): string {
    return this.roleMap[roleId] || 'Staff';
  }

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

  /**
   * ✅ Get available users for dropdown - FIXED
   */
  get availableUsers(): User[] {
    return this.availableUsersList;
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

  manageStaff(warehouse: Warehouse): void {
    console.log("Manage Staff button clicked:", warehouse);

    // ✅ Load available users for this warehouse
    this.loadAvailableUsers(warehouse.warehouse_id!);

    this.apiService.getstafftowarehouse(warehouse.warehouse_id!).subscribe({
      next: (res: any) => {
        console.log("API Response for staff:", res);
        
        if (res.status) {
          this.selectedWarehouse = warehouse;
          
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
  const currentUser = this.getCurrentUser();
  const warehouseId = this.selectedWarehouse!.warehouse_id!;
  
  const payload = {
    warehouse_id: warehouseId,
    userid: staffData.user_id,
    role_id: staffData.role_id,
    created_by: currentUser?.userid || 0,
    created_date: new Date().toISOString(),
    modified_by: currentUser?.userid || 0,
    modified_date: new Date().toISOString(),
    is_active: staffData.is_active,
    assigned_date: staffData.assigned_date || new Date().toISOString().split('T')[0]
  };

  console.log("add staff to warehouses is calling..", payload);

  this.apiService.addStaffToWarehouse(payload).subscribe({
    next: (res: any) => {
      if (res.status) {
        // ✅ Use the response data if available, otherwise create from payload
        const responseData = res.data || {};
        
        const newStaff: WarehouseStaff = {
          warehouse_user_id: responseData.warehouse_user_id || Date.now(),
          warehouse_id: warehouseId,
          user_id: responseData.userid || staffData.user_id,
          role_id: responseData.role_id || staffData.role_id,
          assigned_date: responseData.assigned_date || staffData.assigned_date || new Date().toISOString().split('T')[0],
          is_active: responseData.is_active !== undefined ? responseData.is_active : staffData.is_active,
          user_details: {
            userid: responseData.userid || staffData.user_id,
            employee_code: responseData.employee_code || '',
            username: responseData.username || '',
            firstname: responseData.firstname || '',
            lastname: responseData.lastname || '',
            mobilenumber: responseData.mobilenumber || '',
            role_id: responseData.role_id || staffData.role_id
          }
        };
        
        // ✅ Find user details from availableUsersList to get full info
        const userDetails = this.availableUsersList.find(u => u.user_id === staffData.user_id);
        if (userDetails) {
          newStaff.user_details = {
            userid: userDetails.user_id,
            employee_code: userDetails.employee_code || '',
            username: userDetails.username || '',
            firstname: userDetails.firstname || '',
            lastname: userDetails.lastname || '',
            mobilenumber: userDetails.mobilenumber || '',
            role_id: userDetails.role_id || 0
          };
        }
        
        this.warehouseStaff.push(newStaff);
        this.updateStaffCount();
        
        this.snackBar.open('Staff member added successfully', 'Close', { duration: 3000 });
        
        // ✅ Refresh available users list
        this.loadAvailableUsers(warehouseId);
        
        // ✅ Reset form
        this.staffForm.reset({
          is_active: true,
          assigned_date: new Date().toISOString().split('T')[0]
        });
        
        // ✅ Refresh staff list from API
        this.refreshStaffList();
        
        this.cdr.detectChanges();
        
      } else {
        this.snackBar.open(res.message || 'Failed to add staff', 'Close', { duration: 3000 });
      }
    },
    error: (error) => {
      console.error('Error adding staff:', error);
      this.snackBar.open('Error adding staff member', 'Close', { duration: 3000 });
    }
  });
}

/**
 * ✅ Refresh staff list from API
 */
refreshStaffList(): void {
  if (!this.selectedWarehouse) return;
  
  this.apiService.getstafftowarehouse(this.selectedWarehouse.warehouse_id!).subscribe({
    next: (res: any) => {
      if (res.status && res.data) {
        this.warehouseStaff = res.data.map((item: any) => ({
          warehouse_user_id: item.warehouse_user_id || null,
          warehouse_id: this.selectedWarehouse!.warehouse_id!,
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
        this.updateStaffCount();
        this.cdr.detectChanges();
      }
    },
    error: (error) => {
      console.error('Error refreshing staff list:', error);
    }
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
      // Update existing warehouse (uncomment when API ready)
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
    this.availableUsersList = []; // ✅ Clear available users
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

  loadWarehouseRoles(): void {
    this.isLoadingRoles = true;
    
    this.roleService.getActiveRoles().subscribe({
      next: (res: any) => {
        this.isLoadingRoles = false;
        
        if (res.status && res.data) {
          // ✅ Map API response to Role interface
          this.activeRoles = res.data.map((item: any) => ({
            role_id: item.role_id,
            role_name: item.role_name || this.getRoleName(item.role_id)
          }));
          
          // ✅ Also update the roleMap for display
          this.activeRoles.forEach((role: GetActiveRoles) => {
            this.roleMap[role.role_id] = role.role_name;
          });
          
          console.log("Warehouse roles loaded:", this.activeRoles);
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || "Failed to load roles", "Ok", { duration: 2000 });
        }
      },
      error: (error) => {
        this.isLoadingRoles = false;
        console.error("Error loading roles:", error);
        this.snackBar.open("Error loading roles", "Ok", { duration: 2000 });
        this.cdr.detectChanges();
      }
    });
  }

  statscardmanagerrole() {
  const currentUser = this.getCurrentUser();

  this.apiService.getStaffCount(currentUser.warehouse_id).subscribe({
    next: (res: any) => {
      if (res.status && res.data.length > 0) {

        const data = res.data[0];

        this.totalStaff.set(data.total_staff || 0);
        this.activeStaff.set(data.active_staff || 0);
        this.inactiveStaff.set(data.inactive_staff || 0);

        console.log(data);

      } else {
        this.snackBar.open(
          res.message || "Failed to load staff stats",
          "Ok",
          { duration: 2000 }
        );
      }
    },
    error: () => {
      this.snackBar.open(
        "Error loading staff stats",
        "Ok",
        { duration: 2000 }
      );
    }
  });
  }

  // ✅ Generate Store Code
  generateStoreCode(): string {
    const prefix = 'ST';
    const timestamp = Date.now().toString().slice(-4);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
  }

  // ✅ Open Create Store Modal
  openCreateStore(): void {
    this.isStoreEditMode = false;
    this.storeActiveTab = 'basic';
    
    // If user is warehouse manager, auto-select their warehouse
    const currentUser = this.getCurrentUser();
    let defaultWarehouseId = null;
    
    if (currentUser?.role_id === 5 && this.warehouses.length > 0) {
      defaultWarehouseId = this.warehouses[0]?.warehouse_id;
    }

    this.storeForm.reset({
      country: 'India',
      is_active: true,
      is_deleted: false,
      store_code: this.generateStoreCode(),
      capacity: 0,
      warehouse_id: defaultWarehouseId,
      opening_date: new Date().toISOString().split('T')[0]
    });
    
    this.showStore.set(true);
  }

  // ✅ Edit Store
  editStore(store: any): void {
    this.isStoreEditMode = true;
    this.storeActiveTab = 'basic';
    this.storeForm.patchValue(store);
    this.showStore.set(true);
  }

  // ✅ View Store
  viewStore(store: any): void {
    this.snackBar.open(`Viewing store: ${store.store_name}`, 'Close', { duration: 3000 });
  }

  // ✅ Save Store
  saveStore(): void {
    
    if (this.storeForm.invalid) {
      Object.keys(this.storeForm.controls).forEach(key => {
        const control = this.storeForm.get(key);
        control?.markAsTouched();
      });
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.isSaving = true;
    const formData = this.storeForm.value;
    const currentUser = this.getCurrentUser();

    // For warehouse manager, auto-set warehouse_id
    if (currentUser?.role_id === 5 && this.warehouses.length > 0) {
      formData.warehouse_id = this.warehouses[0]?.warehouse_id;
    }

    const payload = {
      ...formData,
      created_by: currentUser?.userid || 0,
      created_date: new Date().toISOString(),
      modified_by: currentUser?.userid || 0,
      modified_date: new Date().toISOString(),
      is_deleted: false
    };

    if (this.isStoreEditMode) {
      // Update existing store
      // this.apiService.updateStore(payload.store_id, payload).subscribe({
      //   next: (res: any) => {
      //     this.isSaving = false;
      //     if (res.status) {
      //       this.snackBar.open('Store updated successfully', 'Close', { duration: 3000 });
      //       this.closeStoreModal();
      //       // Update total stores count
      //       this.totalStores = this.totalStores;
      //     } else {
      //       this.snackBar.open(res.message || 'Failed to update store', 'Close', { duration: 3000 });
      //     }
      //   },
      //   error: (error) => {
      //     this.isSaving = false;
      //     console.error('Error updating store:', error);
      //     this.snackBar.open('Error updating store. Please try again.', 'Close', { duration: 3000 });
      //   }
      // });
    } else {
      // Create new store
      this.storeService.createStore(payload).subscribe({
        next: (res: any) => {
          this.isSaving = false;
          if (res.status) {
            this.snackBar.open('Store created successfully', 'Close', { duration: 3000 });
            this.closeStoreModal();
            // Update total stores count
            this.totalStores++;
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to create store', 'Close', { duration: 3000 });
          }
        },
        error: () => {
          this.isSaving = false;
          this.snackBar.open('Error creating store. Please try again.', 'Close', { duration: 3000 });
        }
      });
    }
  }

  // ✅ Close Store Modal
  closeStoreModal(): void {
    this.showStore.set(false);
    this.isSaving = false;
    this.isStoreEditMode = false;
    this.storeForm.reset();
    this.cdr.detectChanges();
  }

  // ✅ Store Modal Backdrop Click
  onStoreModalBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeStoreModal();
    }
  }

  // ✅ Set Store Active Tab
  setStoreActiveTab(tab: string): void {
    this.storeActiveTab = tab;
  }

  // ✅ Store Form Validation Helpers
  isStoreFieldInvalid(fieldName: string): boolean {
    const field = this.storeForm.get(fieldName);
    return field ? (field.invalid && (field.dirty || field.touched)) : false;
  }

  getStoreFieldError(fieldName: string): string {
    const field = this.storeForm.get(fieldName);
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
      if (field.errors['pattern']) {
        if (fieldName === 'contact_number') {
          return 'Please enter a valid 10-digit mobile number';
        }
        if (fieldName === 'pincode') {
          return 'Please enter a valid 6-digit pincode';
        }
      }
    }
    return '';
  }
  openInventory(): void {
    this.snackBar.open('Opening Inventory Management...', 'Close', { duration: 3000 });
    // this.router.navigate(['/inventory']);
  }

  openReports(): void {
    this.snackBar.open('Opening Reports...', 'Close', { duration: 3000 });
    // this.router.navigate(['/reports']);
  }

  openDispatch(): void {
    this.snackBar.open('Opening Dispatch Management...', 'Close', { duration: 3000 });
    // this.router.navigate(['/dispatch']);
  }

  openReceive(): void {
    this.snackBar.open('Opening Receive Goods...', 'Close', { duration: 3000 });
    // this.router.navigate(['/receive']);
  }
  openAddStaff(): void {
    if (this.warehouses.length > 0) {
      this.manageStaff(this.warehouses[0]);
    } else {
      this.snackBar.open('No warehouse assigned to you', 'Close', { duration: 3000 });
    }
  }
  openAddProduct(): void {
    this.snackBar.open('Opening Add Product form...', 'Close', { duration: 2000 });
    this.router.navigate(['/products']);
  }

  openAddCategory(): void {
    this.snackBar.open('Opening Add Category form...', 'Close', { duration: 2000 });
    this.router.navigate(['/categories']);
  }
  deleteStore(store: any){

  }

  loadallstores(){
    this.storeService.getStoreDetails().subscribe({
      next: (res: any) => {
        if (res.status) {
          this.storesList = res.data;
          this.totalStores = this.storesList.length;
          console.log("Stores loaded:", this.storesList);
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load stores', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        console.error('Error loading stores:', error);
        this.snackBar.open('Error loading stores. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }
}

