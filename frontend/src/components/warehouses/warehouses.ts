// warehouses.component.ts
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
import { RolesServices } from '../../services/roles/roles';
import { GetActiveRoles } from '../../interfaces/roles/roles';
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
  availableUsersList: User[] = [];
  warehouseStaff: WarehouseStaff[] = [];
  warehousetypes: WarehouseTypes[] = [];
  activeRoles: GetActiveRoles[] = [];

  // Store Management Properties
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

  // Store Request Properties
  showStoreRequest = signal(false);
  showStoreRequestView = signal(false);
  storeRequestTab: string = 'basic';
  storeRequestForm!: FormGroup;
  isSubmittingRequest: boolean = false;
  storeRequestDocuments: any = {};
  storeRequests: any[] = [];
  filteredStoreRequests: any[] = [];
  selectedStoreRequest: any = null;
  selectedRequestTab: string = 'all';
  isEditingRequest: boolean = false;
  editingRequestData: any = null;

  // Supplier Management Properties
  suppliersList: any[] = [];
  supplierRequests: any[] = [];
  filteredRequests: any[] = [];
  showSupplierRequestModal = signal(false);
  showSupplierRequestViewModal = signal(false);
  supplierRequestTab: string = 'basic';
  supplierRequestForm!: FormGroup;
  isSubmittingSupplierRequest: boolean = false;
  isEditingSupplierRequest: boolean = false;
  editingSupplierRequestData: any = null;
  selectedSupplierRequest: any = null;
  supplierRequestDocuments: any = {};
  activeEntityTab: string = 'stores'; // 'stores' or 'suppliers'

  // Store View Properties
  showStoreViewModal = signal(false);
  selectedStore: any = null;

  // Supplier View Properties
  showSupplierViewModal = signal(false);
  selectedSupplier: any = null;

  // Stats
  activeStaff = signal(0);
  inactiveStaff = signal(0);
  totalProducts: number = 2540;
  totalCategories: number = 18;
  totalStores: number = 12;
  totalDispatched: number = 98;
  warehouseCapacity: number = 78;
  storesList: any[] = [];
  pendingRequests = signal(0);
  approvedRequests: number = 0;
  rejectedRequests: number = 0;
  needMoreInfoRequests: number = 0;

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
  totalStaff = signal(0);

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

  // Status mapping for requests
  private statusMap: { [key: number]: string } = {
    1: 'Draft',
    2: 'Submitted',
    3: 'Under Review',
    4: 'Need More Information',
    5: 'Approved',
    6: 'In Progress',
    7: 'Completed',
    8: 'Rejected',
    9: 'Cancelled'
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
    this.initStoreRequestForm();
    this.initSupplierRequestForm();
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
    this.initStoreForm();
    this.initStoreRequestForm();
    this.initSupplierRequestForm();
    this.loadallstores();
    this.loadStoreRequests();
    this.loadSuppliers();
    this.loadSupplierRequests();
    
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

  initStoreRequestForm(): void {
    this.storeRequestForm = this.fb.group({
      store_name: ['', [Validators.required, Validators.minLength(2)]],
      store_type: ['', [Validators.required]],
      business_justification: ['', [Validators.required, Validators.minLength(10)]],
      address_line1: ['', [Validators.required]],
      address_line2: [''],
      city: ['', [Validators.required]],
      state: ['', [Validators.required]],
      country: ['India'],
      pincode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      latitude: [0],
      longitude: [0],
      contact_person: ['', [Validators.required]],
      contact_number: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      email: ['', [Validators.email]],
      store_manager_id: [null],
      expected_opening_date: ['', [Validators.required]],
      operating_hours: [''],
      capacity: [0],
      remarks: [''],
      agreeTerms: [false, [Validators.requiredTrue]]
    });
  }

  initSupplierRequestForm(): void {
  this.supplierRequestForm = this.fb.group({
    // Basic Information
    supplier_name: ['', [Validators.required, Validators.minLength(2)]],
    supplier_type: ['', [Validators.required]],
    business_name: [''],
    description: [''],
    
    // Contact Information
    contact_person: ['', [Validators.required]],
    contact_number: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
    alternate_contact_number: [''],
    email: ['', [Validators.required, Validators.email]],
    website: [''],
    
    // Address
    address_line1: ['', [Validators.required]],
    address_line2: [''],
    area: [''],
    landmark: [''],
    city: ['', [Validators.required]],
    district: [''],
    state: ['', [Validators.required]],
    country: ['India'],
    pincode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
    
    // Tax / Legal
    gst_number: [''],
    pan_number: [''],
    tax_registration_type: [''],
    
    // Banking
    bank_name: [''],
    account_number: [''],
    ifsc_code: [''],
    account_holder_name: [''],
    branch_name: [''],
    
    // Business / Payment
    payment_terms: [''],
    credit_limit: [''],
    credit_days: [0],
    currency: ['INR'],
    
    // Supplier Performance
    lead_time: [0],
    minimum_order_value: [0],
    minimum_order_quantity: [0],
    
    // Justification
    expected_products: ['', [Validators.required]],
    estimated_monthly_spend: [0],
    business_justification: ['', [Validators.required, Validators.minLength(10)]],
    remarks: [''],
    
    // Agreement - IMPORTANT: This must be requiredTrue
    agreeTerms: [false, [Validators.requiredTrue]]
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

  loadAvailableUsers(warehouseId: number): void {
    this.isLoadingUsers = true;
    const currentUser = this.getCurrentUser();
    this.apiService.getparentusernotassignedwh(currentUser.userid).subscribe({
      next: (res: any) => {
        this.isLoadingUsers = false;
        
        if (res.status && res.data) {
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

  getManagerName(managerId: number | null | undefined): string {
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
            is_active: item.isactive,
            user_details: {
              userid: item.userid,
              employee_code: item.employee_code || '',
              username: item.username || '',
              firstname: item.firstname || '',
              lastname: item.lastname || '',
              mobilenumber: item.mobilenumber || '',
              role_id: item.role_id || 0,
              is_active : item.isactive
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
          
          this.loadAvailableUsers(warehouseId);
          
          this.staffForm.reset({
            is_active: true,
            assigned_date: new Date().toISOString().split('T')[0]
          });
          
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
    console.log("toggle staff status is calling: ", staff);
    staff.is_active = !staff.is_active;
    const payload = {
      "user_id" : staff.user_id,
      "is_active" : staff.is_active,
      "modified_by" : this.getCurrentUser()?.userid,
      "modified_date" : new Date().toISOString()
    };
    this.apiService.toggleStaffS(payload).subscribe({
      next: (res: any) => {
        if (res.status) {
          this.updateStaffCount();
          this.snackBar.open(
            `Staff ${staff.is_active ? 'activated' : 'deactivated'} successfully`,
            'Close',
            { duration: 3000 }
          );
          if (this.getCurrentUser()?.role_id === 5) {
            this.statscardmanagerrole();
          }
        }
      },
      error: () => {
        this.snackBar.open("Error Processing Request","Ok",{duration:200});
      }
    });
  }

  removeStaff(staff: WarehouseStaff): void {
    if (confirm(`Are you sure you want to remove this staff member?`)) {
      const payload = {
        "user_id": staff.user_id,
        "modified_by": this.getCurrentUser()?.userid,
        "modified_date": new Date().toISOString()
      };
      
      this.apiService.deleteStaff(payload).subscribe({
        next: (res: any) => {
          if (res.status) {
            const index = this.warehouseStaff.findIndex(s => s.user_id === staff.user_id);
            if (index > -1) {
              this.warehouseStaff.splice(index, 1);
            }
            
            this.updateStaffCount();
            
            if (this.getCurrentUser()?.role_id === 5) {
              this.statscardmanagerrole();
            }
            
            this.refreshStaffList();
            
            this.snackBar.open('Staff member removed successfully', 'Close', { duration: 3000 });
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to remove staff', 'Close', { duration: 3000 });
          }
        },
        error: (error) => {
          console.error('Error removing staff:', error);
          this.snackBar.open('Error removing staff member. Please try again.', 'Close', { duration: 3000 });
        }
      });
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
    this.availableUsersList = [];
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
          this.activeRoles = res.data.map((item: any) => ({
            role_id: item.role_id,
            role_name: item.role_name || this.getRoleName(item.role_id)
          }));
          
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

  // ============================================
  // STORE REQUESTS METHODS
  // ============================================

  loadStoreRequests(): void {
    const currentUser = this.getCurrentUser();
    this.storeService.storerequest(currentUser.userid).subscribe({
      next: (res: any) => {
        if (res.status) {
          this.storeRequests = (res.data || []).map((item: any) => ({
            ...item,
            status: this.statusMap[item.request_status] || 'Submitted',
            business_justification: item.justification || item.business_justification || '',
            request_type: 'store'
          }));
          this.updateRequestStats();
          this.filterRequests(this.selectedRequestTab);
          console.log("Store requests loaded:", this.storeRequests);
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load store requests', 'Close', { duration: 3000 });
        }
      },
      error: () => {
        this.snackBar.open('Error loading store requests. Please try again.', 'Close', { duration: 3000 });
      }
    });
  }

  updateRequestStats(): void {
    this.pendingRequests.set(this.storeRequests.filter(r => 
      r.request_status === 2 || r.status === 'Submitted' || r.status === 'Under Review'
    ).length);
    this.approvedRequests = this.storeRequests.filter(r => 
      r.request_status === 5 || r.status === 'Approved'
    ).length;
    this.rejectedRequests = this.storeRequests.filter(r => 
      r.request_status === 8 || r.status === 'Rejected'
    ).length;
    this.needMoreInfoRequests = this.storeRequests.filter(r => 
      r.request_status === 4 || r.status === 'Need More Information'
    ).length;
  }

  filterRequests(tab: string): void {
    this.selectedRequestTab = tab;
    
    switch(tab) {
      case 'all':
        this.filteredRequests = this.allRequests();
        break;
      case 'store':
        this.filteredRequests = [...this.storeRequests];
        break;
      case 'supplier':
        this.filteredRequests = [...this.supplierRequests];
        break;
      case 'pending':
        this.filteredRequests = this.allRequests().filter(r => 
          r.request_status === 2 || r.status === 'Submitted' || r.status === 'Under Review'
        );
        break;
      case 'approved':
        this.filteredRequests = this.allRequests().filter(r => 
          r.request_status === 5 || r.status === 'Approved'
        );
        break;
      case 'rejected':
        this.filteredRequests = this.allRequests().filter(r => 
          r.request_status === 8 || r.status === 'Rejected'
        );
        break;
      case 'needinfo':
        this.filteredRequests = this.allRequests().filter(r => 
          r.request_status === 4 || r.status === 'Need More Information'
        );
        break;
      default:
        this.filteredRequests = this.allRequests();
    }
    
    this.cdr.detectChanges();
  }

  allRequests(): any[] {
    return [...this.storeRequests, ...this.supplierRequests];
  }

  viewRequest(request: any): void {
    if (request.request_type === 'supplier') {
      this.viewSupplierRequest(request);
    } else {
      this.viewStoreRequest(request);
    }
  }

  editRequest(request: any): void {
    if (request.request_type === 'supplier') {
      this.editSupplierRequest(request);
    } else {
      this.editStoreRequest(request);
    }
  }

  viewStoreRequest(request: any): void {
    if (!request.timeline) {
      request.timeline = [
        {
          date: request.created_date || request.requested_date || new Date().toISOString(),
          status: request.status || 'Submitted',
          description: `Request created by ${request.requested_by || 'User'}`,
          user: request.requested_by ? `User ${request.requested_by}` : 'System'
        }
      ];
    }
    this.selectedStoreRequest = request;
    this.showStoreRequestView.set(true);
    this.cdr.detectChanges();
  }

  closeStoreRequestView(): void {
    this.showStoreRequestView.set(false);
    this.selectedStoreRequest = null;
    this.cdr.detectChanges();
  }

  closeStoreRequestViewOnBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeStoreRequestView();
    }
  }

  editStoreRequest(request: any): void {
    console.log('Editing store request:', request);
    
    this.isEditingRequest = true;
    this.editingRequestData = request;
    this.storeRequestTab = 'basic';
    
    this.storeRequestForm.patchValue({
      store_name: request.store_name || '',
      store_type: request.store_type || '',
      business_justification: request.justification || request.business_justification || '',
      address_line1: request.address_line1 || '',
      address_line2: request.address_line2 || '',
      city: request.city || '',
      state: request.state || '',
      country: request.country || 'India',
      pincode: request.pincode || '',
      latitude: request.latitude || 0,
      longitude: request.longitude || 0,
      contact_person: request.contact_person || '',
      contact_number: request.contact_number || '',
      email: request.email || '',
      store_manager_id: request.proposed_store_manager || request.store_manager_id || null,
      expected_opening_date: request.expected_opening_date || '',
      operating_hours: request.operating_hours || '',
      capacity: request.capacity || 0,
      remarks: request.admin_remarks || request.remarks || '',
      agreeTerms: true
    });
    
    this.showStoreRequest.set(true);
    this.cdr.detectChanges();
  }

  openRequestStore(): void {
    this.isEditingRequest = false;
    this.editingRequestData = null;
    this.storeRequestTab = 'basic';
    this.storeRequestForm.reset({
      country: 'India',
      capacity: 0,
      expected_opening_date: new Date().toISOString().split('T')[0]
    });
    this.storeRequestDocuments = {};
    this.showStoreRequest.set(true);
  }

  closeStoreRequest(): void {
    this.showStoreRequest.set(false);
    this.isSubmittingRequest = false;
    this.isEditingRequest = false;
    this.editingRequestData = null;
    this.storeRequestForm.reset({
      country: 'India',
      capacity: 0,
      expected_opening_date: new Date().toISOString().split('T')[0]
    });
    this.storeRequestDocuments = {};
    this.cdr.detectChanges();
  }

  onStoreRequestBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeStoreRequest();
    }
  }

  setStoreRequestTab(tab: string): void {
    this.storeRequestTab = tab;
  }

  onStoreRequestFileChange(event: any, fieldKey: string): void {
    const file = event.target.files[0];
    if (file) {
      this.storeRequestDocuments[fieldKey] = file;
    }
  }

  submitStoreRequest(): void {
    console.log("store request form : ", this.storeRequestForm.value);
    
    if (this.storeRequestForm.invalid) {
      Object.keys(this.storeRequestForm.controls).forEach(key => {
        const control = this.storeRequestForm.get(key);
        control?.markAsTouched();
      });
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.isSubmittingRequest = true;
    const formData = this.storeRequestForm.value;
    const currentUser = this.getCurrentUser();

    const payload: any = {
      ...formData,
      warehouse_id: this.warehouses[0]?.warehouse_id,
      requested_by: currentUser?.userid,
      requested_date: new Date().toISOString(),
      created_by: currentUser?.userid || 0,
      created_date: new Date().toISOString(),
      modified_by: currentUser?.userid || 0,
      modified_date: new Date().toISOString(),
      request_type: 'store',
      documents: this.storeRequestDocuments
    };

    if (this.isEditingRequest && this.editingRequestData) {
      payload.request_id = this.editingRequestData.request_id;
      payload.request_number = this.editingRequestData.request_number;
      payload.request_status = 2;
      payload.admin_remarks = null;
      
      // this.storeService.updateStoreRequest(payload).subscribe({
      //   next: (res: any) => {
      //     this.isSubmittingRequest = false;
      //     if (res.status) {
      //       this.snackBar.open('✅ Store request updated and resubmitted successfully!', 'Close', {
      //         duration: 5000,
      //         panelClass: ['success-snackbar']
      //       });
      //       this.isEditingRequest = false;
      //       this.editingRequestData = null;
      //       this.closeStoreRequest();
      //       this.loadStoreRequests();
      //       this.loadallstores();
      //       this.cdr.detectChanges();
      //     } else {
      //       this.snackBar.open(res.message || 'Failed to update store request', 'Close', {
      //         duration: 3000,
      //         panelClass: ['error-snackbar']
      //       });
      //     }
      //   },
      //   error: (error) => {
      //     this.isSubmittingRequest = false;
      //     console.error('Error updating store request:', error);
      //     this.snackBar.open('Error updating store request. Please try again.', 'Close', {
      //       duration: 3000,
      //       panelClass: ['error-snackbar']
      //     });
      //   }
      // });
    } else {
      payload.request_number = this.generateRequestNumber();
      payload.request_status = 2;
      
      this.storeService.submitStoreRequest(payload).subscribe({
        next: (res: any) => {
          this.isSubmittingRequest = false;
          if (res.status) {
            this.snackBar.open('✅ Store request submitted successfully! Awaiting admin approval.', 'Close', {
              duration: 5000,
              panelClass: ['success-snackbar']
            });
            this.closeStoreRequest();
            this.loadStoreRequests();
            this.loadallstores();
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to submit store request', 'Close', {
              duration: 3000,
              panelClass: ['error-snackbar']
            });
          }
        },
        error: (error) => {
          this.isSubmittingRequest = false;
          console.error('Error submitting store request:', error);
          this.snackBar.open('Error submitting store request. Please try again.', 'Close', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
        }
      });
    }
  }

  isStoreRequestFieldInvalid(fieldName: string): boolean {
    const field = this.storeRequestForm.get(fieldName);
    return field ? (field.invalid && (field.dirty || field.touched)) : false;
  }

  getStoreRequestFieldError(fieldName: string): string {
    const field = this.storeRequestForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return 'This field is required';
      }
      if (field.errors['requiredTrue']) {
        return 'You must agree to continue';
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

  generateRequestNumber(): string {
    const prefix = 'REQ';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
  }

  generateStoreCode(): string {
    const prefix = 'ST';
    const timestamp = Date.now().toString().slice(-4);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
  }

  // ============================================
  // SUPPLIER MANAGEMENT METHODS
  // ============================================

  loadSuppliers(): void {
    const currentUser = this.getCurrentUser();
    this.apiService.getSuppliers().subscribe({
      next: (res: any) => {
        if (res.status) {
          this.suppliersList = res.data || [];
          console.log("Suppliers loaded:", this.suppliersList);
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load suppliers', 'Close', { duration: 3000 });
        }
      },
      error: (error) => {
        console.error('Error loading suppliers:', error);
        this.snackBar.open('Error loading suppliers. Please try again.', 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      }
    });
  }

  loadSupplierRequests(): void {
    const currentUser = this.getCurrentUser();
    this.apiService.getSupplierRequests(currentUser.userid).subscribe({
      next: (res: any) => {
        if (res.status) {
          this.supplierRequests = (res.data || []).map((item: any) => ({
            ...item,
            status: this.statusMap[item.request_status] || 'Submitted',
            request_type: 'supplier'
          }));
          console.log("Supplier requests loaded:", this.supplierRequests);
          this.filterRequests(this.selectedRequestTab);
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(res.message || 'Failed to load supplier requests', 'Close', { duration: 3000 });
        }
      },
      error: () => {
        this.snackBar.open('Error loading supplier requests. Please try again.', 'Close', { duration: 3000 });
      }
    });
  }

  setActiveEntityTab(tab: string): void {
    this.activeEntityTab = tab;
    if (tab === 'suppliers') {
      this.loadSuppliers();
    }
    this.cdr.detectChanges();
  }

  // ============================================
  // SUPPLIER REQUEST MODAL METHODS
  // ============================================

  showSupplierRequest(): boolean {
    return this.showSupplierRequestModal();
  }

  openSupplierRequest(): void {
  this.isEditingSupplierRequest = false;
  this.editingSupplierRequestData = null;
  this.supplierRequestTab = 'basic';
  this.supplierRequestForm.reset({
    country: 'India',
    currency: 'INR',
    credit_days: 0,
    lead_time: 0,
    minimum_order_value: 0,
    minimum_order_quantity: 0,
    estimated_monthly_spend: 0,
    agreeTerms: false  // Explicitly set to false
  });
  // Mark all fields as untouched to avoid validation errors on open
  Object.keys(this.supplierRequestForm.controls).forEach(key => {
    const control = this.supplierRequestForm.get(key);
    control?.markAsUntouched();
  });
  this.supplierRequestDocuments = {};
  this.showSupplierRequestModal.set(true);
  this.cdr.detectChanges();
}

  closeSupplierRequest(): void {
    this.showSupplierRequestModal.set(false);
    this.isSubmittingSupplierRequest = false;
    this.isEditingSupplierRequest = false;
    this.editingSupplierRequestData = null;
    this.supplierRequestForm.reset({
      country: 'India',
      currency: 'INR',
      credit_days: 0,
      lead_time: 0,
      minimum_order_value: 0,
      minimum_order_quantity: 0,
      estimated_monthly_spend: 0
    });
    this.supplierRequestDocuments = {};
    this.cdr.detectChanges();
  }

  onSupplierRequestBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeSupplierRequest();
    }
  }

  setSupplierRequestTab(tab: string): void {
    this.supplierRequestTab = tab;
  }

  submitSupplierRequest(): void {
    console.log('Form Valid:', this.supplierRequestForm.valid);
    console.log('Form Errors:', this.supplierRequestForm.errors);
    console.log('Form Value:', this.supplierRequestForm.value);
    if (this.supplierRequestForm.invalid) {
      Object.keys(this.supplierRequestForm.controls).forEach(key => {
        const control = this.supplierRequestForm.get(key);
        control?.markAsTouched();
      });
      this.snackBar.open('Please fill all required fields', 'Close', { duration: 3000 });
      return;
    }

    this.isSubmittingSupplierRequest = true;
    const formData = this.supplierRequestForm.value;
    const currentUser = this.getCurrentUser();

    const payload: any = {
      // Basic Information
      supplier_name: formData.supplier_name,
      supplier_type: formData.supplier_type,
      business_name: formData.business_name || '',
      description: formData.description || '',
      
      // Contact Information
      contact_person: formData.contact_person,
      contact_number: formData.contact_number,
      alternate_contact_number: formData.alternate_contact_number || '',
      email: formData.email,
      website: formData.website || '',
      
      // Address
      address_line1: formData.address_line1,
      address_line2: formData.address_line2 || '',
      area: formData.area || '',
      landmark: formData.landmark || '',
      city: formData.city,
      district: formData.district || '',
      state: formData.state,
      country: formData.country || 'India',
      pincode: formData.pincode,
      
      // Tax / Legal
      gst_number: formData.gst_number || '',
      pan_number: formData.pan_number || '',
      tax_registration_type: formData.tax_registration_type || '',
      
      // Banking
      bank_name: formData.bank_name || '',
      account_number: formData.account_number || '',
      ifsc_code: formData.ifsc_code || '',
      account_holder_name: formData.account_holder_name || '',
      branch_name: formData.branch_name || '',
      
      // Business / Payment
      payment_terms: formData.payment_terms || '',
      credit_limit: formData.credit_limit ? parseFloat(formData.credit_limit) : null,
      credit_days: formData.credit_days || 0,
      currency: formData.currency || 'INR',
      
      // Supplier Performance
      lead_time: formData.lead_time || 0,
      minimum_order_value: formData.minimum_order_value || 0,
      minimum_order_quantity: formData.minimum_order_quantity || 0,
      
      // Justification
      expected_products: formData.expected_products,
      estimated_monthly_spend: formData.estimated_monthly_spend || 0,
      justification: formData.business_justification,
      remarks: formData.remarks || '',
      
      // Warehouse Association
      warehouse_id: this.warehouses[0]?.warehouse_id,
      
      // Audit fields
      requested_by: currentUser?.userid,
      requested_date: new Date().toISOString(),
      created_by: currentUser?.userid || 0,
      created_date: new Date().toISOString(),
      modified_by: currentUser?.userid || 0,
      modified_date: new Date().toISOString(),
      request_type: 'supplier',
      request_status: 2,
      request_number: this.generateRequestNumber(),
      
      documents: this.supplierRequestDocuments
    };

    if (this.isEditingSupplierRequest && this.editingSupplierRequestData) {
      payload.request_id = this.editingSupplierRequestData.request_id;
      payload.request_number = this.editingSupplierRequestData.request_number || payload.request_number;
      payload.request_status = 2;
      
      this.apiService.updateSupplierRequest(payload).subscribe({
        next: (res: any) => {
          this.isSubmittingSupplierRequest = false;
          if (res.status) {
            this.snackBar.open('✅ Supplier request updated and resubmitted successfully!', 'Close', {
              duration: 5000,
              panelClass: ['success-snackbar']
            });
            this.isEditingSupplierRequest = false;
            this.editingSupplierRequestData = null;
            this.closeSupplierRequest();
            this.loadSupplierRequests();
            this.loadSuppliers();
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to update supplier request', 'Close', {
              duration: 3000,
              panelClass: ['error-snackbar']
            });
          }
        },
        error: (error) => {
          this.isSubmittingSupplierRequest = false;
          console.error('Error updating supplier request:', error);
          this.snackBar.open('Error updating supplier request. Please try again.', 'Close', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
        }
      });
    } else {
      this.apiService.createSupplierRequest(payload).subscribe({
        next: (res: any) => {
          this.isSubmittingSupplierRequest = false;
          if (res.status) {
            this.snackBar.open('✅ Supplier request submitted successfully! Awaiting admin approval.', 'Close', {
              duration: 5000,
              panelClass: ['success-snackbar']
            });
            this.closeSupplierRequest();
            this.loadSupplierRequests();
            this.loadSuppliers();
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to submit supplier request', 'Close', {
              duration: 3000,
              panelClass: ['error-snackbar']
            });
          }
        },
        error: (error) => {
          this.isSubmittingSupplierRequest = false;
          console.error('Error submitting supplier request:', error);
          this.snackBar.open('Error submitting supplier request. Please try again.', 'Close', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
        }
      });
    }
  }

  editSupplierRequest(request: any): void {
    console.log('Editing supplier request:', request);
    
    this.isEditingSupplierRequest = true;
    this.editingSupplierRequestData = request;
    this.supplierRequestTab = 'basic';
    
    this.supplierRequestForm.patchValue({
      supplier_name: request.supplier_name || '',
      supplier_type: request.supplier_type || '',
      business_name: request.business_name || '',
      description: request.description || '',
      contact_person: request.contact_person || '',
      contact_number: request.contact_number || '',
      email: request.email || '',
      website: request.website || '',
      address_line1: request.address_line1 || '',
      address_line2: request.address_line2 || '',
      area: request.area || '',
      landmark: request.landmark || '',
      city: request.city || '',
      district: request.district || '',
      state: request.state || '',
      country: request.country || 'India',
      pincode: request.pincode || '',
      gst_number: request.gst_number || '',
      pan_number: request.pan_number || '',
      tax_registration_type: request.tax_registration_type || '',
      bank_name: request.bank_name || '',
      account_number: request.account_number || '',
      ifsc_code: request.ifsc_code || '',
      account_holder_name: request.account_holder_name || '',
      branch_name: request.branch_name || '',
      payment_terms: request.payment_terms || '',
      credit_limit: request.credit_limit || '',
      credit_days: request.credit_days || 0,
      currency: request.currency || 'INR',
      lead_time: request.lead_time || 0,
      minimum_order_value: request.minimum_order_value || 0,
      minimum_order_quantity: request.minimum_order_quantity || 0,
      business_justification: request.business_justification || '',
      expected_products: request.expected_products || '',
      estimated_monthly_spend: request.estimated_monthly_spend || 0,
      remarks: request.remarks || '',
      agreeTerms: true
    });
    
    this.showSupplierRequestModal.set(true);
    this.cdr.detectChanges();
  }

  viewSupplierRequest(request: any): void {
    if (!request.timeline) {
      request.timeline = [
        {
          date: request.created_date || request.requested_date || new Date().toISOString(),
          status: request.status || 'Submitted',
          description: `Request created by ${request.requested_by || 'User'}`,
          user: request.requested_by ? `User ${request.requested_by}` : 'System'
        }
      ];
    }
    this.selectedSupplierRequest = request;
    this.showSupplierRequestViewModal.set(true);
    this.cdr.detectChanges();
  }

  showSupplierRequestView(): boolean {
    return this.showSupplierRequestViewModal();
  }

  closeSupplierRequestView(): void {
    this.showSupplierRequestViewModal.set(false);
    this.selectedSupplierRequest = null;
    this.cdr.detectChanges();
  }

  closeSupplierRequestViewOnBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeSupplierRequestView();
    }
  }

  // ============================================
  // FIXED VIEW METHODS
  // ============================================

  viewSupplier(supplier: any): void {
    console.log('Viewing supplier:', supplier);
    if (!supplier) {
      this.snackBar.open('No supplier data available', 'Close', { duration: 3000 });
      return;
    }
    this.selectedSupplier = supplier;
    this.showSupplierViewModal.set(true);
    this.cdr.detectChanges();
  }

  closeSupplierView(): void {
    this.showSupplierViewModal.set(false);
    this.selectedSupplier = null;
    this.cdr.detectChanges();
  }

  closeSupplierViewOnBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeSupplierView();
    }
  }

  showSupplierView(): boolean {
    return this.showSupplierViewModal();
  }

  viewStore(store: any): void {
    console.log('Viewing store:', store);
    if (!store) {
      this.snackBar.open('No store data available', 'Close', { duration: 3000 });
      return;
    }
    this.selectedStore = store;
    this.showStoreViewModal.set(true);
    this.cdr.detectChanges();
  }

  closeStoreView(): void {
    this.showStoreViewModal.set(false);
    this.selectedStore = null;
    this.cdr.detectChanges();
  }

  closeStoreViewOnBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeStoreView();
    }
  }

  showStoreView(): boolean {
    return this.showStoreViewModal();
  }

  // ============================================
  // SUPPLIER REQUEST VALIDATION HELPERS
  // ============================================

  isSupplierRequestFieldInvalid(fieldName: string): boolean {
  const field = this.supplierRequestForm.get(fieldName);
  return field ? (field.invalid && (field.dirty || field.touched)) : false;
}

  getSupplierRequestFieldError(fieldName: string): string {
  const field = this.supplierRequestForm.get(fieldName);
  if (field?.errors) {
    if (field.errors['required']) {
      return 'This field is required';
    }
    if (field.errors['requiredTrue']) {
      return 'You must agree to continue';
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

  // ============================================
  // SUPPLIER REQUEST STATUS HELPERS
  // ============================================

  getSupplierRequestStatusClass(status: string): string {
    const classes: { [key: string]: string } = {
      'Draft': 'status-draft',
      'Submitted': 'status-submitted',
      'Under Review': 'status-review',
      'Need More Information': 'status-info-needed',
      'Approved': 'status-approved',
      'In Progress': 'status-progress',
      'Completed': 'status-completed',
      'Rejected': 'status-rejected',
      'Cancelled': 'status-cancelled'
    };
    return classes[status] || 'status-pending';
  }

  getSupplierRequestStatusIcon(status: string): string {
    const icons: { [key: string]: string } = {
      'Draft': 'edit',
      'Submitted': 'send',
      'Under Review': 'hourglass_top',
      'Need More Information': 'info',
      'Approved': 'check_circle',
      'In Progress': 'build',
      'Completed': 'done_all',
      'Rejected': 'cancel',
      'Cancelled': 'block'
    };
    return icons[status] || 'pending';
  }

  getSupplierRequestProgress(status: string): number {
    const progress: { [key: string]: number } = {
      'Draft': 10,
      'Submitted': 25,
      'Under Review': 50,
      'Need More Information': 35,
      'Approved': 70,
      'In Progress': 85,
      'Completed': 100,
      'Rejected': 0,
      'Cancelled': 0
    };
    return progress[status] || 0;
  }

  // ============================================
  // STATUS HELPERS (Shared)
  // ============================================

  getRequestStatusClass(status: string): string {
    const classes: { [key: string]: string } = {
      'Draft': 'status-draft',
      'Submitted': 'status-submitted',
      'Under Review': 'status-review',
      'Need More Information': 'status-info-needed',
      'Approved': 'status-approved',
      'In Progress': 'status-progress',
      'Store Creation In Progress': 'status-progress',
      'Store Created': 'status-created',
      'Completed': 'status-completed',
      'Rejected': 'status-rejected',
      'Cancelled': 'status-cancelled'
    };
    return classes[status] || 'status-pending';
  }

  getRequestStatusIcon(status: string): string {
    const icons: { [key: string]: string } = {
      'Draft': 'edit',
      'Submitted': 'send',
      'Under Review': 'hourglass_top',
      'Need More Information': 'info',
      'Approved': 'check_circle',
      'In Progress': 'build',
      'Store Creation In Progress': 'build',
      'Store Created': 'check_circle',
      'Completed': 'done_all',
      'Rejected': 'cancel',
      'Cancelled': 'block'
    };
    return icons[status] || 'pending';
  }

  getRequestProgress(status: string): number {
    const progress: { [key: string]: number } = {
      'Draft': 10,
      'Submitted': 25,
      'Under Review': 50,
      'Need More Information': 35,
      'Approved': 70,
      'In Progress': 85,
      'Store Creation In Progress': 85,
      'Store Created': 90,
      'Completed': 100,
      'Rejected': 0,
      'Cancelled': 0
    };
    return progress[status] || 0;
  }

  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      'Draft': '#94a3b8',
      'Submitted': '#3b82f6',
      'Under Review': '#f59e0b',
      'Need More Information': '#8b5cf6',
      'Approved': '#22c55e',
      'In Progress': '#06b6d4',
      'Store Creation In Progress': '#06b6d4',
      'Store Created': '#16a34a',
      'Completed': '#16a34a',
      'Rejected': '#ef4444',
      'Cancelled': '#64748b'
    };
    return colors[status] || '#94a3b8';
  }

  // ============================================
  // MANAGER DASHBOARD METHODS
  // ============================================

  statscardmanagerrole(): void {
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

  openInventory(): void {
    this.snackBar.open('Opening Inventory Management...', 'Close', { duration: 3000 });
  }

  openReports(): void {
    this.snackBar.open('Opening Reports...', 'Close', { duration: 3000 });
  }

  openDispatch(): void {
    this.snackBar.open('Opening Dispatch Management...', 'Close', { duration: 3000 });
  }

  openReceive(): void {
    this.snackBar.open('Opening Receive Goods...', 'Close', { duration: 3000 });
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

  // ============================================
  // STORE MANAGEMENT METHODS
  // ============================================

  openCreateStore(): void {
    this.isStoreEditMode = false;
    this.storeActiveTab = 'basic';
    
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

  editStore(store: any): void {
    this.isStoreEditMode = true;
    this.storeActiveTab = 'basic';
    this.storeForm.patchValue(store);
    this.showStore.set(true);
  }

  deleteStore(store: any): void {
    if (confirm(`Are you sure you want to delete store "${store.store_name}"?`)) {
      // this.storeService.deleteStore(store.store_id).subscribe({
      //   next: (res: any) => {
      //     if (res.status) {
      //       this.snackBar.open('Store deleted successfully', 'Close', { duration: 3000 });
      //       this.loadallstores();
      //       this.cdr.detectChanges();
      //     } else {
      //       this.snackBar.open(res.message || 'Failed to delete store', 'Close', { duration: 3000 });
      //     }
      //   },
      //   error: (error) => {
      //     console.error('Error deleting store:', error);
      //     this.snackBar.open('Error deleting store. Please try again.', 'Close', { duration: 3000 });
      //   }
      // });
    }
  }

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
      // Update existing store (uncomment when API ready)
      // this.apiService.updateStore(payload.store_id, payload).subscribe({
      //   next: (res: any) => {
      //     this.isSaving = false;
      //     if (res.status) {
      //       this.snackBar.open('Store updated successfully', 'Close', { duration: 3000 });
      //       this.closeStoreModal();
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
      // New stores must enter approval before they can be onboarded.
      const requestPayload = {
        request_number: this.generateRequestNumber(),
        warehouse_id: formData.warehouse_id,
        requested_by: currentUser?.userid || 0,
        store_name: formData.store_name,
        store_type: formData.store_type,
        contact_person: formData.contact_person || '',
        contact_number: formData.contact_number,
        email: formData.email || null,
        address_line1: formData.address_line1,
        address_line2: formData.address_line2 || null,
        city: formData.city,
        state: formData.state,
        country: formData.country || 'India',
        pincode: formData.pincode,
        expected_opening_date: formData.opening_date,
        operating_hours: formData.operating_hours || null,
        proposed_store_manager: formData.store_manager_id || null,
        business_justification: formData.description || 'Store setup request submitted for approval.',
        request_status: 2,
        created_by: currentUser?.userid || 0,
        created_date: new Date().toISOString()
      };

      this.storeService.submitStoreRequest(requestPayload).subscribe({
        next: (res: any) => {
          this.isSaving = false;
          if (res.status) {
            this.snackBar.open('Store request submitted successfully. It will move to onboarding after approval.', 'Close', { duration: 5000 });
            this.closeStoreModal();
            this.loadStoreRequests();
            this.cdr.detectChanges();
          } else {
            this.snackBar.open(res.message || 'Failed to submit store request', 'Close', { duration: 3000 });
          }
        },
        error: () => {
          this.isSaving = false;
          this.snackBar.open('Error submitting store request. Please try again.', 'Close', { duration: 3000 });
        }
      });
    }
  }

  closeStoreModal(): void {
    this.showStore.set(false);
    this.isSaving = false;
    this.isStoreEditMode = false;
    this.storeForm.reset();
    this.cdr.detectChanges();
  }

  onStoreModalBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      this.closeStoreModal();
    }
  }

  setStoreActiveTab(tab: string): void {
    this.storeActiveTab = tab;
  }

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

  loadallstores(): void {
    const currentUser = this.getCurrentUser();
    this.storeService.getStoreDetails(currentUser.userid).subscribe({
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
