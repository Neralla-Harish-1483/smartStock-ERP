import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { StoreService } from '../../services/stores/store_service';
import { WarehouseService } from '../../services/warehouses/warehouses';
import { ApprovalService } from '../../services/approvals/approvals';
import { ManufacturerServices } from '../../services/manufacturer/manufacturer';

export interface TimelineEvent {
  date: string;
  status: string;
  description: string;
  user?: string;
}

export interface ApprovalRequest {
  request_id: number;
  request_number: string;
  request_type: 'warehouse' | 'store' | 'supplier' | 'manufacturer';
  warehouse_name?: string;
  store_name?: string;
  supplier_name?: string;
  manufacturer_name?: string;
  manufacturer_type?: string;
  warehouse_id?: number;
  store_id?: number;
  supplier_id?: number;
  manufacturer_id?: number;
  requested_by: string;
  requested_by_id: number;
  requested_date: string;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Need More Information' | 'Pending at Onboarding' | 'Approved' | 'In Progress' | 'Completed' | 'Rejected' | 'Cancelled';
  priority: 'Normal' | 'High' | 'Critical';
  days_waiting: number;
  remarks?: string;
  timeline: TimelineEvent[];
  // Common Fields
  contact_person?: string;
  contact_number?: string;
  pincode?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  country?: string;
  justification?: string;
  business_name?: string;
  website?: string;
  // Store Request Specific Fields
  expected_opening_date?: string;
  operating_hours?: string;
  store_type?: string;
  latitude?: string;
  longitude?: string;
  // Supplier Request Specific Fields
  supplier_type?: string;
  gst_number?: string;
  pan_number?: string;
  bank_name?: string;
  account_number?: string;
  ifsc_code?: string;
  payment_terms?: string;
  credit_limit?: number;
  credit_days?: number;
  lead_time?: number;
  minimum_order_value?: number;
  minimum_order_quantity?: number;
  estimated_monthly_spend?: number;
  expected_products?: string;
  business_justification?: string;
}

@Component({
  selector: 'app-approvals',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './approvals.html',
  styleUrl: './approvals.css',
})
export class Approvals implements OnInit {
  // Data
  requests: ApprovalRequest[] = [];
  filteredRequests: ApprovalRequest[] = [];
  displayedRequests: ApprovalRequest[] = [];
  
  // Stats
  statusStats: { [key: string]: number } = {};
  
  // UI State
  activeTab: string = 'all';
  selectedRequest: ApprovalRequest | null = null;
  showDrawer: boolean = false;
  isLoading: boolean = false;
  isActionLoading: boolean = false;
  searchTerm: string = '';
  filterType: string = 'all';
  filterStatus: string = 'all';
  filterWarehouse: string = 'all';
  filterRequestedBy: string = 'all';
  dateFrom: string = '';
  dateTo: string = '';
  
  // Quick Metrics
  pendingToday: number = 0;
  waitingOver3Days: number = 0;
  approvedToday: number = 0;
  rejectedToday: number = 0;
  
  // Filters
  warehouses: any[] = [];
  users: any[] = [];
  
  // Tab counts
  allCount: number = 0;
  warehouseCount: number = 0;
  storeCount: number = 0;
  supplierCount: number = 0;
  manufacturerCount: number = 0;
  
  // Pagination
  pageSize: number = 10;
  pageSizeOptions: number[] = [5, 10, 25, 50];
  currentPage: number = 0;
  totalItems: number = 0;
  
  // Confirmation Modal
  showConfirmModal: boolean = false;
  confirmRequest: ApprovalRequest | null = null;
  confirmActionType: 'approve' | 'reject' | 'info' = 'approve';
  
  // Remarks Form for confirmation modal
  confirmRemarksForm!: FormGroup;

  // Status colors
  statusColors: { [key: string]: string } = {
    'Draft': '#94a3b8',
    'Submitted': '#3b82f6',
    'Under Review': '#f59e0b',
    'Need More Information': '#8b5cf6',
    'Pending at Onboarding': '#8b5cf6',
    'Approved': '#22c55e',
    'In Progress': '#06b6d4',
    'Completed': '#16a34a',
    'Rejected': '#ef4444',
    'Cancelled': '#64748b'
  };

  statusBadgeClasses: { [key: string]: string } = {
    'Draft': 'status-draft',
    'Submitted': 'status-submitted',
    'Under Review': 'status-review',
    'Need More Information': 'status-info-needed',
    'Pending at Onboarding': 'status-pending-onboarding',
    'Approved': 'status-approved',
    'In Progress': 'status-progress',
    'Completed': 'status-completed',
    'Rejected': 'status-rejected',
    'Cancelled': 'status-cancelled'
  };

  statusIcons: { [key: string]: string } = {
    'Draft': 'edit',
    'Submitted': 'send',
    'Under Review': 'hourglass_top',
    'Need More Information': 'info',
    'Pending at Onboarding': 'pending_actions',
    'Approved': 'check_circle',
    'In Progress': 'build',
    'Completed': 'done_all',
    'Rejected': 'cancel',
    'Cancelled': 'block'
  };

  // Map request_status to status strings
  private statusMap: { [key: number]: ApprovalRequest['status'] } = {
    1: 'Submitted',
    2: 'Submitted',
    3: 'Under Review',
    4: 'Need More Information',
    5: 'Pending at Onboarding',
    6: 'In Progress',
    7: 'Completed',
    8: 'Rejected',
    9: 'Cancelled',
    10: 'Approved'
  };

  Math: any;

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private authService: GetLoginFromTokenService,
    private storeService: StoreService,
    private warehouseService: WarehouseService,
    private approvalService: ApprovalService,
    private manufacturerService: ManufacturerServices,
  ) {
    this.initConfirmRemarksForm();
    this.Math = Math;
  }

  ngOnInit(): void {
    this.loadRequests();
    this.loadWarehouses();
    this.loadUsers();
  }

  initConfirmRemarksForm(): void {
    this.confirmRemarksForm = this.fb.group({
      remarks: ['', [Validators.required, Validators.minLength(5)]]
    });
  }

  loadRequests(): void {
    this.isLoading = true;
    const currentUser = this.authService.currentUser();
    const userId = currentUser?.userid;
    
    if (!userId) {
      this.snackBar.open('User not authenticated', 'Close', { duration: 3000 });
      this.isLoading = false;
      return;
    }
    
    // Load Store Requests
    this.storeService.storerequest(userId).subscribe({
      next: (storeRes: any) => {
        let storeRequests: ApprovalRequest[] = [];
        let supplierRequests: ApprovalRequest[] = [];
        let manufacturerRequests: ApprovalRequest[] = [];
        
        if (storeRes.status && storeRes.data) {
          storeRequests = this.mapStoreRequests(storeRes.data);
        }
        
        // Load Supplier Requests
        this.warehouseService.getSupplierRequests(userId).subscribe({
          next: (supplierRes: any) => {
            if (supplierRes.status && supplierRes.data) {
              supplierRequests = this.mapSupplierRequests(supplierRes.data);
            }
            
            // Load Manufacturer Requests
            this.manufacturerService.getallforapprovals().subscribe({
              next: (manufacturerRes: any) => {
                if (manufacturerRes.status && manufacturerRes.data) {
                  manufacturerRequests = this.mapManufacturerRequests(manufacturerRes.data);
                }
                
                // Merge all requests
                this.requests = [...storeRequests, ...supplierRequests, ...manufacturerRequests];
                this.updateStats();
                this.applyFilters();
                this.isLoading = false;
                this.cdr.detectChanges();
              },
              error: (error) => {
                console.error('Error loading manufacturer requests:', error);
                // Still show other requests if manufacturer fails
                this.requests = [...storeRequests, ...supplierRequests];
                this.updateStats();
                this.applyFilters();
                this.isLoading = false;
                this.cdr.detectChanges();
              }
            });
          },
          error: (error) => {
            console.error('Error loading supplier requests:', error);
            // Still show store requests if supplier fails
            this.requests = [...storeRequests];
            this.updateStats();
            this.applyFilters();
            this.isLoading = false;
            this.cdr.detectChanges();
          }
        });
      },
      error: (error) => {
        console.error('Error loading store requests:', error);
        this.snackBar.open('Error loading requests', 'Close', { duration: 3000 });
        this.isLoading = false;
      }
    });
  }

  mapStoreRequests(apiData: any[]): ApprovalRequest[] {
    return apiData.map((item: any) => {
      const rawStatus = item.request_status;
      const numericStatus = Number(rawStatus);
      const normalizedStatus = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : '';
      const status = this.statusMap[numericStatus]
        || (normalizedStatus === 'submitted' ? 'Submitted'
          : normalizedStatus === 'under review' ? 'Under Review'
            : normalizedStatus === 'draft' ? 'Draft'
              : normalizedStatus === 'approved' ? 'Pending at Onboarding'
                : normalizedStatus === 'rejected' ? 'Rejected' : 'Draft');
      const createdDate = new Date(item.created_date);
      const today = new Date();
      const daysWaiting = Math.floor((today.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
      
      let priority: 'Normal' | 'High' | 'Critical' = 'Normal';
      if (daysWaiting > 5) priority = 'Critical';
      else if (daysWaiting > 3) priority = 'High';
      
      const timeline: TimelineEvent[] = [
        {
          date: item.created_date,
          status: status,
          description: `Store request created by ${item.contact_person || 'User'}`,
          user: item.requested_by ? `User ${item.requested_by}` : 'System'
        }
      ];
      
      if (item.modified_date && item.modified_date !== item.created_date) {
        timeline.push({
          date: item.modified_date,
          status: status,
          description: 'Request updated',
          user: item.modified_by || 'System'
        });
      }

      return {
        request_id: item.request_id || item.store_request_id,
        request_number: item.request_number || `STORE-${String(item.request_id || item.store_request_id).padStart(6, '0')}`,
        request_type: 'store',
        store_name: item.store_name || 'New Store',
        store_id: item.store_id,
        warehouse_id: item.warehouse_id,
        requested_by: item.contact_person || 'Unknown',
        requested_by_id: item.requested_by || 0,
        requested_date: item.created_date,
        status: status,
        priority: priority,
        days_waiting: daysWaiting,
        remarks: item.admin_remarks || item.remarks || undefined,
        timeline: timeline,
        contact_person: item.contact_person,
        contact_number: item.contact_number,
        pincode: item.pincode,
        email: item.email,
        address_line1: item.address_line1,
        address_line2: item.address_line2,
        city: item.city,
        state: item.state,
        country: item.country,
        expected_opening_date: item.expected_opening_date,
        operating_hours: item.operating_hours,
        store_type: item.store_type,
        latitude: item.latitude,
        longitude: item.longitude,
        justification: item.justification || item.business_justification
      };
    });
  }

  isPendingApproval(request: ApprovalRequest): boolean {
    return ['Draft', 'Submitted', 'Under Review'].includes(request.status);
  }

  mapSupplierRequests(apiData: any[]): ApprovalRequest[] {
    return apiData.map((item: any) => {
      const status = this.statusMap[item.request_status] || 'Draft';
      const createdDate = new Date(item.created_date);
      const today = new Date();
      const daysWaiting = Math.floor((today.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
      
      let priority: 'Normal' | 'High' | 'Critical' = 'Normal';
      if (daysWaiting > 5) priority = 'Critical';
      else if (daysWaiting > 3) priority = 'High';
      
      const timeline: TimelineEvent[] = [
        {
          date: item.created_date,
          status: status,
          description: `Supplier request created by ${item.contact_person || 'User'}`,
          user: item.requested_by ? `User ${item.requested_by}` : 'System'
        }
      ];

      return {
        request_id: item.supplier_request_id || item.request_id,
        request_number: item.request_number || `SUPPLIER-${String(item.supplier_request_id || item.request_id).padStart(6, '0')}`,
        request_type: 'supplier',
        supplier_name: item.supplier_name || 'New Supplier',
        supplier_id: item.supplier_id,
        warehouse_id: item.warehouse_id,
        requested_by: item.contact_person || 'Unknown',
        requested_by_id: item.requested_by || 0,
        requested_date: item.created_date,
        status: status,
        priority: priority,
        days_waiting: daysWaiting,
        remarks: item.admin_remarks || item.remarks || undefined,
        timeline: timeline,
        contact_person: item.contact_person,
        contact_number: item.contact_number,
        pincode: item.pincode,
        email: item.email,
        address_line1: item.address_line1,
        address_line2: item.address_line2,
        city: item.city,
        state: item.state,
        country: item.country,
        supplier_type: item.supplier_type,
        business_name: item.business_name,
        gst_number: item.gst_number,
        pan_number: item.pan_number,
        bank_name: item.bank_name,
        account_number: item.account_number,
        ifsc_code: item.ifsc_code,
        payment_terms: item.payment_terms,
        credit_limit: item.credit_limit,
        credit_days: item.credit_days,
        lead_time: item.lead_time,
        minimum_order_value: item.minimum_order_value,
        minimum_order_quantity: item.minimum_order_quantity,
        estimated_monthly_spend: item.estimated_monthly_spend,
        expected_products: item.expected_products,
        business_justification: item.justification || item.business_justification,
        justification: item.justification || item.business_justification
      };
    });
  }

  mapManufacturerRequests(apiData: any[]): ApprovalRequest[] {
    return apiData.map((item: any) => {
      const status = this.statusMap[item.request_status] || 'Draft';
      const createdDate = new Date(item.created_date);
      const today = new Date();
      const daysWaiting = Math.floor((today.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
      
      let priority: 'Normal' | 'High' | 'Critical' = 'Normal';
      if (daysWaiting > 5) priority = 'Critical';
      else if (daysWaiting > 3) priority = 'High';
      
      const timeline: TimelineEvent[] = [
        {
          date: item.created_date,
          status: status,
          description: `Manufacturer request created by ${item.contact_person || 'User'}`,
          user: item.requested_by ? `User ${item.requested_by}` : 'System'
        }
      ];

      return {
        request_id: item.manufacturer_id,
        request_number: item.manufacturer_code || `MFG-${String(item.manufacturer_id).padStart(6, '0')}`,
        request_type: 'manufacturer',
        manufacturer_name: item.manufacturer_name || 'New Manufacturer',
        manufacturer_type: item.manufacturer_type,
        manufacturer_id: item.manufacturer_id,
        requested_by: item.contact_person || 'Unknown',
        requested_by_id: item.requested_by || item.created_by || 0,
        requested_date: item.created_date,
        status: status,
        priority: priority,
        days_waiting: daysWaiting,
        remarks: item.admin_remarks || item.remarks || undefined,
        timeline: timeline,
        contact_person: item.contact_person,
        contact_number: item.contact_number,
        pincode: item.pincode,
        email: item.email,
        address_line1: item.address,
        address_line2: item.area,
        city: item.city,
        state: item.state,
        country: item.country,
        business_name: item.business_name,
        website: item.website,
        justification: item.description || item.justification,
        gst_number: item.gst_number,
        pan_number: item.pan_number
      };
    });
  }

  loadWarehouses(): void {
  const currentUser = this.authService.currentUser();
  const userId = currentUser?.userid;
  
  if (userId) {
    this.warehouseService.getWarehouseDetails(userId).subscribe({
      next: (res: any) => {
        console.log('Warehouse response:', res);
        if (res.status && res.data) {
          // Check if data is an array
          if (Array.isArray(res.data)) {
            this.warehouses = res.data;
          } else if (res.data && typeof res.data === 'object') {
            // If data is an object, try to extract array
            const possibleArrays = Object.values(res.data);
            const foundArray = possibleArrays.find(val => Array.isArray(val));
            if (foundArray) {
              this.warehouses = foundArray;
            } else {
              this.warehouses = [res.data];
            }
          }
          console.log('Warehouses loaded:', this.warehouses);
          this.cdr.detectChanges();
        } else {
          // Fallback mock data for testing
          this.warehouses = [
            { warehouse_id: 1, warehouse_name: 'Bangalore Central Warehouse' },
            { warehouse_id: 2, warehouse_name: 'Hyderabad Warehouse' },
            { warehouse_id: 3, warehouse_name: 'Mumbai Warehouse' }
          ];
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error('Error loading warehouses:', err);
        // Fallback mock data
        this.warehouses = [
          { warehouse_id: 1, warehouse_name: 'Bangalore Central Warehouse' },
          { warehouse_id: 2, warehouse_name: 'Hyderabad Warehouse' },
          { warehouse_id: 3, warehouse_name: 'Mumbai Warehouse' }
        ];
        this.cdr.detectChanges();
      }
    });
  }
}

  loadUsers(): void {
    this.users = [
      { userid: 1, firstname: 'Admin', lastname: 'User', username: 'admin@bizverse.example' },
      { userid: 2, firstname: 'Harish', lastname: 'Neralla', username: 'harish@gmail.com' },
      { userid: 3, firstname: 'Ramesh', lastname: 'Kumar', username: 'ramesh.kumar@bizverse.example' },
      { userid: 4, firstname: 'Priya', lastname: 'Sharma', username: 'priya.sharma@bizverse.example' }
    ];
  }

  updateStats(): void {
    this.statusStats = {};
    const statuses = ['Draft', 'Submitted', 'Under Review', 'Need More Information', 'Pending at Onboarding', 'Approved', 'In Progress', 'Completed', 'Rejected', 'Cancelled'];
    statuses.forEach(s => {
      this.statusStats[s] = this.requests.filter(r => r.status === s).length;
    });
    
    this.allCount = this.requests.length;
    this.warehouseCount = this.requests.filter(r => r.request_type === 'warehouse').length;
    this.storeCount = this.requests.filter(r => r.request_type === 'store').length;
    this.supplierCount = this.requests.filter(r => r.request_type === 'supplier').length;
    this.manufacturerCount = this.requests.filter(r => r.request_type === 'manufacturer').length;
    
    const today = new Date().toDateString();
    
    this.pendingToday = this.requests.filter(r => 
      (r.status === 'Submitted' || r.status === 'Under Review') && 
      new Date(r.requested_date).toDateString() === today
    ).length;
    
    this.waitingOver3Days = this.requests.filter(r => 
      (r.status === 'Submitted' || r.status === 'Under Review') && 
      r.days_waiting > 3
    ).length;
    
    this.approvedToday = this.requests.filter(r => 
      r.status === 'Approved' && 
      new Date(r.requested_date).toDateString() === today
    ).length;
    
    this.rejectedToday = this.requests.filter(r => 
      r.status === 'Rejected' && 
      new Date(r.requested_date).toDateString() === today
    ).length;
  }

  applyFilters(): void {
    let filtered = [...this.requests];
    
    // Tab filter
    if (this.activeTab === 'warehouse') {
      filtered = filtered.filter(r => r.request_type === 'warehouse');
    } else if (this.activeTab === 'store') {
      filtered = filtered.filter(r => r.request_type === 'store');
    } else if (this.activeTab === 'supplier') {
      filtered = filtered.filter(r => r.request_type === 'supplier');
    } else if (this.activeTab === 'manufacturer') {
      filtered = filtered.filter(r => r.request_type === 'manufacturer');
    }
    
    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(r => 
        r.request_number.toLowerCase().includes(term) ||
        (r.store_name && r.store_name.toLowerCase().includes(term)) ||
        (r.warehouse_name && r.warehouse_name.toLowerCase().includes(term)) ||
        (r.supplier_name && r.supplier_name.toLowerCase().includes(term)) ||
        (r.manufacturer_name && r.manufacturer_name.toLowerCase().includes(term)) ||
        r.requested_by.toLowerCase().includes(term) ||
        (r.contact_person && r.contact_person.toLowerCase().includes(term)) ||
        (r.city && r.city.toLowerCase().includes(term))
      );
    }
    
    // Type filter
    if (this.filterType !== 'all') {
      filtered = filtered.filter(r => r.request_type === this.filterType);
    }
    
    // Status filter
    if (this.filterStatus !== 'all') {
      filtered = filtered.filter(r => r.status === this.filterStatus);
    }
    
    // Warehouse filter - Fix: Only filter if a specific warehouse is selected
    if (this.filterWarehouse !== 'all' && this.filterWarehouse !== 'undefined' && this.filterWarehouse !== '') {
      filtered = filtered.filter(r => r.warehouse_id === parseInt(this.filterWarehouse));
    }
    
    // User filter
    if (this.filterRequestedBy !== 'all' && this.filterRequestedBy !== 'undefined' && this.filterRequestedBy !== '') {
      filtered = filtered.filter(r => r.requested_by_id === parseInt(this.filterRequestedBy));
    }
    
    // Date range filter
    if (this.dateFrom) {
      const fromDate = new Date(this.dateFrom);
      filtered = filtered.filter(r => new Date(r.requested_date) >= fromDate);
    }
    if (this.dateTo) {
      const toDate = new Date(this.dateTo);
      toDate.setHours(23, 59, 59);
      filtered = filtered.filter(r => new Date(r.requested_date) <= toDate);
    }
    
    this.filteredRequests = filtered;
    this.totalItems = filtered.length;
    this.updatePagination();
    this.cdr.detectChanges();
  }

  updatePagination(): void {
    const start = this.currentPage * this.pageSize;
    const end = Math.min(start + this.pageSize, this.filteredRequests.length);
    this.displayedRequests = this.filteredRequests.slice(start, end);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.updatePagination();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 0;
    this.updatePagination();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filterType = 'all';
    this.filterStatus = 'Submitted';
    this.filterWarehouse = 'all';
    this.filterRequestedBy = 'all';
    this.dateFrom = '';
    this.dateTo = '';
    this.currentPage = 0;
    this.applyFilters();
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
    this.currentPage = 0;
    this.applyFilters();
  }

  filterByStatus(status: string): void {
    this.filterStatus = status;
    this.currentPage = 0;
    this.applyFilters();
  }

  viewRequest(request: ApprovalRequest): void {
    this.selectedRequest = {
      ...request,
      timeline: request.timeline || []
    };
    this.showDrawer = true;
    this.cdr.detectChanges();
  }

  closeDrawer(): void {
    this.showDrawer = false;
    this.selectedRequest = null;
    this.cdr.detectChanges();
  }

  getDrawerIcon(): string {
    if (!this.selectedRequest) return 'info';
    const icons: { [key: string]: string } = {
      'warehouse': 'warehouse',
      'store': 'storefront',
      'supplier': 'local_shipping',
      'manufacturer': 'factory'
    };
    return icons[this.selectedRequest.request_type] || 'info';
  }

  getDrawerTitle(): string {
    if (!this.selectedRequest) return '';
    const titles: { [key: string]: string } = {
      'warehouse': 'Warehouse',
      'store': 'Store',
      'supplier': 'Supplier',
      'manufacturer': 'Manufacturer'
    };
    return titles[this.selectedRequest.request_type] || '';
  }

  openConfirmModal(request: ApprovalRequest, action: 'approve' | 'reject' | 'info'): void {
    console.log("request: ",request);
    
    this.confirmRequest = request;
    this.confirmActionType = action;
    this.confirmRemarksForm.reset();
    this.showConfirmModal = true;
    this.cdr.detectChanges();
  }

  closeConfirmModal(): void {
    this.showConfirmModal = false;
    this.confirmRequest = null;
    this.confirmRemarksForm.reset();
    this.cdr.detectChanges();
  }

  confirmAction(): void {
    if (this.confirmRemarksForm.invalid) {
      this.snackBar.open(
        'Please enter remarks (minimum 5 characters)',
        'Close',
        { duration: 3000 }
      );
      return;
    }

    if (!this.confirmRequest) return;

    this.isActionLoading = true;

    const remarks = this.confirmRemarksForm.get('remarks')?.value;

    let newStatus: ApprovalRequest['status'];
    let actionMessage = '';
    let requestStatus = 0;

    switch (this.confirmActionType) {
      case 'approve':
        newStatus = 'Pending at Onboarding';
        actionMessage = 'approved and sent to onboarding';
        requestStatus = 5;
        break;

      case 'reject':
        newStatus = 'Rejected';
        actionMessage = 'rejected';
        requestStatus = 8;
        break;

      case 'info':
        newStatus = 'Need More Information';
        actionMessage = 'marked for more information';
        requestStatus = 4;
        break;

      default:
        return;
    }

    const request = this.confirmRequest!;

    const payload = {
      request_id: request.request_id,
      request_number: request.request_number,
      request_type: request.request_type,
      warehouse_id: request.warehouse_id,
      action_type: this.confirmActionType,
      remarks: remarks,
      request_status: requestStatus,
      modified_by: this.authService.currentUser()?.userid,
      modified_date: new Date().toISOString()
    };

    const manufacturerpayload = {
      manufacturer_id : request.manufacturer_id,
      modified_by : this.authService.currentUser()?.userid,
      request_status : requestStatus,
      action_type : this.confirmActionType,
      remarks : remarks,
      request_type : request.request_type
    }

    // Call different APIs based on request type
    let apiCall;
    if (request.request_type === 'store') {
      apiCall = this.approvalService.storeApproval(payload);
    } else if (request.request_type === 'supplier') {
      apiCall = this.approvalService.supplierApproval(payload);
    } else if (request.request_type === 'manufacturer') {
      apiCall = this.approvalService.manufacturerApproval(manufacturerpayload);
    } else {
      apiCall = this.approvalService.warehouseApproval(payload);
    }

    apiCall.subscribe({
      next: (res: any) => {
        if (res.status) {
          if (this.confirmRequest) {
            this.confirmRequest.status = newStatus;
            this.confirmRequest.remarks = remarks;

            this.confirmRequest.timeline.push({
              date: new Date().toISOString(),
              status: newStatus,
              description: `Request ${actionMessage} with remarks: ${remarks}`,
              user: 'Admin'
            });
          }

          this.updateStats();
          this.applyFilters();

          this.snackBar.open(
            `Request ${actionMessage} successfully!`,
            'Close',
            { duration: 3000 }
          );

          if (this.confirmActionType === 'approve' && this.confirmRequest) {
            const onboardingData = {
              ...this.confirmRequest,
              action: this.confirmRequest.request_type
            };

            localStorage.setItem('onboardingData', JSON.stringify(onboardingData));
            localStorage.setItem('onboardingAction', this.confirmRequest.request_type);

            setTimeout(() => {
              this.router.navigate(['/onboarding']);
            }, 500);
          }

          this.closeConfirmModal();
        } else {
          this.snackBar.open(
            res.message || `Failed to ${this.confirmActionType} request.`,
            'Close',
            { duration: 4000 }
          );
        }

        this.isActionLoading = false;
      },

      error: () => {
        this.isActionLoading = false;
        this.snackBar.open(
          'Error Processing Request',
          'Close',
          { duration: 2000 }
        );
      }
    });
  }

  getStatusColor(status: string): string {
    return this.statusColors[status] || '#94a3b8';
  }

  getStatusBadgeClass(status: string): string {
    return this.statusBadgeClasses[status] || 'status-draft';
  }

  getStatusIcon(status: string): string {
    return this.statusIcons[status] || 'pending';
  }

  getPriorityBadgeClass(priority: string): string {
    return `priority-${priority.toLowerCase()}`;
  }

  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  formatDateTime(date: string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getUserName(userId: number): string {
    const user = this.users.find(u => u.userid === userId);
    return user ? `${user.firstname} ${user.lastname}` : 'Unknown';
  }

  getRequestTypeLabel(type: string): string {
    const types: { [key: string]: string } = {
      'warehouse': 'Warehouse',
      'store': 'Store',
      'supplier': 'Supplier',
      'manufacturer': 'Manufacturer'
    };
    return types[type] || type;
  }

  getRequestTitle(request: ApprovalRequest): string {
    if (request.request_type === 'warehouse') {
      return request.warehouse_name || 'New Warehouse';
    } else if (request.request_type === 'store') {
      return request.store_name || 'New Store';
    } else if (request.request_type === 'supplier') {
      return request.supplier_name || 'New Supplier';
    } else {
      return request.manufacturer_name || 'New Manufacturer';
    }
  }

  exportExcel(): void {
    this.snackBar.open('Exporting to Excel...', 'Close', { duration: 2000 });
  }

  exportPDF(): void {
    this.snackBar.open('Exporting to PDF...', 'Close', { duration: 2000 });
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  getPages(): number[] {
    const totalPages = this.getTotalPages();
    const pages: number[] = [];
    const maxVisible = 7;
    
    if (totalPages <= maxVisible) {
      for (let i = 0; i < totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (this.currentPage < 3) {
        for (let i = 0; i < 5; i++) pages.push(i);
        pages.push(-1);
        pages.push(totalPages - 1);
      } else if (this.currentPage > totalPages - 4) {
        pages.push(0);
        pages.push(-1);
        for (let i = totalPages - 5; i < totalPages; i++) pages.push(i);
      } else {
        pages.push(0);
        pages.push(-1);
        for (let i = this.currentPage - 1; i <= this.currentPage + 1; i++) pages.push(i);
        pages.push(-1);
        pages.push(totalPages - 1);
      }
    }
    
    return pages;
  }

  getConfirmTitle(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'Approve Request';
      case 'reject': return 'Reject Request';
      case 'info': return 'Need More Information';
      default: return 'Confirm Action';
    }
  }

  getConfirmIcon(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'check_circle';
      case 'reject': return 'cancel';
      case 'info': return 'info';
      default: return 'help';
    }
  }

  getConfirmButtonText(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'Approve & Send to Onboarding';
      case 'reject': return 'Reject';
      case 'info': return 'Send for More Info';
      default: return 'Confirm';
    }
  }

  getConfirmButtonClass(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'btn-approve';
      case 'reject': return 'btn-reject';
      case 'info': return 'btn-info';
      default: return 'btn-primary';
    }
  }

  getRemarksPlaceholder(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'Enter approval remarks...';
      case 'reject': return 'Enter rejection reason...';
      case 'info': return 'Enter additional information required...';
      default: return 'Enter remarks...';
    }
  }
}
