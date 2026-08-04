import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GetLoginFromTokenService } from '../../services/auth.service';
import { StoreService } from '../../services/stores/store_service';
import { WarehouseService } from '../../services/warehouses/warehouses';

export interface TimelineEvent {
  date: string;
  status: string;
  description: string;
  user?: string;
}

export interface ApprovalRequest {
  request_id: number;
  request_number: string;
  request_type: 'warehouse' | 'store';
  warehouse_name?: string;
  store_name?: string;
  warehouse_id?: number;
  store_id?: number;
  requested_by: string;
  requested_by_id: number;
  requested_date: string;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Need More Information' | 'Approved' | 'In Progress' | 'Completed' | 'Rejected' | 'Cancelled';
  priority: 'Normal' | 'High' | 'Critical';
  days_waiting: number;
  remarks?: string;
  timeline: TimelineEvent[];
  // Store Request Specific Fields
  contact_person?: string;
  contact_number?: string;
  pincode?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  country?: string;
  expected_opening_date?: string;
  operating_hours?: string;
  store_type?: string;
  latitude?: string;
  longitude?: string;
  justification?: string;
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
    'Approved': 'check_circle',
    'In Progress': 'build',
    'Completed': 'done_all',
    'Rejected': 'cancel',
    'Cancelled': 'block'
  };

  // Map request_status to status strings
  private statusMap: { [key: number]: ApprovalRequest['status'] } = {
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

  Math: any;

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private authService: GetLoginFromTokenService,
    private storeService: StoreService,
    private warehouseService: WarehouseService
  ) {
    this.initConfirmRemarksForm();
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
    
    this.storeService.storerequest().subscribe({
      next: (res: any) => {
        if (res.status && res.data) {
          this.requests = this.mapApiResponseToRequests(res.data);
          this.updateStats();
          this.applyFilters();
          this.isLoading = false;
          this.cdr.detectChanges();
        } else {
          this.snackBar.open('No store requests found', 'Close', { duration: 3000 });
          this.isLoading = false;
        }
      },
      error: (error) => {
        console.error('Error loading store requests:', error);
        this.snackBar.open('Error loading requests', 'Close', { duration: 3000 });
        this.isLoading = false;
      }
    });
  }

  mapApiResponseToRequests(apiData: any[]): ApprovalRequest[] {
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
          description: `Request created by ${item.requested_by || 'User'}`,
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
        request_id: item.request_id,
        request_number: item.request_number || `STORE-${String(item.request_id).padStart(6, '0')}`,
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
        remarks: item.admin_remarks || undefined,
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
        justification: item.justification
      };
    });
  }

  loadWarehouses(): void {
    // Load warehouses if needed
  }

  loadUsers(): void {
    this.users = [
      { userid: 1, firstname: 'Admin', lastname: 'User', username: 'admin@smartstock.com' },
      { userid: 2, firstname: 'Harish', lastname: 'Neralla', username: 'harish@gmail.com' },
      { userid: 3, firstname: 'Ramesh', lastname: 'Kumar', username: 'ramesh.kumar@smartstock.com' },
      { userid: 4, firstname: 'Priya', lastname: 'Sharma', username: 'priya.sharma@smartstock.com' }
    ];
  }

  updateStats(): void {
    this.statusStats = {};
    const statuses = ['Draft', 'Submitted', 'Under Review', 'Need More Information', 'Approved', 'In Progress', 'Completed', 'Rejected', 'Cancelled'];
    statuses.forEach(s => {
      this.statusStats[s] = this.requests.filter(r => r.status === s).length;
    });
    
    this.allCount = this.requests.length;
    this.warehouseCount = this.requests.filter(r => r.request_type === 'warehouse').length;
    this.storeCount = this.requests.filter(r => r.request_type === 'store').length;
    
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
    
    if (this.activeTab === 'warehouse') {
      filtered = filtered.filter(r => r.request_type === 'warehouse');
    } else if (this.activeTab === 'store') {
      filtered = filtered.filter(r => r.request_type === 'store');
    }
    
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(r => 
        r.request_number.toLowerCase().includes(term) ||
        (r.store_name && r.store_name.toLowerCase().includes(term)) ||
        (r.warehouse_name && r.warehouse_name.toLowerCase().includes(term)) ||
        r.requested_by.toLowerCase().includes(term) ||
        (r.contact_person && r.contact_person.toLowerCase().includes(term)) ||
        (r.city && r.city.toLowerCase().includes(term))
      );
    }
    
    if (this.filterType !== 'all') {
      filtered = filtered.filter(r => r.request_type === this.filterType);
    }
    
    if (this.filterStatus !== 'all') {
      filtered = filtered.filter(r => r.status === this.filterStatus);
    }
    
    if (this.filterWarehouse !== 'all' && this.filterWarehouse) {
      filtered = filtered.filter(r => r.warehouse_id === parseInt(this.filterWarehouse));
    }
    
    if (this.filterRequestedBy !== 'all' && this.filterRequestedBy) {
      filtered = filtered.filter(r => r.requested_by_id === parseInt(this.filterRequestedBy));
    }
    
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
    this.filterStatus = 'all';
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

  // Open confirmation modal for different actions
  openConfirmModal(request: ApprovalRequest, action: 'approve' | 'reject' | 'info'): void {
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
      this.snackBar.open('Please enter remarks (minimum 5 characters)', 'Close', { duration: 3000 });
      return;
    }
    
    if (!this.confirmRequest) return;
    
    this.isActionLoading = true;
    const remarks = this.confirmRemarksForm.get('remarks')?.value;
    
    // Determine new status
    let newStatus: ApprovalRequest['status'];
    let actionMessage: string;
    
    switch (this.confirmActionType) {
      case 'approve':
        newStatus = 'Approved';
        actionMessage = 'approved';
        // Store in localStorage for onboarding
        const storeData = {
          request_id: this.confirmRequest.request_id,
          request_number: this.confirmRequest.request_number,
          store_name: this.confirmRequest.store_name,
          store_type: this.confirmRequest.store_type,
          contact_person: this.confirmRequest.contact_person,
          contact_number: this.confirmRequest.contact_number,
          email: this.confirmRequest.email,
          address_line1: this.confirmRequest.address_line1,
          address_line2: this.confirmRequest.address_line2,
          city: this.confirmRequest.city,
          state: this.confirmRequest.state,
          country: this.confirmRequest.country,
          pincode: this.confirmRequest.pincode,
          latitude: this.confirmRequest.latitude,
          longitude: this.confirmRequest.longitude,
          expected_opening_date: this.confirmRequest.expected_opening_date,
          operating_hours: this.confirmRequest.operating_hours,
          justification: this.confirmRequest.justification,
          warehouse_id: this.confirmRequest.warehouse_id,
          action: 'store'
        };
        localStorage.setItem('onboardingData', JSON.stringify(storeData));
        localStorage.setItem('onboardingAction', 'store');
        break;
      case 'reject':
        newStatus = 'Rejected';
        actionMessage = 'rejected';
        break;
      case 'info':
        newStatus = 'Need More Information';
        actionMessage = 'marked for more information';
        break;
      default:
        return;
    }
    
    // Update status
    this.confirmRequest.status = newStatus;
    this.confirmRequest.remarks = remarks;
    this.confirmRequest.timeline.push({
      date: new Date().toISOString(),
      status: newStatus,
      description: `Request ${actionMessage} with remarks: ${remarks}`,
      user: 'Admin'
    });
    
    this.updateStats();
    this.applyFilters();
    
    this.snackBar.open(`Request ${actionMessage} successfully!`, 'Close', { duration: 3000 });
    
    this.isActionLoading = false;
    this.closeConfirmModal();
    
    // Navigate to onboarding only for approve action
    if (this.confirmActionType === 'approve') {
      setTimeout(() => {
        this.router.navigate(['/onboarding']);
      }, 500);
    }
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

  getPriorityColor(priority: string): string {
    const colors = {
      'Normal': '#22c55e',
      'High': '#f59e0b',
      'Critical': '#ef4444'
    };
    return colors[priority as keyof typeof colors] || '#94a3b8';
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
    return type === 'warehouse' ? 'Warehouse' : 'Store';
  }

  getRequestTitle(request: ApprovalRequest): string {
    if (request.request_type === 'warehouse') {
      return request.warehouse_name || 'New Warehouse';
    } else {
      return request.store_name || 'New Store';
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

  // Helper to get confirmation modal title
  getConfirmTitle(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'Approve Request';
      case 'reject': return 'Reject Request';
      case 'info': return 'Need More Information';
      default: return 'Confirm Action';
    }
  }

  // Helper to get confirmation modal icon
  getConfirmIcon(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'check_circle';
      case 'reject': return 'cancel';
      case 'info': return 'info';
      default: return 'help';
    }
  }

  // Helper to get confirmation modal button text
  getConfirmButtonText(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'Approve';
      case 'reject': return 'Reject';
      case 'info': return 'Send for More Info';
      default: return 'Confirm';
    }
  }

  // Helper to get confirmation modal button class
  getConfirmButtonClass(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'btn-approve';
      case 'reject': return 'btn-reject';
      case 'info': return 'btn-info';
      default: return 'btn-primary';
    }
  }

  // Helper to get remarks placeholder
  getRemarksPlaceholder(): string {
    switch (this.confirmActionType) {
      case 'approve': return 'Enter approval remarks...';
      case 'reject': return 'Enter rejection reason...';
      case 'info': return 'Enter additional information required...';
      default: return 'Enter remarks...';
    }
  }
}