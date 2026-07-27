import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

interface Warehouse {
  warehouse_id?: number;
  warehouse_name: string;
  warehouse_code: string;
  warehouse_type: string;
  description: string;
  contact_person: string;
  contact_number: string;
  email: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  latitude: number;
  longitude: number;
  total_area_sqft: number;
  storage_capacity: number;
  storage_unit: string;
  number_of_racks: number;
  number_of_sections: number;
  temperature_control: boolean;
  cold_storage_available: boolean;
  security_available: boolean;
  warehouse_manager_id: number;
  opening_date: string;
  operating_hours: string;
  is_active: boolean;
  created_by?: number;
  created_date?: string;
  modified_by?: number;
  modified_date?: string;
}

interface Manager {
  user_id: number;
  firstname: string;
  lastname: string;
  email: string;
  role: string;
}

interface WarehouseStaff {
  warehouse_user_id?: number;
  warehouse_id: number;
  user_id: number;
  role_id: string;
  assigned_date: string;
  is_active: boolean;
}

interface User {
  user_id: number;
  firstname: string;
  lastname: string;
  email: string;
  role: string;
  is_active: boolean;
}

@Component({
  selector: 'app-warehouses',
  imports: [CommonModule, FormsModule,ReactiveFormsModule],
  templateUrl: './warehouses.html',
  styleUrl: './warehouses.css',
})
export class Warehouses {
   // Data
  // Data
  warehouses: Warehouse[] = [];
  filteredWarehouses: Warehouse[] = [];
  managers: Manager[] = [];
  allUsers: User[] = [];
  warehouseStaff: WarehouseStaff[] = [];
  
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

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private fb: FormBuilder
  ) {
    this.initForms();
  }

  ngOnInit(): void {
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
    // Mock data - Replace with actual API call
    this.warehouses = [
      {
        warehouse_id: 1,
        warehouse_name: 'SmartStock Central Warehouse',
        warehouse_code: 'WH001',
        warehouse_type: 'Central Warehouse',
        description: 'Main inventory storage facility for SmartStock',
        contact_person: 'Ramesh Kumar',
        contact_number: '9876543210',
        email: 'warehouse@smartstock.com',
        address_line1: '123 Industrial Area',
        address_line2: 'Phase 2',
        city: 'Hyderabad',
        state: 'Telangana',
        country: 'India',
        pincode: '500001',
        latitude: 17.3850,
        longitude: 78.4867,
        total_area_sqft: 50000,
        storage_capacity: 100000,
        storage_unit: 'Pallet',
        number_of_racks: 200,
        number_of_sections: 10,
        temperature_control: true,
        cold_storage_available: true,
        security_available: true,
        warehouse_manager_id: 2,
        opening_date: '2024-01-01',
        operating_hours: '9:00 AM - 6:00 PM',
        is_active: true
      },
      {
        warehouse_id: 2,
        warehouse_name: 'SmartStock Regional Hub',
        warehouse_code: 'WH002',
        warehouse_type: 'Regional Warehouse',
        description: 'Regional distribution center for South India',
        contact_person: 'Priya Sharma',
        contact_number: '9876543211',
        email: 'regional@smartstock.com',
        address_line1: '456 Business Park',
        address_line2: 'Floor 3',
        city: 'Bangalore',
        state: 'Karnataka',
        country: 'India',
        pincode: '560001',
        latitude: 12.9716,
        longitude: 77.5946,
        total_area_sqft: 30000,
        storage_capacity: 50000,
        storage_unit: 'Rack',
        number_of_racks: 150,
        number_of_sections: 6,
        temperature_control: false,
        cold_storage_available: false,
        security_available: true,
        warehouse_manager_id: 3,
        opening_date: '2024-02-15',
        operating_hours: '8:00 AM - 8:00 PM',
        is_active: true
      }
    ];
    this.applyFilter();
    this.updateStats();
  }

  loadManagers(): void {
    this.managers = [
      { user_id: 2, firstname: 'Ramesh', lastname: 'Kumar', email: 'ramesh.kumar@smartstock.com', role: 'Manager' },
      { user_id: 3, firstname: 'Priya', lastname: 'Sharma', email: 'priya.sharma@smartstock.com', role: 'Manager' },
      { user_id: 4, firstname: 'Amit', lastname: 'Patel', email: 'amit.patel@smartstock.com', role: 'Manager' }
    ];
  }

  loadUsers(): void {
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
    this.activeWarehouses = this.warehouses.filter(w => w.is_active).length;
    this.totalCapacity = this.warehouses.reduce((sum, w) => sum + (w.storage_capacity || 0), 0);
  }

  updateStaffCount(): void {
    this.totalStaff = this.warehouseStaff.filter(s => s.is_active).length;
  }

  getManagerName(managerId: number): string {
    const manager = this.managers.find(m => m.user_id === managerId);
    return manager ? `${manager.firstname} ${manager.lastname}` : 'Not Assigned';
  }

  getStaffCount(warehouseId?: number): number {
    if (!warehouseId) return 0;
    return this.warehouseStaff.filter(s => s.warehouse_id === warehouseId && s.is_active).length;
  }

  getStaffName(userId: number): string {
    const user = this.allUsers.find(u => u.user_id === userId);
    return user ? `${user.firstname} ${user.lastname}` : 'Unknown User';
  }

  get availableUsers(): User[] {
    const assignedUserIds = this.warehouseStaff
      .filter(s => s.warehouse_id === this.selectedWarehouse?.warehouse_id)
      .map(s => s.user_id);
    
    return this.allUsers.filter(u => !assignedUserIds.includes(u.user_id) && u.is_active);
  }

  applyFilter(): void {
    this.filteredWarehouses = this.warehouses.filter(warehouse => {
      const searchMatch = !this.searchTerm || 
        warehouse.warehouse_name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        warehouse.warehouse_code.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        warehouse.city.toLowerCase().includes(this.searchTerm.toLowerCase());

      const typeMatch = !this.filterType || 
        warehouse.warehouse_type === this.filterType;

      const statusMatch = !this.filterStatus ||
        (this.filterStatus === 'active' && warehouse.is_active) ||
        (this.filterStatus === 'inactive' && !warehouse.is_active);

      return searchMatch && typeMatch && statusMatch;
    });
  }

  onSearch(): void {
    this.applyFilter();
  }

  openCreateWarehouse(): void {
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
  }

  deleteWarehouse(warehouse: Warehouse): void {
    if (confirm(`Are you sure you want to delete warehouse "${warehouse.warehouse_name}"?`)) {
      this.warehouseStaff = this.warehouseStaff.filter(s => s.warehouse_id !== warehouse.warehouse_id);
      
      const index = this.warehouses.indexOf(warehouse);
      if (index > -1) {
        this.warehouses.splice(index, 1);
        this.applyFilter();
        this.updateStats();
        this.updateStaffCount();
        this.snackBar.open('Warehouse deleted successfully', 'Close', { duration: 3000 });
      }
    }
  }

  saveWarehouse(): void {
    if (this.warehouseForm.invalid) {
      // Mark all fields as touched to show validation errors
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
      const index = this.warehouses.findIndex(w => w.warehouse_id === formData.warehouse_id);
      if (index > -1) {
        this.warehouses[index] = { ...formData };
        this.snackBar.open('Warehouse updated successfully', 'Close', { duration: 3000 });
      }
    } else {
      // Create new warehouse
      const newWarehouse: Warehouse = {
        ...formData,
        warehouse_id: this.warehouses.length + 1,
        created_date: new Date().toISOString()
      };
      this.warehouses.push(newWarehouse);
      this.snackBar.open('Warehouse created successfully', 'Close', { duration: 3000 });
    }

    this.applyFilter();
    this.updateStats();
    this.closeModal();
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  closeModal(): void {
    this.showModal = false;
    this.warehouseForm.reset();
  }

  onModalBackdropClick(event: MouseEvent): void {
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
    this.loadWarehouses();
    this.loadManagers();
    this.loadUsers();
    this.loadWarehouseStaff();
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
}
